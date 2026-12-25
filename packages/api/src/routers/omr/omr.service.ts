import { TRPCError } from "@trpc/server"
import type { PrismaClient } from "@workspace/db/main"
import type { TenantPrismaClient } from "@workspace/db/tenant"
import { resolveEffectiveOmrColumns } from "@workspace/utils"
import type { z } from "zod"
import {
  chargeTenantCredits,
  roundCredits,
} from "../question-paper/services/helpers/credit-charge"
import {
  OVERAGE_CREDIT_RATES,
  getResourceQuotaStatus,
} from "../subscription/quota-enforcer.helper"
import { getTenantSubscriptionDetails } from "../subscription/subscription.service"
import {
  gradeOmrDetections,
  normalizeAnswerToOmrLetter,
  type OmrSubjectScoreBreakdown,
  type StoredQuestionDetection,
} from "./omr-grading.helper"
import {
  findUnpublishedQuickVerifyPapers,
  resolveAnswerBundleForPaper,
} from "./omr-paper-key.helper"
import type {
  checkQuickScanQuotaSchema,
  createOmrSessionSchema,
  deleteOmrSessionSchema,
  deleteScanRecordSchema,
  enginePageResultSchema,
  getOmrSessionSchema,
  listOmrSessionsSchema,
  OmrAnswerKeyBundle,
  OmrOptionLetter,
  overrideScanResultSchema,
  prepareScanBatchSchema,
  pruneScanPreviewsSchema,
  recordQuickVerifyBatchSchema,
  recordScanBatchSchema,
  updateOmrAnswerKeySchema,
} from "./omr.schema"

export async function listOmrSourcePapers(tenantDb: TenantPrismaClient) {
  const papers = await tenantDb.questionPaper.findMany({
    where: { deletedAt: null },
    orderBy: { updatedAt: "desc" },
    take: 50,
    select: {
      id: true,
      title: true,
      examName: true,
      className: true,
      status: true,
      settings: true,
      questions: {
        where: {
          mcqId: { not: null },
          parentQuestionId: null,
        },
        select: { id: true },
      },
    },
  })

  return papers.map((p) => {
    const omrSettings = (p.settings as any)?.omrSettings || {}
    return {
      id: p.id,
      title: p.title,
      examName: p.examName,
      className: p.className,
      status: p.status,
      mcqCount: p.questions.length,
      columns: resolveEffectiveOmrColumns(p.questions.length, omrSettings),
      includeRollNumber: omrSettings.includeRollNumber !== false,
      includeSetCode: Boolean(omrSettings.includeSetCode),
    }
  })
}

export async function listOmrSourceExams(tenantDb: TenantPrismaClient) {
  const exams = await tenantDb.onlineExam.findMany({
    where: { deletedAt: null },
    orderBy: { updatedAt: "desc" },
    take: 50,
    select: {
      id: true,
      title: true,
      className: true,
      negativeMarking: true,
      negativeMarkPerWrong: true,
      passMarks: true,
      _count: { select: { questions: true } },
    },
  })

  return exams.map((e) => ({
    id: e.id,
    title: e.title,
    className: e.className,
    mcqCount: e._count.questions,
    negativeMarking: e.negativeMarking,
    negativeMarkPerWrong: e.negativeMarkPerWrong,
    passMarks: e.passMarks,
  }))
}

export async function listOmrSessions(
  tenantDb: TenantPrismaClient,
  input: z.infer<typeof listOmrSessionsSchema>,
) {
  const where = {
    deletedAt: null,
    ...(input.search?.trim()
      ? {
          title: { contains: input.search.trim(), mode: "insensitive" as const },
        }
      : {}),
  }

  const [items, total] = await Promise.all([
    tenantDb.omrVerificationSession.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (input.page - 1) * input.limit,
      take: input.limit,
      include: {
        _count: {
          select: { scans: true },
        },
        scans: {
          select: {
            status: true,
            score: true,
          },
        },
      },
    }),
    tenantDb.omrVerificationSession.count({ where }),
  ])

  return {
    items: items.map((s) => {
      const verifiedCount = s.scans.filter((x) => x.status === "VERIFIED").length
      const reviewCount = s.scans.filter((x) => x.status === "NEEDS_REVIEW").length
      const failedCount = s.scans.filter((x) => x.status === "FAILED").length
      const { scans: _scans, ...rest } = s
      return {
        ...rest,
        scanCount: s._count.scans,
        verifiedCount,
        reviewCount,
        failedCount,
      }
    }),
    total,
    page: input.page,
    limit: input.limit,
    totalPages: Math.ceil(total / input.limit),
  }
}

