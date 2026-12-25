import { resolveReferenceFilter } from "../../utils/reference-filter"
import crypto from "node:crypto"
import { TRPCError } from "@trpc/server"
import type { PrismaClient } from "@workspace/db/main"
import type { TenantPrismaClient } from "@workspace/db/tenant"
import { finalizeAttemptInDb } from "./grading.helper"
import { checkAndConsumeResourceQuota } from "../subscription/quota-enforcer.helper"
import {
  chargeOnlineExamMcqsAndPersist,
  ONLINE_EXAM_MCQ_CREDIT_COST,
  refundOnlineExamMcqs,
} from "./online-exam-credits.helper"
import { evaluateSubscriptionValidity } from "../question-paper/services/helpers/credit-charge"
import {
  enforcePaginationDepth,
  trackQuestionAccessAnomaly,
} from "../../utils/anti-scrape"
import type { z } from "zod"
import type {
  createOnlineExamSchema,
  listOnlineExamsSchema,
  updateOnlineExamSchema,
} from "./online-exam.schema"

function generateExamCode(): string {
  // 8-character unambiguous uppercase code
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  const bytes = crypto.randomBytes(8)
  let code = ""
  for (let i = 0; i < 8; i++) {
    code += alphabet[bytes[i]! % alphabet.length]
  }
  return code
}

export async function getOnlineExamStats(tenantDb: TenantPrismaClient) {
  const [total, live, scheduled, draft, ended, totalAttempts] = await Promise.all([
    tenantDb.onlineExam.count({ where: { deletedAt: null } }),
    tenantDb.onlineExam.count({ where: { deletedAt: null, status: "LIVE" } }),
    tenantDb.onlineExam.count({ where: { deletedAt: null, status: "SCHEDULED" } }),
    tenantDb.onlineExam.count({ where: { deletedAt: null, status: "DRAFT" } }),
    tenantDb.onlineExam.count({ where: { deletedAt: null, status: "ENDED" } }),
    tenantDb.examAttempt.count({ where: { exam: { deletedAt: null } } }),
  ])

  return { total, live, scheduled, draft, ended, totalAttempts }
}

export async function listOnlineExams(
  tenantDb: TenantPrismaClient,
  input: z.infer<typeof listOnlineExamsSchema>,
) {
  const { status, classId, search, sort, page, limit } = input
  const where = {
    deletedAt: null,
    ...(status ? { status } : {}),
    ...(classId ? { classId } : {}),
    ...(search
      ? {
          OR: [
            { title: { contains: search, mode: "insensitive" as const } },
            { examCode: { contains: search, mode: "insensitive" as const } },
            { className: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  }

  const orderBy =
    sort === "oldest"
      ? ({ createdAt: "asc" } as const)
      : sort === "title_asc"
        ? ({ title: "asc" } as const)
        : sort === "title_desc"
          ? ({ title: "desc" } as const)
          : ({ createdAt: "desc" } as const)

  const [items, total] = await Promise.all([
    tenantDb.onlineExam.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      include: {
        _count: {
          select: {
            questions: true,
            attempts: true,
          },
        },
      },
    }),
    tenantDb.onlineExam.count({ where }),
  ])

  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  }
}

export async function getOnlineExamById(
  tenantDb: TenantPrismaClient,
  mainDb: PrismaClient,
  id: string,
) {
  const exam = await tenantDb.onlineExam.findFirst({
    where: { id, deletedAt: null },
    include: {
      questions: {
        orderBy: { orderIndex: "asc" },
      },
      _count: {
        select: { attempts: true },
      },
    },
  })

  if (!exam) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Online exam not found.",
    })
  }

  const sourceMcqIds = exam.questions
    .map((q) => q.sourceMcqId)
    .filter((mcqId): mcqId is string => Boolean(mcqId))

  const sourceMcqs =
    sourceMcqIds.length > 0
      ? await mainDb.mcq.findMany({
          where: { id: { in: sourceMcqIds } },
          select: {
            id: true,
            type: true,
            questionUrl: true,
            attachments: {
              select: {
                id: true,
                type: true,
                caption: true,
                content: true,
                url: true,
                table: true,
                bottomContent: true,
                tableBorder: true,
                position: true,
              },
            },
          },
        })
      : []

  const mcqMetaMap = new Map(sourceMcqs.map((m) => [m.id, m]))

  return {
    ...exam,
    questions: exam.questions.map((q) => {
      const meta = q.sourceMcqId ? mcqMetaMap.get(q.sourceMcqId) : undefined
      return {
        ...q,
        mcqType:
          meta?.type ?? (q.statements.length > 0 ? "MULTIPLE" : "SINGLE"),
        questionUrl: q.questionUrl ?? meta?.questionUrl ?? null,
        attachments: meta?.attachments ?? [],
      }
    }),
  }
}

