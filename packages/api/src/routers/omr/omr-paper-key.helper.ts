import { TRPCError } from "@trpc/server"
import type { PrismaClient } from "@workspace/db/main"
import type { TenantPrismaClient } from "@workspace/db/tenant"
import {
  resolveEffectiveOmrColumns,
  resolvePaperOrderedMcqs,
  type OmrSubjectRange,
} from "@workspace/utils"
import { resolveCorrectOptionText } from "../online-exam/grading.helper"
import { normalizeAnswerToOmrLetter } from "./omr-grading.helper"
import type { OmrAnswerKeyBundle, OmrOptionLetter } from "./omr.schema"

const BENGALI_LETTERS: readonly OmrOptionLetter[] = ["ক", "খ", "গ", "ঘ"]

export interface ExtractedPaperOmrKey {
  paperId: string
  title: string
  status: string
  columns: 2 | 3 | 4
  totalQuestions: number
  hasRollNumber: boolean
  hasSetCode: boolean
  marksPerCorrect: number
  negativeMarking: boolean
  negativeMarkPerWrong: number
  passMarks: number
  setCode: string
  answers: Record<string, OmrOptionLetter>
  questionMarks: Record<string, number>
  subjectRanges: OmrSubjectRange[]
}

export interface ResolvedPaperBundle {
  paperId: string
  title: string
  columns: 2 | 3 | 4
  totalQuestions: number
  hasRollNumber: boolean
  hasSetCode: boolean
  marksPerCorrect: number
  negativeMarking: boolean
  negativeMarkPerWrong: number
  passMarks: number
  answerKey: OmrAnswerKeyBundle
}

/**
 * Extracts normalized ("ক" | "খ" | "গ" | "ঘ") MCQ answers and OMR geometry
 * from a QuestionPaper, preserving any per-set `overrides.shuffledOptions`.
 */