export async function createOmrSession(
  tenantDb: TenantPrismaClient,
  mainDb: PrismaClient,
  userId: string,
  input: z.infer<typeof createOmrSessionSchema>,
) {
  let columns: 2 | 3 | 4 = input.columns
  let totalQuestions = input.totalQuestions ?? 40
  let hasRollNumber = input.hasRollNumber
  let hasSetCode = input.hasSetCode
  let answerKey: OmrAnswerKeyBundle = input.answerKey ?? { default: {} }
  let negativeMarking = input.negativeMarking
  let negativeMarkPerWrong = input.negativeMarkPerWrong
  let passMarks = input.passMarks

  if (input.sourceType === "QUESTION_PAPER") {
    if (!input.questionPaperId) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Please select a Question Paper.",
      })
    }

    const resolved = await resolveAnswerBundleForPaper(
      mainDb,
      tenantDb,
      input.questionPaperId,
    )
    if (resolved.totalQuestions === 0) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Selected Question Paper has no MCQ questions.",
      })
    }

    columns = resolved.columns
    hasRollNumber = resolved.hasRollNumber
    hasSetCode = resolved.hasSetCode
    totalQuestions = resolved.totalQuestions
    answerKey = resolved.answerKey
  } else if (input.sourceType === "ONLINE_EXAM") {
    if (!input.onlineExamId) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Please select an Online Exam.",
      })
    }

    const exam = await tenantDb.onlineExam.findFirst({
      where: { id: input.onlineExamId, deletedAt: null },
      include: {
        questions: {
          orderBy: { orderIndex: "asc" },
          select: { correctAnswer: true, options: true },
        },
      },
    })

    if (!exam) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Online Exam not found." })
    }
    if (exam.questions.length === 0) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Selected Online Exam has no questions.",
      })
    }

    const defaultMap: Record<string, OmrOptionLetter> = {}
    exam.questions.forEach((eq, idx) => {
      const letter = normalizeAnswerToOmrLetter(eq.correctAnswer, eq.options)
      if (letter) {
        defaultMap[String(idx + 1)] = letter
      }
    })

    totalQuestions = Math.min(exam.questions.length, 100)
    if (totalQuestions > columns * 25 && totalQuestions <= 50) {
      columns = totalQuestions <= 50 ? columns : 4
    }
    answerKey = { default: defaultMap }
    negativeMarking = exam.negativeMarking
    negativeMarkPerWrong = exam.negativeMarkPerWrong
    passMarks = exam.passMarks
  }

  return tenantDb.omrVerificationSession.create({
    data: {
      title: input.title,
      sourceType: input.sourceType,
      questionPaperId: input.questionPaperId ?? null,
      onlineExamId: input.onlineExamId ?? null,
      columns,
      totalQuestions,
      hasRollNumber,
      hasSetCode,
      answerKey: answerKey as any,
      marksPerCorrect: input.marksPerCorrect,
      negativeMarking,
      negativeMarkPerWrong,
      passMarks,
      createdBy: userId,
    },
  })
}

export async function getOmrSessionById(
  tenantDb: TenantPrismaClient,
  input: z.infer<typeof getOmrSessionSchema>,
) {
  const session = await tenantDb.omrVerificationSession.findFirst({
    where: { id: input.id, deletedAt: null },
    include: {
      scans: {
        orderBy: [{ score: "desc" }, { createdAt: "asc" }],
      },
    },
  })

  if (!session) {
    throw new TRPCError({ code: "NOT_FOUND", message: "OMR session not found." })
  }

  // Compute item-level accuracy across verified/non-failed scans
  const validScans = session.scans.filter((s) => s.status !== "FAILED")
  const itemStats = Array.from({ length: session.totalQuestions }, (_, i) => {
    const qNum = i + 1
    let correct = 0
    let wrong = 0
    let blank = 0
    for (const sc of validScans) {
      const qs = ((sc.detectedData as any)?.questions || []) as StoredQuestionDetection[]
      const q = qs.find((item) => item.questionNumber === qNum)
      if (!q) continue
      if (q.outcome === "CORRECT") correct++
      else if (q.outcome === "WRONG" || q.outcome === "MULTI_MARK") wrong++
      else blank++
    }
    const answered = correct + wrong
    return {
      questionNumber: qNum,
      correct,
      wrong,
      blank,
      accuracyPct: validScans.length > 0 ? Math.round((correct / validScans.length) * 100) : 0,
      attemptedAccuracyPct: answered > 0 ? Math.round((correct / answered) * 100) : 0,
    }
  })

  return {
    ...session,
    itemStats,
  }
}

export const OMR_VERIFY_CREDIT_COST = OVERAGE_CREDIT_RATES.OMR_SHEET

async function assertScanQuota(
  mainDb: PrismaClient,
  tenantId: string,
  tenantDb: TenantPrismaClient,
  requestedPages: number,
  options?: { isReplace?: boolean },
): Promise<{
  remainingQuota: number
  remainingFreeQuota: number
  creditBalance: number
  isUsingOverage: boolean
}> {
  const status = await getResourceQuotaStatus({
    mainDb,
    tenantDb,
    tenantId,
    resourceType: "OMR_SHEET",
    requestedCount: Math.max(1, requestedPages),
  })

  const extraSheetsFromCredits = Math.floor(
    (status.creditBalance + 1e-9) / OMR_VERIFY_CREDIT_COST,
  )
  const remainingQuota = status.remainingFreeQuota + extraSheetsFromCredits

  if (!options?.isReplace && !status.allowed && status.limit === 0) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "OMR খাতা ভেরিফাই করতে অনুগ্রহ করে সক্রিয় সাবস্ক্রিপশন বা ট্রায়াল চালু করুন।",
    })
  }

  if (
    !options?.isReplace &&
    status.remainingFreeQuota === 0 &&
    status.creditBalance + 1e-9 < OMR_VERIFY_CREDIT_COST
  ) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: `আপনার চলতি পিরিয়ডের ${status.limit}টি ফ্রি OMR খাতা লিমিট শেষ হয়েছে। অতিরিক্ত প্রতি খাতায় ${OMR_VERIFY_CREDIT_COST} ক্রেডিট প্রয়োজন, কিন্তু আপনার ওয়ালেটে আছে ${status.creditBalance} ক্রেডিট — অনুগ্রহ করে প্ল্যান আপগ্রেড করুন বা ক্রেডিট টপ-আপ নিন।`,
    })
  }

  return {
    remainingQuota,
    remainingFreeQuota: status.remainingFreeQuota,
    creditBalance: status.creditBalance,
    isUsingOverage: status.remainingFreeQuota === 0,
  }
}