/**
 * Lists QuestionPapers that contain ONLY MCQ questions (no CQ/written questions),
 * so teachers can convert them directly into MCQ-only online exams.
 */
export async function listEligibleMcqPapers(tenantDb: TenantPrismaClient) {
  const papers = await tenantDb.questionPaper.findMany({
    where: {
      deletedAt: null,
      isTemplate: false,
    },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      title: true,
      examName: true,
      classId: true,
      className: true,
      total: true,
      timeInMinutes: true,
      status: true,
      createdAt: true,
      questions: {
        select: {
          id: true,
          mcqId: true,
          assignedMarks: true,
          distribution: {
            select: { marksPerQuestion: true },
          },
        },
      },
    },
  })

  return papers
    .filter((p) => p.questions.length > 0 && p.questions.every((q) => Boolean(q.mcqId)))
    .map((p) => ({
      id: p.id,
      title: p.title,
      examName: p.examName,
      classId: p.classId,
      className: p.className,
      totalMarks: p.total,
      timeInMinutes: p.timeInMinutes,
      status: p.status,
      mcqCount: p.questions.length,
      createdAt: p.createdAt,
    }))
}

export async function createOnlineExam(
  tenantDb: TenantPrismaClient,
  mainDb: PrismaClient,
  tenantId: string,
  userId: string,
  input: z.infer<typeof createOnlineExamSchema>,
) {
  // Enforce active subscription & online exam period quota
  const subscription = await mainDb.subscription.findUnique({
    where: { tenantId },
    select: {
      status: true,
      billingCycle: true,
      currentPeriodStart: true,
      currentPeriodEnd: true,
      trialEndsAt: true,
      plan: {
        select: {
          name: true,
          features: true,
        },
      },
    },
  })

  const validity = evaluateSubscriptionValidity(subscription)
  if (!validity.isValid) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "অনলাইন পরীক্ষা তৈরি করার জন্য একটি সক্রিয় সাবস্ক্রিপশন প্রয়োজন।",
    })
  }

  const isYearly = subscription?.billingCycle === "YEARLY"
  const qbFeatures = (subscription?.plan?.features as any)?.questionPaperBuilder || {}
  const onlineExamLimit = isYearly
    ? (qbFeatures.onlineExamsYearly ?? 60)
    : (qbFeatures.onlineExamsMonthly ?? 5)

  if (onlineExamLimit > 0 && subscription?.currentPeriodStart) {
    const usedThisPeriod = await tenantDb.onlineExam.count({
      where: {
        deletedAt: null,
        createdAt: { gte: subscription.currentPeriodStart },
      },
    })
    if (usedThisPeriod >= onlineExamLimit) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: `আপনার বর্তমান প্ল্যানের অনলাইন পরীক্ষার কোটা (${onlineExamLimit}টি) পূর্ণ হয়ে গেছে। আরও পরীক্ষা তৈরি করতে প্ল্যান আপগ্রেড করুন।`,
      })
    }
  }

  let classId: string | null = input.classId ?? null
  let className: string | null = input.className ?? null

  type FrozenQuestion = {
    sourceMcqId: string
    orderIndex: number
    marks: number
    question: string
    options: string[]
    statements: string[]
    isMath: boolean
    questionUrl: string | null
    correctAnswer: string
    explanation: string | null
  }

  const frozenQuestions: FrozenQuestion[] = []

  if (input.questionPaperId) {
    const paper = await tenantDb.questionPaper.findFirst({
      where: { id: input.questionPaperId, deletedAt: null },
      include: {
        questions: {
          orderBy: { orderIndex: "asc" },
          include: {
            distribution: { select: { marksPerQuestion: true } },
          },
        },
      },
    })

    if (!paper) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Selected Question Paper was not found.",
      })
    }

    if (paper.questions.length === 0) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Selected Question Paper has no questions.",
      })
    }

    const hasNonMcq = paper.questions.some((q) => !q.mcqId)
    if (hasNonMcq) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Online exams only allow MCQ questions. The selected paper contains non-MCQ questions.",
      })
    }

    classId = paper.classId
    className = paper.className

    const mcqIds = paper.questions.map((q) => q.mcqId!).filter(Boolean)
    const mcqs = await mainDb.mcq.findMany({
      where: { id: { in: mcqIds }, deletedAt: null },
      select: {
        id: true,
        question: true,
        options: true,
        statements: true,
        isMath: true,
        questionUrl: true,
        answer: true,
        explanation: true,
      },
    })
    const mcqMap = new Map(mcqs.map((m) => [m.id, m]))

    for (let i = 0; i < paper.questions.length; i++) {
      const pq = paper.questions[i]!
      const mcq = mcqMap.get(pq.mcqId!)
      if (!mcq) continue

      const marks = pq.assignedMarks ?? pq.distribution?.marksPerQuestion ?? input.marksPerQuestion
      frozenQuestions.push({
        sourceMcqId: mcq.id,
        orderIndex: i,
        marks: marks > 0 ? marks : input.marksPerQuestion,
        question: mcq.question,
        options: mcq.options,
        statements: mcq.statements,
        isMath: mcq.isMath,
        questionUrl: mcq.questionUrl,
        correctAnswer: mcq.answer,
        explanation: mcq.explanation,
      })
    }
  } else if (input.mcqIds && input.mcqIds.length > 0) {
    const mcqs = await mainDb.mcq.findMany({
      where: { id: { in: input.mcqIds }, deletedAt: null },
      select: {
        id: true,
        question: true,
        options: true,
        statements: true,
        isMath: true,
        questionUrl: true,
        answer: true,
        explanation: true,
      },
    })

    const mcqMap = new Map(mcqs.map((m) => [m.id, m]))
    input.mcqIds.forEach((id, idx) => {
      const mcq = mcqMap.get(id)
      if (!mcq) return
      frozenQuestions.push({
        sourceMcqId: mcq.id,
        orderIndex: idx,
        marks: input.marksPerQuestion,
        question: mcq.question,
        options: mcq.options,
        statements: mcq.statements,
        isMath: mcq.isMath,
        questionUrl: mcq.questionUrl,
        correctAnswer: mcq.answer,
        explanation: mcq.explanation,
      })
    })
  }

  // Only require questions immediately if creating from QuestionPaper or explicit mcqIds.
  // Normal Class + Subject creation starts with 0 questions and redirects to /online-exam/picker/[examId].
  if (
    (input.questionPaperId || (input.mcqIds && input.mcqIds.length > 0)) &&
    frozenQuestions.length === 0
  ) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "No valid MCQ questions found to create the online exam.",
    })
  }

  const totalMarks =
    Math.round(frozenQuestions.reduce((sum, q) => sum + q.marks, 0) * 100) / 100

  let initialStatus: "DRAFT" | "SCHEDULED" | "LIVE" = "DRAFT"
  if (input.publishImmediately && frozenQuestions.length > 0) {
    initialStatus =
      input.startTime && input.startTime > new Date() ? "SCHEDULED" : "LIVE"
  }

  // Generate unique examCode
  let examCode = generateExamCode()
  const existing = await tenantDb.onlineExam.findUnique({ where: { examCode } })
  if (existing) {
    examCode = generateExamCode()
  }

  const normalizedAllowed = Array.from(
    new Set(
      (input.allowedIdentifiers ?? [])
        .map((id) => id.trim().toLowerCase())
        .filter(Boolean),
    ),
  )

  const persistExam = () =>
    tenantDb.onlineExam.create({
      data: {
        title: input.title,
        description: input.description ?? null,
        examCode,
        passcode: input.passcode || null,
        questionPaperId: input.questionPaperId ?? null,
        classId,
        className,
        subjectId: input.subjectId ?? null,
        startTime: input.startTime ?? null,
        endTime: input.endTime ?? null,
        durationMinutes: input.durationMinutes,
        status: initialStatus,
        totalMarks,
        passMarks: input.passMarks,
        negativeMarking: input.negativeMarking,
        negativeMarkPerWrong: input.negativeMarkPerWrong,
        questionDisplayMode: input.questionDisplayMode,
        noBacktracking:
          input.questionDisplayMode === "ONE_BY_ONE" ? input.noBacktracking : false,
        enableWatermark: input.enableWatermark,
        enableDeviceLock: input.enableDeviceLock,
        showLeaderboard: input.showLeaderboard,
        restrictToRoster: input.restrictToRoster,
        allowedIdentifiers: normalizedAllowed,
        requiredStudentFields: input.requiredStudentFields as any,
        shuffleQuestions: input.shuffleQuestions,
        shuffleOptions: input.shuffleOptions,
        maxAttempts: input.maxAttempts,
        requireFullscreen: input.requireFullscreen,
        maxTabSwitches: input.maxTabSwitches,
        autoSubmitOnViolation: input.autoSubmitOnViolation,
        disableCopyPaste: input.disableCopyPaste,
        showResultImmediately: input.showResultImmediately,
        showCorrectAnswers: input.showCorrectAnswers,
        createdBy: userId,
        updatedBy: userId,
        publishedAt:
          input.publishImmediately && frozenQuestions.length > 0 ? new Date() : null,
        ...(frozenQuestions.length > 0
          ? {
              questions: {
                create: frozenQuestions,
              },
            }
          : {}),
      },
      include: {
        _count: { select: { questions: true } },
      },
    })

  // Limit-First Hybrid mode: enforce ONLINE_EXAM quota (0 credits within limit;
  // overage credits only after monthly plan limit is exhausted).
  await checkAndConsumeResourceQuota({
    mainDb,
    tenantDb,
    tenantId,
    resourceType: "ONLINE_EXAM",
    count: 1,
    description: `ওভারেজ চার্জ: অতিরিক্ত ১টি অনলাইন পরীক্ষা (${input.title})`,
    metadata: {
      feature: "online_exam",
      examCode,
      questionPaperId: input.questionPaperId ?? null,
    },
  })

  return persistExam()
}