export async function extractPaperMcqAnswerKey(
  mainDb: PrismaClient,
  tenantDb: TenantPrismaClient,
  questionPaperId: string,
): Promise<ExtractedPaperOmrKey> {
  const paper = await tenantDb.questionPaper.findFirst({
    where: { id: questionPaperId, deletedAt: null },
    select: {
      id: true,
      title: true,
      status: true,
      settings: true,
      subjects: {
        orderBy: { orderIndex: "asc" },
        select: {
          id: true,
          subjectId: true,
          subjectName: true,
          orderIndex: true,
          distributions: {
            orderBy: { orderIndex: "asc" },
            select: {
              id: true,
              questionTypeId: true,
              questionTypeName: true,
              questionTypeNameBn: true,
              questionTypeLabel: true,
              questionCount: true,
              questionsToAttempt: true,
              marksPerQuestion: true,
              orderIndex: true,
              sectionId: true,
              subSections: { select: { subSectionId: true } },
            },
          },
        },
      },
      sections: {
        orderBy: { orderIndex: "asc" },
        select: {
          id: true,
          title: true,
          titleBn: true,
          instructions: true,
          questionsToAttempt: true,
          orderIndex: true,
          subSections: {
            orderBy: { orderIndex: "asc" },
            select: {
              id: true,
              title: true,
              titleBn: true,
              instructions: true,
              questionsToAttempt: true,
              orderIndex: true,
              distributions: { select: { distributionId: true } },
            },
          },
        },
      },
      questions: {
        where: { mcqId: { not: null }, parentQuestionId: null },
        orderBy: { orderIndex: "asc" },
        select: {
          id: true,
          mcqId: true,
          orderIndex: true,
          distributionId: true,
          sectionId: true,
          subSectionId: true,
          overrides: true,
          contentSnapshot: true,
          assignedMarks: true,
          distribution: { select: { marksPerQuestion: true } },
        },
      },
    },
  })

  if (!paper) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Question Paper not found." })
  }

  const settings = (paper.settings as any) || {}
  const { orderedMcqs, subjectRanges } = resolvePaperOrderedMcqs(paper, {
    dismissedSectionIds: Array.isArray(settings.dismissedSectionIds)
      ? settings.dismissedSectionIds
      : [],
    dismissedSubSectionIds: Array.isArray(settings.dismissedSubSectionIds)
      ? settings.dismissedSubSectionIds
      : [],
  })

  // Fallback to flat questions if paper has orphan questions not attached to any subject slot
  const orderedList =
    orderedMcqs.length > 0
      ? orderedMcqs
      : paper.questions.map((pq, idx) => ({
          question: pq,
          globalNumber: idx + 1,
          subjectId: "default",
          subjectName: paper.subjects[0]?.subjectName || "বিষয়",
          distributionId: pq.distributionId,
          marksPerQuestion:
            typeof pq.assignedMarks === "number" && pq.assignedMarks > 0
              ? pq.assignedMarks
              : pq.distribution?.marksPerQuestion || 1,
          questionsToAttempt: null as number | null,
        }))

  const mcqIds = orderedList.map((item) => item.question.mcqId!).filter(Boolean)
  const mcqs =
    mcqIds.length > 0
      ? await mainDb.mcq.findMany({
          where: { id: { in: mcqIds }, deletedAt: null },
          select: { id: true, answer: true, options: true },
        })
      : []
  const mcqMap = new Map(mcqs.map((m) => [m.id, m]))

  const omrSettings = settings.omrSettings || {}
  const effectiveTotalQuestions = Math.min(orderedList.length, 100)
  const columns = resolveEffectiveOmrColumns(effectiveTotalQuestions, omrSettings)
  const hasRollNumber = omrSettings.includeRollNumber !== false
  // Set papers encode their own paperId directly in the OMR QR code, so Set bubbles are not required on paper-linked OMRs
  const hasSetCode = false
  const setCode =
    typeof settings.setCode === "string" && settings.setCode.trim()
      ? settings.setCode.trim()
      : "default"

  const answers: Record<string, OmrOptionLetter> = {}
  const questionMarks: Record<string, number> = {}
  let detectedMarksPerCorrect: number | null = null

  orderedList.slice(0, 100).forEach((item, idx) => {
    const pq = item.question
    const qMarks =
      typeof pq.assignedMarks === "number" && pq.assignedMarks > 0
        ? pq.assignedMarks
        : item.marksPerQuestion || pq.distribution?.marksPerQuestion
    if (typeof qMarks === "number" && qMarks > 0) {
      if (detectedMarksPerCorrect === null) {
        detectedMarksPerCorrect = qMarks
      }
      questionMarks[String(idx + 1)] = qMarks
    }

    const snap = pq.contentSnapshot as any
    const mcq = pq.mcqId ? mcqMap.get(pq.mcqId) : undefined
    const ov = (pq.overrides as any) || {}

    const rawAns: string | null | undefined = snap?.answer ?? mcq?.answer
    const originalOptions: string[] | undefined = Array.isArray(snap?.options)
      ? snap.options
      : Array.isArray(mcq?.options)
        ? mcq.options
        : undefined
    const shuffledOptions: string[] | undefined =
      Array.isArray(ov.shuffledOptions) && ov.shuffledOptions.length > 0
        ? ov.shuffledOptions
        : undefined

    let letter: OmrOptionLetter | null = null
    if (rawAns && shuffledOptions && originalOptions) {
      const canonicalText = resolveCorrectOptionText(rawAns, originalOptions)
      const newIdx = shuffledOptions.findIndex(
        (opt) => String(opt).trim() === canonicalText.trim(),
      )
      if (newIdx >= 0 && newIdx < 4) {
        letter = BENGALI_LETTERS[newIdx]!
      }
    }

    if (!letter) {
      letter = normalizeAnswerToOmrLetter(rawAns, originalOptions)
    }

    if (letter) {
      answers[String(idx + 1)] = letter
    }
  })

  return {
    paperId: paper.id,
    title: paper.title,
    status: paper.status,
    columns,
    totalQuestions: effectiveTotalQuestions,
    hasRollNumber,
    hasSetCode,
    marksPerCorrect: detectedMarksPerCorrect ?? 1,
    negativeMarking: Boolean(omrSettings.negativeMarking),
    negativeMarkPerWrong:
      typeof omrSettings.negativeMarkPerWrong === "number"
        ? omrSettings.negativeMarkPerWrong
        : 0.25,
    passMarks: typeof omrSettings.passMarks === "number" ? omrSettings.passMarks : 0,
    setCode,
    answers,
    questionMarks,
    subjectRanges: subjectRanges.filter((r) => r.startQuestion <= 100).map((r) => ({
      ...r,
      endQuestion: Math.min(r.endQuestion, 100),
      questionCount: Math.min(r.endQuestion, 100) - r.startQuestion + 1,
    })),
  }
}