export async function checkQuickScanQuota(
  mainDb: PrismaClient,
  tenantDb: TenantPrismaClient,
  tenantId: string,
  input: z.infer<typeof checkQuickScanQuotaSchema>,
) {
  const { remainingQuota, creditBalance } = await assertScanQuota(
    mainDb,
    tenantId,
    tenantDb,
    input.requestedPages,
  )

  if (input.overridePaperId) {
    const bundle = await resolveAnswerBundleForPaper(
      mainDb,
      tenantDb,
      input.overridePaperId,
    )
    return {
      remainingQuota,
      creditBalance,
      creditCostPerVerify: OMR_VERIFY_CREDIT_COST,
      paperLayout: {
        totalQuestions: bundle.totalQuestions,
        columns: bundle.columns,
        hasRollNumber: bundle.hasRollNumber,
        hasSetCode: bundle.hasSetCode,
      },
    }
  }

  return {
    remainingQuota,
    creditBalance,
    creditCostPerVerify: OMR_VERIFY_CREDIT_COST,
    paperLayout: null,
  }
}

export async function prepareScanBatch(
  mainDb: PrismaClient,
  tenantDb: TenantPrismaClient,
  tenantId: string,
  input: z.infer<typeof prepareScanBatchSchema>,
) {
  const session = await tenantDb.omrVerificationSession.findFirst({
    where: { id: input.sessionId, deletedAt: null },
  })

  if (!session) {
    throw new TRPCError({ code: "NOT_FOUND", message: "OMR session not found." })
  }

  const { remainingQuota, creditBalance } = await assertScanQuota(
    mainDb,
    tenantId,
    tenantDb,
    input.requestedPages,
    { isReplace: input.isReplace },
  )

  return {
    sessionId: session.id,
    columns: session.columns as 2 | 3 | 4,
    totalQuestions: session.totalQuestions,
    hasRollNumber: session.hasRollNumber,
    hasSetCode: session.hasSetCode,
    remainingQuota,
    creditBalance,
    creditCostPerVerify: OMR_VERIFY_CREDIT_COST,
  }
}

type EnginePageResultInput = z.infer<typeof enginePageResultSchema>

function buildScanRecordData(
  pageRes: EnginePageResultInput,
  config: {
    totalQuestions: number
    answerKey: OmrAnswerKeyBundle
    hasSetCode: boolean
    hasRollNumber: boolean
    marksPerCorrect: number
    negativeMarking: boolean
    negativeMarkPerWrong: number
  },
  userId: string,
) {
  if (!pageRes.success) {
    return {
      sourceFilename: pageRes.sourceFilename,
      pageNumber: pageRes.pageNumber,
      status: "FAILED" as const,
      detectedData: {
        failureReason: pageRes.failureReason,
        quality: pageRes.quality,
        detectedMarkerIds: pageRes.detectedMarkerIds,
        questions: [],
      },
      reviewReasons: pageRes.reviewReasons,
      previewImage: pageRes.rawPreviewBase64
        ? `data:image/jpeg;base64,${pageRes.rawPreviewBase64}`
        : null,
    }
  }

  const sheetPage = pageRes.qrMetadata?.sheetPage ?? 1
  const totalSheetPages = pageRes.qrMetadata?.totalSheetPages ?? 1
  const isMultiPage = totalSheetPages > 1
  const previewDataUrl = pageRes.warpedPreviewBase64
    ? `data:image/jpeg;base64,${pageRes.warpedPreviewBase64}`
    : null

  const baseReasons = [...pageRes.reviewReasons]
  if (isMultiPage) {
    baseReasons.push("INCOMPLETE_MULTI_PAGE")
  }

  const setCodeVal =
    pageRes.setCode?.status === "SELECTED" ? pageRes.setCode.selectedSet : null

  const grade = gradeOmrDetections({
    totalQuestions: config.totalQuestions,
    answerKey: config.answerKey,
    hasSetCode: config.hasSetCode,
    setCode: setCodeVal,
    hasRollNumber: config.hasRollNumber,
    studentRoll: pageRes.rollNumber ?? null,
    rollNeedsReview: pageRes.rollNeedsReview,
    baseReviewReasons: baseReasons,
    detections: pageRes.answers.map((a) => ({
      questionNumber: a.questionNumber,
      selectedOption: a.selectedOption,
      markedOptions: a.markedOptions ?? [],
      bestGuess: a.bestGuess ?? null,
      status: a.status,
      confidence: a.confidence,
      scores: a.scores,
      cropBase64: a.cropBase64 ?? null,
    })),
    marksPerCorrect: config.marksPerCorrect,
    negativeMarking: config.negativeMarking,
    negativeMarkPerWrong: config.negativeMarkPerWrong,
  })

  return {
    sourceFilename: pageRes.sourceFilename,
    pageNumber: pageRes.pageNumber,
    status: grade.status,
    studentRoll: pageRes.rollNumber ?? null,
    setCode: setCodeVal,
    detectedData: {
      quality: pageRes.quality,
      detectedMarkerIds: pageRes.detectedMarkerIds,
      partialFiducial: pageRes.partialFiducial,
      usedManualCorners: pageRes.usedManualCorners,
      qrDecoded: pageRes.qrDecoded,
      qrMetadata: pageRes.qrMetadata ?? null,
      rollDigits: pageRes.rollDigits,
      rollCropBase64: pageRes.rollCropBase64 ?? null,
      setCodeDetection: pageRes.setCode ?? null,
      multiPage: isMultiPage
        ? {
            totalSheetPages,
            receivedPages: [sheetPage],
            pagePreviews: previewDataUrl ? { [String(sheetPage)]: previewDataUrl } : {},
          }
        : null,
      subjectBreakdown: grade.subjectBreakdown ?? null,
      questions: grade.gradedQuestions,
    } as any,
    score: grade.score,
    correctCount: grade.correctCount,
    wrongCount: grade.wrongCount,
    unansweredCount: grade.unansweredCount,
    multiMarkedCount: grade.multiMarkedCount,
    ambiguousCount: grade.ambiguousCount,
    averageConfidence: pageRes.averageConfidence,
    reviewReasons: grade.reviewReasons,
    previewImage: previewDataUrl,
    verifiedBy: grade.status === "VERIFIED" ? userId : null,
    verifiedAt: grade.status === "VERIFIED" ? new Date() : null,
  }
}