export async function updateOnlineExam(
  tenantDb: TenantPrismaClient,
  userId: string,
  input: z.infer<typeof updateOnlineExamSchema>,
) {
  const { id, ...rest } = input
  const existing = await tenantDb.onlineExam.findFirst({
    where: { id, deletedAt: null },
  })
  if (!existing) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Online exam not found." })
  }

  return tenantDb.onlineExam.update({
    where: { id },
    data: {
      ...rest,
      updatedBy: userId,
    },
  })
}

export async function publishOnlineExam(tenantDb: TenantPrismaClient, id: string) {
  const exam = await tenantDb.onlineExam.findFirst({
    where: { id, deletedAt: null },
    include: { _count: { select: { questions: true } } },
  })
  if (!exam) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Online exam not found." })
  }
  if (exam._count.questions === 0) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Cannot publish an exam with zero questions.",
    })
  }

  const nextStatus =
    exam.startTime && exam.startTime > new Date() ? "SCHEDULED" : "LIVE"

  return tenantDb.onlineExam.update({
    where: { id },
    data: {
      status: nextStatus,
      publishedAt: exam.publishedAt ?? new Date(),
    },
  })
}

export async function endOnlineExam(tenantDb: TenantPrismaClient, id: string) {
  const exam = await tenantDb.onlineExam.findFirst({
    where: { id, deletedAt: null },
  })
  if (!exam) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Online exam not found." })
  }

  const activeAttempts = await tenantDb.examAttempt.findMany({
    where: { examId: id, status: "IN_PROGRESS" },
    select: { id: true },
  })

  for (const attempt of activeAttempts) {
    await finalizeAttemptInDb(tenantDb, attempt.id, "AUTO_SUBMITTED")
  }

  return tenantDb.onlineExam.update({
    where: { id },
    data: {
      status: "ENDED",
      endTime: exam.endTime ?? new Date(),
    },
  })
}

