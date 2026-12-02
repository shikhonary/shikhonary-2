import { TRPCError } from "@trpc/server"
import type { PrismaClient } from "@workspace/db/main"
import type { TenantPrismaClient } from "@workspace/db/tenant"
import type { z } from "zod"
import { getTenantSubscriptionDetails } from "../subscription/subscription.service"
import {
  gradeOmrDetections,
  normalizeAnswerToOmrLetter,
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
      columns: (omrSettings.columns === 2 || omrSettings.columns === 3 || omrSettings.columns === 4
        ? omrSettings.columns
        : 4) as 2 | 3 | 4,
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

    totalQuestions = Math.min(exam.questions.length, columns * 25)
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

async function assertScanQuota(
  mainDb: PrismaClient,
  tenantId: string,
  tenantDb: TenantPrismaClient,
  requestedPages: number,
): Promise<number> {
  const subStatus = await getTenantSubscriptionDetails(mainDb, tenantId, tenantDb)
  const omrQuota = subStatus.quotas.omrSheets
  if (omrQuota.remaining < requestedPages) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: `আপনার মাসিক OMR শিট স্ক্যান সীমা (${omrQuota.limit}টি) পূর্ণ হয়েছে অথবা অবশিষ্ট (${omrQuota.remaining}টি) যথেষ্ট নয়।`,
    })
  }
  return omrQuota.remaining
}

export async function checkQuickScanQuota(
  mainDb: PrismaClient,
  tenantDb: TenantPrismaClient,
  tenantId: string,
  input: z.infer<typeof checkQuickScanQuotaSchema>,
) {
  const remainingQuota = await assertScanQuota(
    mainDb,
    tenantId,
    tenantDb,
    input.requestedPages,
  )
  return { remainingQuota }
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

  const remainingQuota = await assertScanQuota(
    mainDb,
    tenantId,
    tenantDb,
    input.requestedPages,
  )

  return {
    sessionId: session.id,
    columns: session.columns as 2 | 3 | 4,
    totalQuestions: session.totalQuestions,
    hasRollNumber: session.hasRollNumber,
    hasSetCode: session.hasSetCode,
    remainingQuota,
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
    baseReviewReasons: pageRes.reviewReasons,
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
    previewImage: pageRes.warpedPreviewBase64
      ? `data:image/jpeg;base64,${pageRes.warpedPreviewBase64}`
      : null,
    verifiedBy: grade.status === "VERIFIED" ? userId : null,
    verifiedAt: grade.status === "VERIFIED" ? new Date() : null,
  }
}

export async function recordScanBatch(
  tenantDb: TenantPrismaClient,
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
  const savedRecords = []

  for (let idx = 0; idx < input.engineResults.length; idx++) {
    const pageRes = input.engineResults[idx]!
    const recordData = buildScanRecordData(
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
    )

    if (input.replaceScanId && idx === 0) {
      const updated = await tenantDb.omrScanRecord.update({
        where: { id: input.replaceScanId },
        data: recordData,
      })
      savedRecords.push(updated)
    } else {
      const created = await tenantDb.omrScanRecord.create({
        data: {
          sessionId: session.id,
          ...recordData,
        },
      })
      savedRecords.push(created)
    }
  }

  return savedRecords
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

  const savedRecords = []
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
  }> = []

  for (const pageRes of input.engineResults) {
    const targetPaperId =
      input.overridePaperId ||
      (isRealPaperId(pageRes.qrMetadata?.paperId)
        ? pageRes.qrMetadata!.paperId
        : firstResolvedPaperId)

    const { bundle, autoSession } = await getBundleAndSession(targetPaperId)
    const answerKey = (autoSession.answerKey || bundle.answerKey) as OmrAnswerKeyBundle

    const recordData = buildScanRecordData(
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

    const created = await tenantDb.omrScanRecord.create({
      data: {
        sessionId: autoSession.id,
        ...recordData,
      },
    })
    savedRecords.push(created)

    quickCards.push({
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
    })
  }

  const primarySession = Array.from(sessionCache.values())[0]!

  return {
    requiresPublish: false as const,
    requiresPaperSelection: false as const,
    selectionReason: null as null | "STANDALONE_QR" | "QR_UNREADABLE",
    unpublishedPapers: [],
    primarySessionId: primarySession.id,
    primarySessionTitle: primarySession.title,
    records: savedRecords,
    quickCards,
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

  const grade = gradeOmrDetections({
    totalQuestions: scan.session.totalQuestions,
    answerKey: (scan.session.answerKey || { default: {} }) as OmrAnswerKeyBundle,
    hasSetCode: scan.session.hasSetCode,
    setCode: nextSet,
    hasRollNumber: scan.session.hasRollNumber,
    studentRoll: nextRoll,
    rollNeedsReview: !rollFixed,
    baseReviewReasons: scan.reviewReasons,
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