async function persistScanResultWithMultiPageMerge(
  tenantDb: TenantPrismaClient,
  sessionId: string,
  pageRes: EnginePageResultInput,
  config: {
    totalQuestions: number
    answerKey: OmrAnswerKeyBundle
    hasSetCode: boolean
    hasRollNumber: boolean
    marksPerCorrect: number
    negativeMarking: boolean
    negativeMarkPerWrong: number
  },
  userId: string,
  replaceScanId?: string,
) {
  if (replaceScanId) {
    const recordData = buildScanRecordData(pageRes, config, userId)
    const record = await tenantDb.omrScanRecord.update({
      where: { id: replaceScanId },
      data: recordData,
    })
    return { record, isNewNonFailed: false }
  }

  const sheetPage = pageRes.qrMetadata?.sheetPage ?? 1
  const totalSheetPages = pageRes.qrMetadata?.totalSheetPages ?? 1

  if (pageRes.success && totalSheetPages > 1) {
    const pendingCandidates = await tenantDb.omrScanRecord.findMany({
      where: {
        sessionId,
        reviewReasons: { has: "INCOMPLETE_MULTI_PAGE" },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    })

    const cleanIncomingRoll =
      pageRes.rollNumber && !pageRes.rollNumber.includes("?") ? pageRes.rollNumber : null

    const matchCandidate = pendingCandidates.find((rec) => {
      const mp = ((rec.detectedData as any)?.multiPage || {}) as {
        totalSheetPages?: number
        receivedPages?: number[]
      }
      if (mp.totalSheetPages !== totalSheetPages) return false
      const received = Array.isArray(mp.receivedPages) ? mp.receivedPages : []
      if (received.includes(sheetPage)) return false

      if (cleanIncomingRoll && rec.studentRoll === cleanIncomingRoll) {
        return true
      }
      // Fallback for multi-page PDF uploads where both halves share the same source filename
      if (
        !cleanIncomingRoll &&
        rec.sourceFilename === pageRes.sourceFilename &&
        Math.abs(pageRes.pageNumber - rec.pageNumber) === 1
      ) {
        return true
      }
      return false
    })

    if (matchCandidate) {
      const existingData = (matchCandidate.detectedData || {}) as Record<string, any>
      const existingQuestions: StoredQuestionDetection[] = Array.isArray(existingData.questions)
        ? existingData.questions
        : []
      const existingMp = (existingData.multiPage || {}) as {
        totalSheetPages?: number
        receivedPages?: number[]
        pagePreviews?: Record<string, string>
      }

      const incomingQuestionsByNum = new Map<number, StoredQuestionDetection>()
      for (const a of pageRes.answers) {
        incomingQuestionsByNum.set(a.questionNumber, {
          questionNumber: a.questionNumber,
          selectedOption: a.selectedOption,
          markedOptions: a.markedOptions ?? [],
          bestGuess: a.bestGuess ?? null,
          status: a.status,
          confidence: a.confidence,
          scores: a.scores,
          cropBase64: a.cropBase64 ?? null,
        })
      }

      const mergedByNum = new Map<number, StoredQuestionDetection>()
      for (const prevQ of existingQuestions) {
        const inc = incomingQuestionsByNum.get(prevQ.questionNumber)
        if (inc) {
          mergedByNum.set(prevQ.questionNumber, {
            ...inc,
            overrideOption: prevQ.overrideOption ?? null,
          })
          incomingQuestionsByNum.delete(prevQ.questionNumber)
        } else {
          mergedByNum.set(prevQ.questionNumber, prevQ)
        }
      }
      for (const [qNum, inc] of incomingQuestionsByNum.entries()) {
        mergedByNum.set(qNum, inc)
      }

      const mergedDetections = Array.from(mergedByNum.values()).sort(
        (a, b) => a.questionNumber - b.questionNumber,
      )

      const receivedPages = Array.from(
        new Set([...(existingMp.receivedPages ?? [1]), sheetPage]),
      ).sort((a, b) => a - b)

      const isComplete = receivedPages.length >= totalSheetPages
      const mergedReasons = Array.from(
        new Set([...matchCandidate.reviewReasons, ...pageRes.reviewReasons]),
      ).filter((r) => (isComplete ? r !== "INCOMPLETE_MULTI_PAGE" : true))
      if (!isComplete && !mergedReasons.includes("INCOMPLETE_MULTI_PAGE")) {
        mergedReasons.push("INCOMPLETE_MULTI_PAGE")
      }

      const incomingSet =
        pageRes.setCode?.status === "SELECTED" ? pageRes.setCode.selectedSet : null
      const effectiveSet = matchCandidate.setCode || incomingSet
      const existingRollValid = Boolean(
        matchCandidate.studentRoll && !matchCandidate.studentRoll.includes("?"),
      )
      const effectiveRoll = existingRollValid
        ? matchCandidate.studentRoll
        : cleanIncomingRoll ?? matchCandidate.studentRoll ?? pageRes.rollNumber ?? null
      const rollNeedsReview = config.hasRollNumber && (!effectiveRoll || effectiveRoll.includes("?"))

      const grade = gradeOmrDetections({
        totalQuestions: config.totalQuestions,
        answerKey: config.answerKey,
        hasSetCode: config.hasSetCode,
        setCode: effectiveSet,
        hasRollNumber: config.hasRollNumber,
        studentRoll: effectiveRoll,
        rollNeedsReview,
        baseReviewReasons: mergedReasons,
        detections: mergedDetections,
        marksPerCorrect: config.marksPerCorrect,
        negativeMarking: config.negativeMarking,
        negativeMarkPerWrong: config.negativeMarkPerWrong,
      })

      const incomingPreview = pageRes.warpedPreviewBase64
        ? `data:image/jpeg;base64,${pageRes.warpedPreviewBase64}`
        : null
      const pagePreviews = {
        ...(existingMp.pagePreviews || {}),
        ...(incomingPreview ? { [String(sheetPage)]: incomingPreview } : {}),
      }

      const updated = await tenantDb.omrScanRecord.update({
        where: { id: matchCandidate.id },
        data: {
          status: grade.status,
          studentRoll: effectiveRoll,
          setCode: effectiveSet,
          detectedData: {
            ...existingData,
            partialFiducial: Boolean(existingData.partialFiducial || pageRes.partialFiducial),
            usedManualCorners: Boolean(existingData.usedManualCorners || pageRes.usedManualCorners),
            multiPage: {
              totalSheetPages,
              receivedPages,
              pagePreviews,
            },
            subjectBreakdown: grade.subjectBreakdown ?? null,
            questions: grade.gradedQuestions,
          } as any,
          score: grade.score,
          correctCount: grade.correctCount,
          wrongCount: grade.wrongCount,
          unansweredCount: grade.unansweredCount,
          multiMarkedCount: grade.multiMarkedCount,
          ambiguousCount: grade.ambiguousCount,
          averageConfidence: (matchCandidate.averageConfidence + pageRes.averageConfidence) / 2,
          reviewReasons: grade.reviewReasons,
          verifiedBy: grade.status === "VERIFIED" ? userId : null,
          verifiedAt: grade.status === "VERIFIED" ? new Date() : null,
        },
      })
      return { record: updated, isNewNonFailed: false }
    }
  }

  const recordData = buildScanRecordData(pageRes, config, userId)
  const created = await tenantDb.omrScanRecord.create({
    data: {
      sessionId,
      ...recordData,
    },
  })
  return { record: created, isNewNonFailed: created.status !== "FAILED" }
}

async function chargeForVerifiedOmrSheets(
  mainDb: PrismaClient,
  tenantDb: TenantPrismaClient,
  tenantId: string,
  newlyCreatedBillableIds: string[],
  context: { sessionId?: string; mode: "SESSION" | "QUICK_VERIFY" },
): Promise<{ creditsCharged: number; remainingCreditBalance: number | null }> {
  if (newlyCreatedBillableIds.length === 0) {
    return { creditsCharged: 0, remainingCreditBalance: null }
  }

  try {
    // Records in newlyCreatedBillableIds were just persisted inside this batch.
    // Subtract them from the live count when checking remaining free quota.
    const status = await getResourceQuotaStatus({
      mainDb,
      tenantDb,
      tenantId,
      resourceType: "OMR_SHEET",
      requestedCount: newlyCreatedBillableIds.length,
    })

    const usedBeforeBatch = Math.max(0, status.used - newlyCreatedBillableIds.length)
    const freeRemainingBeforeBatch = Math.max(0, status.limit - usedBeforeBatch)
    const overageSheets = Math.max(0, newlyCreatedBillableIds.length - freeRemainingBeforeBatch)

    if (overageSheets === 0) {
      return { creditsCharged: 0, remainingCreditBalance: status.creditBalance }
    }

    const totalCharge = roundCredits(overageSheets * OMR_VERIFY_CREDIT_COST)
    const res = await chargeTenantCredits(mainDb, {
      tenantId,
      amount: totalCharge,
      description: `OMR ওভারেজ চার্জ: অতিরিক্ত ${overageSheets}টি খাতা × ${OMR_VERIFY_CREDIT_COST} ক্রেডিট`,
      metadata: {
        feature: "OMR_VERIFY",
        billingMode: "overage",
        mode: context.mode,
        sessionId: context.sessionId ?? null,
        sheetsVerified: newlyCreatedBillableIds.length,
        freeSheets: newlyCreatedBillableIds.length - overageSheets,
        overageSheets,
        unitCost: OMR_VERIFY_CREDIT_COST,
      },
    })
    return { creditsCharged: totalCharge, remainingCreditBalance: res.newBalance }
  } catch (err) {
    await tenantDb.omrScanRecord
      .deleteMany({
        where: { id: { in: newlyCreatedBillableIds } },
      })
      .catch(() => {})
    throw err
  }
}

export async function recordScanBatch(
  mainDb: PrismaClient,
  tenantDb: TenantPrismaClient,
  tenantId: string,
  userId: string,
  input: z.infer<typeof recordScanBatchSchema>,
) {
  const session = await tenantDb.omrVerificationSession.findFirst({
    where: { id: input.sessionId, deletedAt: null },
  })

  if (!session) {
    throw new TRPCError({ code: "NOT_FOUND", message: "OMR session not found." })
  }

  const answerKey = (session.answerKey || { default: {} }) as OmrAnswerKeyBundle
  const savedRecords: Array<Awaited<ReturnType<typeof persistScanResultWithMultiPageMerge>>["record"]> = []
  const newlyCreatedBillableIds: string[] = []

  for (let idx = 0; idx < input.engineResults.length; idx++) {
    const pageRes = input.engineResults[idx]!
    const { record, isNewNonFailed } = await persistScanResultWithMultiPageMerge(
      tenantDb,
      session.id,
      pageRes,
      {
        totalQuestions: session.totalQuestions,
        answerKey,
        hasSetCode: session.hasSetCode,
        hasRollNumber: session.hasRollNumber,
        marksPerCorrect: session.marksPerCorrect,
        negativeMarking: session.negativeMarking,
        negativeMarkPerWrong: session.negativeMarkPerWrong,
      },
      userId,
      input.replaceScanId && idx === 0 ? input.replaceScanId : undefined,
    )
    savedRecords.push(record)
    if (isNewNonFailed) {
      newlyCreatedBillableIds.push(record.id)
    }
  }

  const billing = await chargeForVerifiedOmrSheets(
    mainDb,
    tenantDb,
    tenantId,
    newlyCreatedBillableIds,
    { sessionId: session.id, mode: "SESSION" },
  )

  return {
    records: savedRecords,
    creditsCharged: billing.creditsCharged,
    remainingCreditBalance: billing.remainingCreditBalance,
  }
}

function isRealPaperId(raw?: string | null): raw is string {
  if (!raw) return false
  const cleaned = raw.trim()
  return (
    cleaned.length > 0 &&
    cleaned !== "standalone" &&
    cleaned !== "preview-mode" &&
    !cleaned.startsWith("omr:")
  )
}

export async function recordQuickVerifyBatch(
  mainDb: PrismaClient,
  tenantDb: TenantPrismaClient,
  tenantId: string,
  userId: string,
  input: z.infer<typeof recordQuickVerifyBatchSchema>,
) {
  // 1. Collect all real QuestionPaper IDs decoded from QR codes in this batch (or explicit override)
  const detectedPaperIds = input.overridePaperId
    ? [input.overridePaperId]
    : Array.from(
        new Set(
          input.engineResults
            .map((r) => r.qrMetadata?.paperId)
            .filter((pid): pid is string => isRealPaperId(pid)),
        ),
      )

  const firstResolvedPaperId = detectedPaperIds[0] ?? null

  if (!firstResolvedPaperId) {
    const anyAligned = input.engineResults.some((r) => r.success)
    if (!anyAligned) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message:
          "খাতার ৪ কোণার মার্কার শনাক্ত করা যায়নি। পরিষ্কার ছবি তুলুন অথবা মূল্যায়ন সেশন থেকে ম্যানুয়ালি ৪ কোণা নির্বাচন করুন।",
      })
    }

    return {
      requiresPublish: false as const,
      requiresPaperSelection: true as const,
      selectionReason: input.engineResults.some((r) => r.qrDecoded)
        ? ("STANDALONE_QR" as const)
        : ("QR_UNREADABLE" as const),
      unpublishedPapers: [],
      primarySessionId: null as string | null,
      primarySessionTitle: null as string | null,
      records: [],
      quickCards: [],
      creditsCharged: 0,
      remainingCreditBalance: null as number | null,
    }
  }

  // 2. Ensure referenced papers are Published (have a frozen QuestionPaperAnswerKey)
  const unpublishedPapers = await findUnpublishedQuickVerifyPapers(
    tenantDb,
    detectedPaperIds,
  )
  if (unpublishedPapers.length > 0) {
    return {
      requiresPublish: true as const,
      requiresPaperSelection: false as const,
      selectionReason: null as null | "STANDALONE_QR" | "QR_UNREADABLE",
      unpublishedPapers,
      primarySessionId: null as string | null,
      primarySessionTitle: null as string | null,
      records: [],
      quickCards: [],
      creditsCharged: 0,
      remainingCreditBalance: null as number | null,
    }
  }

  // Cache resolved answer bundles & auto-sessions per paperId
  const bundleCache = new Map<string, Awaited<ReturnType<typeof resolveAnswerBundleForPaper>>>()
  const sessionCache = new Map<
    string,
    Awaited<ReturnType<typeof tenantDb.omrVerificationSession.create>>
  >()

  const getBundleAndSession = async (paperId: string) => {
    let bundle = bundleCache.get(paperId)
    if (!bundle) {
      bundle = await resolveAnswerBundleForPaper(mainDb, tenantDb, paperId)
      bundleCache.set(paperId, bundle)
    }

    let autoSession = sessionCache.get(bundle.paperId)
    if (!autoSession) {
      const existing = await tenantDb.omrVerificationSession.findFirst({
        where: {
          questionPaperId: bundle.paperId,
          isQuickAuto: true,
          deletedAt: null,
        },
      })

      if (existing) {
        autoSession = await tenantDb.omrVerificationSession.update({
          where: { id: existing.id },
          data: {
            answerKey: bundle.answerKey as any,
            totalQuestions: bundle.totalQuestions,
            columns: bundle.columns,
            hasRollNumber: bundle.hasRollNumber,
            hasSetCode: bundle.hasSetCode,
          },
        })
      } else {
        autoSession = await tenantDb.omrVerificationSession.create({
          data: {
            title: `দ্রুত যাচাই — ${bundle.title}`,
            sourceType: "QUESTION_PAPER",
            questionPaperId: bundle.paperId,
            isQuickAuto: true,
            columns: bundle.columns,
            totalQuestions: bundle.totalQuestions,
            hasRollNumber: bundle.hasRollNumber,
            hasSetCode: bundle.hasSetCode,
            answerKey: bundle.answerKey as any,
            marksPerCorrect: bundle.marksPerCorrect,
            negativeMarking: bundle.negativeMarking,
            negativeMarkPerWrong: bundle.negativeMarkPerWrong,
            passMarks: bundle.passMarks,
            createdBy: userId,
          },
        })
      }
      sessionCache.set(bundle.paperId, autoSession)
    }

    return { bundle, autoSession }
  }

  const savedRecords: Array<Awaited<ReturnType<typeof persistScanResultWithMultiPageMerge>>["record"]> = []
  const newlyCreatedBillableIds: string[] = []
  const quickCards: Array<{
    scanId: string
    sessionId: string
    sessionTitle: string
    paperId: string
    paperTitle: string
    sourceFilename: string
    pageNumber: number
    status: "VERIFIED" | "NEEDS_REVIEW" | "FAILED"
    studentRoll: string | null
    setCode: string | null
    score: number
    correctCount: number
    wrongCount: number
    unansweredCount: number
    multiMarkedCount: number
    ambiguousCount: number
    passMarks: number
    totalQuestions: number
    reviewReasons: string[]
    subjectBreakdown?: OmrSubjectScoreBreakdown[] | null
  }> = []

  for (const pageRes of input.engineResults) {
    const targetPaperId =
      input.overridePaperId ||
      (isRealPaperId(pageRes.qrMetadata?.paperId)
        ? pageRes.qrMetadata!.paperId
        : firstResolvedPaperId)

    const { bundle, autoSession } = await getBundleAndSession(targetPaperId)
    const answerKey = (autoSession.answerKey || bundle.answerKey) as OmrAnswerKeyBundle

    const { record: created, isNewNonFailed } = await persistScanResultWithMultiPageMerge(
      tenantDb,
      autoSession.id,
      pageRes,
      {
        totalQuestions: autoSession.totalQuestions,
        answerKey,
        hasSetCode: pageRes.qrMetadata
          ? pageRes.qrMetadata.hasSetCode
          : autoSession.hasSetCode,
        hasRollNumber: autoSession.hasRollNumber,
        marksPerCorrect: autoSession.marksPerCorrect,
        negativeMarking: autoSession.negativeMarking,
        negativeMarkPerWrong: autoSession.negativeMarkPerWrong,
      },
      userId,
    )
    if (isNewNonFailed) {
      newlyCreatedBillableIds.push(created.id)
    }
    const recIdx = savedRecords.findIndex((r) => r.id === created.id)
    if (recIdx >= 0) {
      savedRecords[recIdx] = created
    } else {
      savedRecords.push(created)
    }

    const nextCard = {
      scanId: created.id,
      sessionId: autoSession.id,
      sessionTitle: autoSession.title,
      paperId: bundle.paperId,
      paperTitle: bundle.title,
      sourceFilename: created.sourceFilename,
      pageNumber: created.pageNumber,
      status: created.status,
      studentRoll: created.studentRoll,
      setCode: created.setCode,
      score: created.score,
      correctCount: created.correctCount,
      wrongCount: created.wrongCount,
      unansweredCount: created.unansweredCount,
      multiMarkedCount: created.multiMarkedCount,
      ambiguousCount: created.ambiguousCount,
      passMarks: autoSession.passMarks,
      totalQuestions: autoSession.totalQuestions,
      reviewReasons: created.reviewReasons,
      subjectBreakdown: Array.isArray((created.detectedData as any)?.subjectBreakdown)
        ? ((created.detectedData as any).subjectBreakdown as OmrSubjectScoreBreakdown[])
        : null,
    }
    const cardIdx = quickCards.findIndex((c) => c.scanId === created.id)
    if (cardIdx >= 0) {
      quickCards[cardIdx] = nextCard
    } else {
      quickCards.push(nextCard)
    }
  }

  const primarySession = Array.from(sessionCache.values())[0]!

  const billing = await chargeForVerifiedOmrSheets(
    mainDb,
    tenantDb,
    tenantId,
    newlyCreatedBillableIds,
    { sessionId: primarySession.id, mode: "QUICK_VERIFY" },
  )

  return {
    requiresPublish: false as const,
    requiresPaperSelection: false as const,
    selectionReason: null as null | "STANDALONE_QR" | "QR_UNREADABLE",
    unpublishedPapers: [],
    primarySessionId: primarySession.id,
    primarySessionTitle: primarySession.title,
    records: savedRecords,
    quickCards,
    creditsCharged: billing.creditsCharged,
    remainingCreditBalance: billing.remainingCreditBalance,
  }
}