export async function deleteOnlineExam(tenantDb: TenantPrismaClient, id: string) {
  const exam = await tenantDb.onlineExam.findFirst({
    where: { id, deletedAt: null },
  })
  if (!exam) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Online exam not found." })
  }

  return tenantDb.onlineExam.update({
    where: { id },
    data: { deletedAt: new Date(), status: "ARCHIVED" },
  })
}

export async function getExamMonitor(tenantDb: TenantPrismaClient, examId: string) {
  const exam = await tenantDb.onlineExam.findFirst({
    where: { id: examId, deletedAt: null },
    select: {
      id: true,
      title: true,
      examCode: true,
      passcode: true,
      status: true,
      durationMinutes: true,
      totalMarks: true,
      maxTabSwitches: true,
      autoSubmitOnViolation: true,
      startTime: true,
      endTime: true,
    },
  })

  if (!exam) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Online exam not found." })
  }

  const attempts = await tenantDb.examAttempt.findMany({
    where: { examId },
    orderBy: [{ status: "asc" }, { violationCount: "desc" }, { startedAt: "desc" }],
    include: {
      violations: {
        orderBy: { occurredAt: "desc" },
        take: 10,
      },
      _count: {
        select: { answers: true, violations: true },
      },
    },
  })

  return { exam, attempts }
}