/**
 * Generates / updates a frozen QuestionPaperAnswerKey record when a paper is published
 * or when a Set paper is generated.
 */
export async function syncQuestionPaperAnswerKey(
  mainDb: PrismaClient,
  tenantDb: TenantPrismaClient,
  params: {
    questionPaperId: string
    rootPaperId?: string | null
    setCode?: string
  },
) {
  const extracted = await extractPaperMcqAnswerKey(
    mainDb,
    tenantDb,
    params.questionPaperId,
  )

  const targetSetCode = params.setCode?.trim() || extracted.setCode || "default"
  const rootPaperId = params.rootPaperId ?? null

  return tenantDb.questionPaperAnswerKey.upsert({
    where: {
      questionPaperId_setCode: {
        questionPaperId: params.questionPaperId,
        setCode: targetSetCode,
      },
    },
    create: {
      questionPaperId: params.questionPaperId,
      rootPaperId,
      setCode: targetSetCode,
      totalQuestions: extracted.totalQuestions,
      columns: extracted.columns,
      hasRollNumber: extracted.hasRollNumber,
      hasSetCode: extracted.hasSetCode,
      marksPerCorrect: extracted.marksPerCorrect,
      negativeMarking: extracted.negativeMarking,
      negativeMarkPerWrong: extracted.negativeMarkPerWrong,
      passMarks: extracted.passMarks,
      answers: extracted.answers as any,
      publishedAt: new Date(),
    },
    update: {
      rootPaperId,
      totalQuestions: extracted.totalQuestions,
      columns: extracted.columns,
      hasRollNumber: extracted.hasRollNumber,
      hasSetCode: extracted.hasSetCode,
      marksPerCorrect: extracted.marksPerCorrect,
      negativeMarking: extracted.negativeMarking,
      negativeMarkPerWrong: extracted.negativeMarkPerWrong,
      passMarks: extracted.passMarks,
      answers: extracted.answers as any,
      publishedAt: new Date(),
      version: { increment: 1 },
    },
  })
}

/**
 * Resolves the canonical answer key bundle for a QuestionPaper (preferring pre-built
 * QuestionPaperAnswerKey & QuestionPaperSet rows, with transparent live fallback + backfill
 * for previously published papers).
 */