export async function overrideScanResult(
  tenantDb: TenantPrismaClient,
  userId: string,
  input: z.infer<typeof overrideScanResultSchema>,
) {
  const scan = await tenantDb.omrScanRecord.findUnique({
    where: { id: input.scanId },
    include: { session: true },
  })

  if (!scan || scan.session.deletedAt) {
    throw new TRPCError({ code: "NOT_FOUND", message: "OMR scan record not found." })
  }

  const detectedData = (scan.detectedData || {}) as Record<string, any>
  const existingQuestions: StoredQuestionDetection[] = Array.isArray(detectedData.questions)
    ? detectedData.questions
    : []

  const updatedQuestions = existingQuestions.map((q) => {
    const override = input.questionOverrides?.[String(q.questionNumber)]
    if (!override) return q
    return {
      ...q,
      overrideOption: override,
      cropBase64: null,
    }
  })

  const nextRoll =
    input.studentRoll !== undefined ? (input.studentRoll || null) : scan.studentRoll
  const nextName =
    input.studentName !== undefined ? (input.studentName || null) : scan.studentName
  const nextSet =
    input.setCode !== undefined ? (input.setCode || null) : scan.setCode

  const rollFixed = Boolean(nextRoll && !nextRoll.includes("?"))

  const cleanManualReasons =
    input.markVerified
      ? scan.reviewReasons.filter((r) => r !== "INCOMPLETE_MULTI_PAGE")
      : scan.reviewReasons

  const grade = gradeOmrDetections({
    totalQuestions: scan.session.totalQuestions,
    answerKey: (scan.session.answerKey || { default: {} }) as OmrAnswerKeyBundle,
    hasSetCode: scan.session.hasSetCode,
    setCode: nextSet,
    hasRollNumber: scan.session.hasRollNumber,
    studentRoll: nextRoll,
    rollNeedsReview: !rollFixed,
    baseReviewReasons: cleanManualReasons,
    detections: updatedQuestions,
    marksPerCorrect: scan.session.marksPerCorrect,
    negativeMarking: scan.session.negativeMarking,
    negativeMarkPerWrong: scan.session.negativeMarkPerWrong,
  })

  const finalStatus =
    input.markVerified && grade.ambiguousCount === 0 && (!scan.session.hasRollNumber || rollFixed)
      ? "VERIFIED"
      : grade.status

  return tenantDb.omrScanRecord.update({
    where: { id: scan.id },
    data: {
      studentRoll: nextRoll,
      studentName: nextName,
      setCode: nextSet,
      status: finalStatus,
      detectedData: {
        ...detectedData,
        rollCropBase64: rollFixed ? null : detectedData.rollCropBase64,
        subjectBreakdown: grade.subjectBreakdown ?? null,
        questions: grade.gradedQuestions,
      } as any,
      score: grade.score,
      correctCount: grade.correctCount,
      wrongCount: grade.wrongCount,
      unansweredCount: grade.unansweredCount,
      multiMarkedCount: grade.multiMarkedCount,
      ambiguousCount: grade.ambiguousCount,
      reviewReasons: grade.reviewReasons,
      verifiedBy: finalStatus === "VERIFIED" ? userId : scan.verifiedBy,
      verifiedAt: finalStatus === "VERIFIED" ? new Date() : scan.verifiedAt,
    },
  })
}