export async function getExamResults(tenantDb: TenantPrismaClient, examId: string) {
  const exam = await tenantDb.onlineExam.findFirst({
    where: { id: examId, deletedAt: null },
    include: {
      questions: {
        orderBy: { orderIndex: "asc" },
        select: {
          id: true,
          question: true,
          correctAnswer: true,
          marks: true,
          orderIndex: true,
        },
      },
    },
  })

  if (!exam) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Online exam not found." })
  }

  const attempts = await tenantDb.examAttempt.findMany({
    where: {
      examId,
      status: { in: ["SUBMITTED", "AUTO_SUBMITTED", "DISQUALIFIED"] },
    },
    orderBy: [{ score: "desc" }, { submittedAt: "asc" }],
    include: {
      answers: {
        select: { examQuestionId: true, selectedOption: true },
      },
    },
  })

  const totalCompleted = attempts.length
  const scores = attempts.map((a) => a.score)
  const avgScore =
    totalCompleted > 0
      ? Math.round((scores.reduce((s, v) => s + v, 0) / totalCompleted) * 100) / 100
      : 0
  const highestScore = totalCompleted > 0 ? Math.max(...scores) : 0
  const lowestScore = totalCompleted > 0 ? Math.min(...scores) : 0
  const passedCount = attempts.filter(
    (a) => a.status !== "DISQUALIFIED" && a.score >= exam.passMarks,
  ).length

  return {
    exam: {
      id: exam.id,
      title: exam.title,
      examCode: exam.examCode,
      totalMarks: exam.totalMarks,
      passMarks: exam.passMarks,
      negativeMarking: exam.negativeMarking,
      negativeMarkPerWrong: exam.negativeMarkPerWrong,
      questionCount: exam.questions.length,
    },
    summary: {
      totalCompleted,
      avgScore,
      highestScore,
      lowestScore,
      passedCount,
      passRate: totalCompleted > 0 ? Math.round((passedCount / totalCompleted) * 100) : 0,
    },
    attempts: attempts.map((a, idx) => ({
      rank: idx + 1,
      id: a.id,
      studentName: a.studentName,
      studentIdentifier: a.studentIdentifier,
      status: a.status,
      score: a.score,
      correctCount: a.correctCount,
      wrongCount: a.wrongCount,
      unansweredCount: a.unansweredCount,
      tabSwitchCount: a.tabSwitchCount,
      violationCount: a.violationCount,
      startedAt: a.startedAt,
      submittedAt: a.submittedAt,
      passed: a.status !== "DISQUALIFIED" && a.score >= exam.passMarks,
    })),
  }
}