export async function resolveAnswerBundleForPaper(
  mainDb: PrismaClient,
  tenantDb: TenantPrismaClient,
  paperId: string,
): Promise<ResolvedPaperBundle> {
  const paper = await tenantDb.questionPaper.findFirst({
    where: { id: paperId, deletedAt: null },
    select: { id: true, title: true, status: true },
  })

  if (!paper) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Question Paper not found." })
  }

  // Check if this paper belongs to a QuestionPaperSet group
  const setMembership = await tenantDb.questionPaperSet.findFirst({
    where: {
      OR: [{ setPaperId: paper.id }, { rootPaperId: paper.id }],
    },
    select: { rootPaperId: true, setCode: true },
  })

  const groupRootId = setMembership?.rootPaperId ?? paper.id

  let storedKeys = await tenantDb.questionPaperAnswerKey.findMany({
    where: {
      OR: [
        { questionPaperId: paper.id },
        { rootPaperId: groupRootId },
        { questionPaperId: groupRootId },
      ],
    },
    orderBy: { updatedAt: "desc" },
  })

  // Backfill transparently if paper had no frozen QuestionPaperAnswerKey yet
  let extractedMeta: ExtractedPaperOmrKey | null = null
  if (storedKeys.length === 0) {
    extractedMeta = await extractPaperMcqAnswerKey(mainDb, tenantDb, paper.id)
    if (paper.status === "Published") {
      const created = await syncQuestionPaperAnswerKey(mainDb, tenantDb, {
        questionPaperId: paper.id,
      })
      storedKeys = [created]
    } else {
      return {
        paperId: paper.id,
        title: paper.title,
        columns: extractedMeta.columns,
        totalQuestions: extractedMeta.totalQuestions,
        hasRollNumber: extractedMeta.hasRollNumber,
        hasSetCode: extractedMeta.hasSetCode,
        marksPerCorrect: extractedMeta.marksPerCorrect,
        negativeMarking: extractedMeta.negativeMarking,
        negativeMarkPerWrong: extractedMeta.negativeMarkPerWrong,
        passMarks: extractedMeta.passMarks,
        answerKey: {
          default: extractedMeta.answers,
          ...(Object.keys(extractedMeta.questionMarks).length > 0
            ? { questionMarks: extractedMeta.questionMarks }
            : {}),
          ...(extractedMeta.subjectRanges.length > 0
            ? { subjectRanges: extractedMeta.subjectRanges }
            : {}),
        },
      }
    }
  }

  if (!extractedMeta) {
    extractedMeta = await extractPaperMcqAnswerKey(mainDb, tenantDb, paper.id).catch(
      () => null,
    )
  }

  const primary =
    storedKeys.find((k) => k.questionPaperId === paper.id) ?? storedKeys[0]!

  const setsMap: Record<string, Record<string, OmrOptionLetter>> = {}
  for (const row of storedKeys) {
    if (row.setCode && row.setCode !== "default") {
      setsMap[row.setCode] = (row.answers || {}) as Record<string, OmrOptionLetter>
    }
  }

  const cols: 2 | 3 | 4 =
    primary.columns === 2 || primary.columns === 3 || primary.columns === 4
      ? primary.columns
      : 4

  return {
    paperId: paper.id,
    title: paper.title,
    columns: cols,
    totalQuestions: primary.totalQuestions,
    hasRollNumber: primary.hasRollNumber,
    hasSetCode: primary.hasSetCode,
    marksPerCorrect: primary.marksPerCorrect,
    negativeMarking: primary.negativeMarking,
    negativeMarkPerWrong: primary.negativeMarkPerWrong,
    passMarks: primary.passMarks,
    answerKey: {
      default: (primary.answers || {}) as Record<string, OmrOptionLetter>,
      ...(Object.keys(setsMap).length > 0 ? { sets: setsMap } : {}),
      ...(extractedMeta && Object.keys(extractedMeta.questionMarks).length > 0
        ? { questionMarks: extractedMeta.questionMarks }
        : {}),
      ...(extractedMeta && extractedMeta.subjectRanges.length > 0
        ? { subjectRanges: extractedMeta.subjectRanges }
        : {}),
    },
  }
}

export interface UnpublishedPaperInfo {
  id: string
  title: string
  className: string
  status: string
  mcqCount: number
}

/**
 * Checks whether any scanned QuestionPaper is still in Draft status without a frozen
 * QuestionPaperAnswerKey row. Throws NOT_FOUND if none of the referenced IDs exist.
 */
export async function findUnpublishedQuickVerifyPapers(
  tenantDb: TenantPrismaClient,
  paperIds: string[],
): Promise<UnpublishedPaperInfo[]> {
  const uniqueIds = Array.from(new Set(paperIds.filter(Boolean)))
  if (uniqueIds.length === 0) return []

  const papers = await tenantDb.questionPaper.findMany({
    where: { id: { in: uniqueIds }, deletedAt: null },
    select: {
      id: true,
      title: true,
      className: true,
      status: true,
      answerKeys: {
        select: { id: true },
        take: 1,
      },
      questions: {
        where: { mcqId: { not: null }, parentQuestionId: null },
        select: { id: true },
      },
    },
  })

  if (papers.length === 0) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Question Paper not found." })
  }

  return papers
    .filter((p) => p.status !== "Published" && p.answerKeys.length === 0)
    .map((p) => ({
      id: p.id,
      title: p.title,
      className: p.className,
      status: p.status,
      mcqCount: p.questions.length,
    }))
}