export async function updateOmrAnswerKey(
  tenantDb: TenantPrismaClient,
  input: z.infer<typeof updateOmrAnswerKeySchema>,
) {
  return tenantDb.$transaction(async (tx) => {
    const session = await tx.omrVerificationSession.findFirst({
      where: { id: input.sessionId, deletedAt: null },
      include: { scans: true },
    })

    if (!session) {
      throw new TRPCError({ code: "NOT_FOUND", message: "OMR session not found." })
    }

    const marksPerCorrect = input.marksPerCorrect ?? session.marksPerCorrect
    const negativeMarking = input.negativeMarking ?? session.negativeMarking
    const negativeMarkPerWrong = input.negativeMarkPerWrong ?? session.negativeMarkPerWrong
    const passMarks = input.passMarks ?? session.passMarks

    const updatedSession = await tx.omrVerificationSession.update({
      where: { id: session.id },
      data: {
        answerKey: input.answerKey as any,
        marksPerCorrect,
        negativeMarking,
        negativeMarkPerWrong,
        passMarks,
      },
    })

    for (const scan of session.scans) {
      if (scan.status === "FAILED") continue
      const detectedData = (scan.detectedData || {}) as Record<string, any>
      const questions = (detectedData.questions || []) as StoredQuestionDetection[]
      const rollFixed = Boolean(scan.studentRoll && !scan.studentRoll.includes("?"))

      const grade = gradeOmrDetections({
        totalQuestions: session.totalQuestions,
        answerKey: input.answerKey,
        hasSetCode: session.hasSetCode,
        setCode: scan.setCode,
        hasRollNumber: session.hasRollNumber,
        studentRoll: scan.studentRoll,
        rollNeedsReview: !rollFixed,
        baseReviewReasons: scan.reviewReasons,
        detections: questions,
        marksPerCorrect,
        negativeMarking,
        negativeMarkPerWrong,
      })

      await tx.omrScanRecord.update({
        where: { id: scan.id },
        data: {
          status: grade.status,
          detectedData: {
            ...detectedData,
            questions: grade.gradedQuestions,
          } as any,
          score: grade.score,
          correctCount: grade.correctCount,
          wrongCount: grade.wrongCount,
          unansweredCount: grade.unansweredCount,
          multiMarkedCount: grade.multiMarkedCount,
          ambiguousCount: grade.ambiguousCount,
          reviewReasons: grade.reviewReasons,
        },
      })
    }

    return updatedSession
  })
}