export async function browseMcqs(
  mainDb: PrismaClient,
  tenantId: string,
  input: {
    subjectId?: string
    chapterId?: string
    mcqType?: string
    board?: string
    source?: string
    ownership: "ALL" | "OWN" | "GLOBAL"
    difficulty?: "EASY" | "MEDIUM" | "HARD"
    sort: "newest" | "oldest" | "popular"
    search?: string
    page: number
    limit: number
  },
  userId?: string,
) {
  const {
    subjectId,
    chapterId,
    mcqType,
    board,
    source,
    ownership,
    difficulty,
    sort,
    search,
    page,
    limit,
  } = input

  const hasNarrowingFilter = Boolean(
    chapterId || board || source || (search && search.trim().length > 0),
  )
  enforcePaginationDepth({ page, hasNarrowingFilter })
  await trackQuestionAccessAnomaly(mainDb, {
    tenantId,
    userId,
    page,
    category: "ONLINE_EXAM_MCQ",
    hasSearchFilter: hasNarrowingFilter,
  })

  const ownershipClause =
    ownership === "OWN"
      ? { tenantId, isGlobal: false }
      : ownership === "GLOBAL"
        ? { isGlobal: true }
        : { OR: [{ isGlobal: true }, { tenantId }] }

  const resolvedBoardRefFilter = board
    ? await resolveReferenceFilter(mainDb.mcq, board, { subjectId, chapterId })
    : undefined

  const where: any = {
    isActive: true,
    deletedAt: null,
    ...ownershipClause,
    ...(subjectId ? { subjectId } : {}),
    ...(chapterId ? { chapterId } : {}),
    ...(mcqType ? { type: mcqType } : {}),
    ...(resolvedBoardRefFilter ? { reference: resolvedBoardRefFilter } : {}),
    ...(source ? { source } : {}),
    ...(difficulty ? { difficulty } : {}),
    ...(search
      ? {
          question: { contains: search, mode: "insensitive" as const },
        }
      : {}),
  }

  const orderBy =
    sort === "oldest"
      ? [{ createdAt: "asc" as const }]
      : sort === "popular"
        ? [{ popularityCount: "desc" as const }, { createdAt: "desc" as const }]
        : [{ createdAt: "desc" as const }]

  const [items, total] = await Promise.all([
    mainDb.mcq.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        question: true,
        options: true,
        statements: true,
        type: true,
        isMath: true,
        difficulty: true,
        reference: true,
        source: true,
        session: true,
        subjectId: true,
        chapterId: true,
        attachments: {
          select: {
            id: true,
            type: true,
            url: true,
            caption: true,
            content: true,
            table: true,
          },
        },
        chapter: {
          select: {
            id: true,
            nameBn: true,
            nameEn: true,
          },
        },
        subject: {
          select: {
            id: true,
            nameBn: true,
            nameEn: true,
          },
        },
      },
    }),
    mainDb.mcq.count({ where }),
  ])

  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  }
}