export async function deleteScanRecord(
  tenantDb: TenantPrismaClient,
  input: z.infer<typeof deleteScanRecordSchema>,
) {
  const existing = await tenantDb.omrScanRecord.findUnique({
    where: { id: input.scanId },
    select: { id: true },
  })
  if (!existing) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Scan record not found." })
  }
  await tenantDb.omrScanRecord.delete({ where: { id: input.scanId } })
  return { deleted: true }
}

export async function deleteOmrSession(
  tenantDb: TenantPrismaClient,
  input: z.infer<typeof deleteOmrSessionSchema>,
) {
  const existing = await tenantDb.omrVerificationSession.findFirst({
    where: { id: input.id, deletedAt: null },
    select: { id: true },
  })
  if (!existing) {
    throw new TRPCError({ code: "NOT_FOUND", message: "OMR session not found." })
  }
  await tenantDb.omrVerificationSession.update({
    where: { id: input.id },
    data: { deletedAt: new Date() },
  })
  return { deleted: true }
}

/**
 * Clears compressed preview images on VERIFIED scans older than `retentionDays`
 * while preserving all grading results, scores, and merit list records.
 */
export async function pruneScanPreviews(
  tenantDb: TenantPrismaClient,
  input: z.infer<typeof pruneScanPreviewsSchema>,
) {
  const cutoff = new Date(Date.now() - input.retentionDays * 24 * 60 * 60 * 1000)
  const result = await tenantDb.omrScanRecord.updateMany({
    where: {
      status: "VERIFIED",
      previewImage: { not: null },
      createdAt: { lt: cutoff },
    },
    data: {
      previewImage: null,
    },
  })
  return { prunedCount: result.count, cutoff }
}