export async function getMcqFilterOptions(
  mainDb: PrismaClient,
  tenantId: string,
  subjectId?: string,
) {
  const rows = await mainDb.mcq.findMany({
    where: {
      isActive: true,
      deletedAt: null,
      OR: [{ isGlobal: true }, { tenantId }],
      ...(subjectId ? { subjectId } : {}),
    },
    select: {
      reference: true,
      source: true,
    },
  })

  const boardMap = new Map<string, number>()
  const sourceMap = new Map<string, number>()

  for (const row of rows) {
    if (Array.isArray(row.reference)) {
      for (const ref of row.reference) {
        const trimmed = ref.trim()
        if (trimmed) {
          boardMap.set(trimmed, (boardMap.get(trimmed) ?? 0) + 1)
        }
      }
    }
    if (row.source) {
      const trimmed = row.source.trim()
      if (trimmed) {
        sourceMap.set(trimmed, (sourceMap.get(trimmed) ?? 0) + 1)
      }
    }
  }

  const boardYears = Array.from(boardMap.entries())
    .map(([rawRef, count]) => ({ rawRef, count }))
    .sort((a, b) => b.count - a.count)

  const sources = Array.from(sourceMap.entries())
    .map(([rawSource, count]) => ({ rawSource, count }))
    .sort((a, b) => b.count - a.count)

  return { boardYears, sources }
}

export async function replaceExamMcqs(
  tenantDb: TenantPrismaClient,
  mainDb: PrismaClient,
  tenantId: string,
  userId: string,
  input: {
    examId: string
    mcqIds: string[]
    marksPerQuestion: number
  },
) {
  const exam = await tenantDb.onlineExam.findFirst({
    where: { id: input.examId, deletedAt: null },
    select: {
      id: true,
      status: true,
      questionPaperId: true,
      _count: { select: { questions: true } },
    },
  })

  if (!exam) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Online exam not found." })
  }

  const mcqs = await mainDb.mcq.findMany({
    where: { id: { in: input.mcqIds }, deletedAt: null },
    select: {
      id: true,
      question: true,
      options: true,
      statements: true,
      isMath: true,
      questionUrl: true,
      answer: true,
      explanation: true,
    },
  })

  const mcqMap = new Map(mcqs.map((m) => [m.id, m]))
  const orderedQuestions = input.mcqIds
    .map((id, idx) => {
      const mcq = mcqMap.get(id)
      if (!mcq) return null
      return {
        examId: exam.id,
        sourceMcqId: mcq.id,
        orderIndex: idx,
        marks: input.marksPerQuestion,
        question: mcq.question,
        options: mcq.options,
        statements: mcq.statements,
        isMath: mcq.isMath,
        questionUrl: mcq.questionUrl,
        correctAnswer: mcq.answer,
        explanation: mcq.explanation,
      }
    })
    .filter((q): q is NonNullable<typeof q> => Boolean(q))

  if (orderedQuestions.length === 0) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "No valid MCQs found.",
    })
  }

  const totalMarks =
    Math.round(orderedQuestions.length * input.marksPerQuestion * 100) / 100
  const previousCount = exam._count.questions
  const nextCount = orderedQuestions.length
  const delta = nextCount - previousCount

  const persistQuestions = () =>
    tenantDb.$transaction(async (tx) => {
      await tx.onlineExamQuestion.deleteMany({
        where: { examId: exam.id },
      })
      await tx.onlineExamQuestion.createMany({
        data: orderedQuestions,
      })
      await tx.onlineExam.update({
        where: { id: exam.id },
        data: {
          totalMarks,
          updatedBy: userId,
        },
      })
    })

  if (delta > 0) {
    await chargeOnlineExamMcqsAndPersist({
      mainDb,
      tenantId,
      mcqCount: delta,
      description: `Online exam MCQ addition (+${delta} MCQs)`,
      metadata: {
        feature: "online_exam_mcq",
        examId: exam.id,
        previousCount,
        nextCount,
        delta,
        unitCost: ONLINE_EXAM_MCQ_CREDIT_COST,
      },
      persist: persistQuestions,
    })
  } else {
    await persistQuestions()
    if (delta < 0 && !exam.questionPaperId) {
      await refundOnlineExamMcqs({
        mainDb,
        tenantId,
        mcqCount: Math.abs(delta),
        description: `Refund: ${Math.abs(delta)} MCQ(s) removed from online exam`,
        metadata: {
          feature: "online_exam_mcq_refund",
          examId: exam.id,
          previousCount,
          nextCount,
          delta,
          unitCost: ONLINE_EXAM_MCQ_CREDIT_COST,
        },
      })
    }
  }

  return {
    examId: exam.id,
    questionCount: orderedQuestions.length,
    totalMarks,
  }
}

export async function pickRandomMcqIds(
  mainDb: PrismaClient,
  tenantId: string,
  input: { subjectId?: string; count: number },
) {
  const candidates = await mainDb.mcq.findMany({
    where: {
      isActive: true,
      deletedAt: null,
      OR: [{ isGlobal: true }, { tenantId }],
      ...(input.subjectId ? { subjectId: input.subjectId } : {}),
    },
    select: { id: true },
    take: 500,
  })

  const ids = candidates.map((c) => c.id)
  for (let i = ids.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1)
    ;[ids[i], ids[j]] = [ids[j]!, ids[i]!]
  }

  return ids.slice(0, input.count)
}

export async function removeExamQuestion(
  tenantDb: TenantPrismaClient,
  mainDb: PrismaClient,
  tenantId: string,
  userId: string,
  input: {
    examId: string
    questionId: string
  },
) {
  const exam = await tenantDb.onlineExam.findFirst({
    where: { id: input.examId, deletedAt: null },
    include: {
      questions: {
        orderBy: { orderIndex: "asc" },
      },
    },
  })

  if (!exam) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Online exam not found." })
  }

  if (
    exam.status === "LIVE" ||
    exam.status === "ENDED" ||
    exam.status === "ARCHIVED"
  ) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "চলমান বা সমাপ্ত পরীক্ষার প্রশ্ন মুছে ফেলা যাবে না।",
    })
  }

  const questionToDelete = exam.questions.find((q) => q.id === input.questionId)
  if (!questionToDelete) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Question not found in this exam.",
    })
  }

  if (exam.questions.length <= 1) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "পরীক্ষায় কমপক্ষে ১টি প্রশ্ন থাকতে হবে। সব প্রশ্ন মুছে ফেলা যাবে না।",
    })
  }

  const remainingQuestions = exam.questions.filter((q) => q.id !== input.questionId)
  const marksPerQ = remainingQuestions[0]?.marks || 1
  const newTotalMarks = Math.round(remainingQuestions.length * marksPerQ * 100) / 100

  await tenantDb.$transaction(async (tx) => {
    await tx.onlineExamQuestion.delete({
      where: { id: input.questionId },
    })

    // Re-index remaining questions
    for (let i = 0; i < remainingQuestions.length; i++) {
      const q = remainingQuestions[i]
      if (q && q.orderIndex !== i) {
        await tx.onlineExamQuestion.update({
          where: { id: q.id },
          data: { orderIndex: i },
        })
      }
    }

    await tx.onlineExam.update({
      where: { id: exam.id },
      data: {
        totalMarks: newTotalMarks,
        updatedBy: userId,
      },
    })
  })

  if (!exam.questionPaperId) {
    await refundOnlineExamMcqs({
      mainDb,
      tenantId,
      mcqCount: 1,
      description: "Refund: 1 MCQ removed from online exam",
      metadata: {
        feature: "online_exam_mcq_refund",
        examId: exam.id,
        questionId: input.questionId,
        unitCost: ONLINE_EXAM_MCQ_CREDIT_COST,
      },
    })
  }

  return { success: true, remainingCount: remainingQuestions.length }
}

