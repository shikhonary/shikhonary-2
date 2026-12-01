import crypto from "node:crypto"
import { TRPCError } from "@trpc/server"
import { db } from "@workspace/db/main"
import { getTenantDb, type TenantPrismaClient } from "@workspace/db/tenant"
import type { z } from "zod"
import {
  finalizeAttemptInDb,
  resolveCorrectOptionText,
} from "../online-exam/grading.helper"
import type {
  getExamLobbySchema,
  heartbeatSchema,
  logExamViolationSchema,
  saveExamAnswerSchema,
  startExamAttemptSchema,
  submitExamAttemptSchema,
} from "./exam-runner.schema"

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex")
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1)
    ;[arr[i], arr[j]] = [arr[j]!, arr[i]!]
  }
  return arr
}

export async function resolveTenantBySlug(slug: string) {
  const tenant = await db.tenant.findFirst({
    where: {
      slug,
      isActive: true,
      isSuspended: false,
      deletedAt: null,
    },
    select: {
      id: true,
      name: true,
      nameBn: true,
      slug: true,
      logo: true,
      connectionString: true,
    },
  })

  if (!tenant) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "প্রতিষ্ঠানটি খুঁজে পাওয়া যায়নি অথবা বর্তমানে নিষ্ক্রিয় রয়েছে।",
    })
  }

  const { connectionString, ...publicTenant } = tenant
  const tenantDb = getTenantDb(tenant.id, connectionString) as TenantPrismaClient

  return { tenant: publicTenant, tenantDb }
}

async function fetchMcqMetaMap(
  questions: Array<{ sourceMcqId: string | null }>,
) {
  const sourceIds = questions
    .map((q) => q.sourceMcqId)
    .filter((id): id is string => Boolean(id))

  if (sourceIds.length === 0) {
    return new Map()
  }

  const mcqs = await db.mcq.findMany({
    where: { id: { in: sourceIds } },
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

  return new Map(mcqs.map((m) => [m.id, m]))
}

async function verifyAttemptSession(
  tenantDb: TenantPrismaClient,
  attemptId: string,
  attemptToken: string,
) {
  const attempt = await tenantDb.examAttempt.findUnique({
    where: { id: attemptId },
    include: {
      exam: true,
    },
  })

  if (!attempt) {
    throw new TRPCError({ code: "NOT_FOUND", message: "পরীক্ষার তথ্য খুঁজে পাওয়া যায়নি।" })
  }

  if (attempt.attemptTokenHash !== hashToken(attemptToken)) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "এই পরীক্ষাটি অন্য ট্যাব বা ডিভাইস থেকে চালু করা হয়েছে।",
    })
  }

  return attempt
}

export async function getExamLobby(input: z.infer<typeof getExamLobbySchema>) {
  const { tenant, tenantDb } = await resolveTenantBySlug(input.tenantSlug)

  const exam = await tenantDb.onlineExam.findFirst({
    where: {
      examCode: input.examCode.toUpperCase(),
      deletedAt: null,
      status: { not: "ARCHIVED" },
    },
    include: {
      _count: { select: { questions: true } },
    },
  })

  if (!exam || exam.status === "DRAFT") {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "অনলাইন পরীক্ষাটি পাওয়া যায়নি অথবা এখনও প্রকাশ করা হয়নি।",
    })
  }

  const reqFields = (exam.requiredStudentFields as Record<string, boolean> | null) ?? {
    batchName: false,
    institution: false,
    guardianPhone: false,
  }

  return {
    tenant,
    exam: {
      id: exam.id,
      title: exam.title,
      description: exam.description,
      examCode: exam.examCode,
      className: exam.className,
      status: exam.status,
      startTime: exam.startTime,
      endTime: exam.endTime,
      durationMinutes: exam.durationMinutes,
      totalMarks: exam.totalMarks,
      passMarks: exam.passMarks,
      negativeMarking: exam.negativeMarking,
      negativeMarkPerWrong: exam.negativeMarkPerWrong,
      maxAttempts: exam.maxAttempts,
      questionDisplayMode: exam.questionDisplayMode,
      noBacktracking: exam.noBacktracking,
      enableWatermark: exam.enableWatermark,
      enableDeviceLock: exam.enableDeviceLock,
      showLeaderboard: exam.showLeaderboard,
      showResultImmediately: exam.showResultImmediately,
      showCorrectAnswers: exam.showCorrectAnswers,
      restrictToRoster: exam.restrictToRoster,
      requiredStudentFields: {
        batchName: Boolean(reqFields.batchName),
        institution: Boolean(reqFields.institution),
        guardianPhone: Boolean(reqFields.guardianPhone),
      },
      requiresPasscode: Boolean(exam.passcode),
      requireFullscreen: exam.requireFullscreen,
      maxTabSwitches: exam.maxTabSwitches,
      autoSubmitOnViolation: exam.autoSubmitOnViolation,
      disableCopyPaste: exam.disableCopyPaste,
      questionCount: exam._count.questions,
    },
  }
}

export async function startExamAttempt(
  input: z.infer<typeof startExamAttemptSchema>,
  meta: { ipAddress: string | null; userAgent: string | null },
) {
  const { tenant, tenantDb } = await resolveTenantBySlug(input.tenantSlug)

  const exam = await tenantDb.onlineExam.findFirst({
    where: {
      examCode: input.examCode.toUpperCase(),
      deletedAt: null,
    },
    include: {
      questions: {
        orderBy: { orderIndex: "asc" },
      },
    },
  })

  if (!exam || exam.status === "DRAFT" || exam.status === "ARCHIVED") {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "অনলাইন পরীক্ষাটি বর্তমানে উপলব্ধ নয়।",
    })
  }

  const now = new Date()

  if (exam.status === "ENDED" || (exam.endTime && exam.endTime <= now)) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "এই পরীক্ষার সময়সীমা ইতিমধ্যেই সমাপ্ত হয়েছে।",
    })
  }

  if (exam.startTime && exam.startTime > now) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "এই পরীক্ষাটি এখনও শুরু হয়নি।",
    })
  }

  if (exam.passcode && exam.passcode !== (input.passcode ?? "")) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "প্রবেশ কোডটি সঠিক নয়।",
    })
  }

  const normalizedIdentifier = input.studentIdentifier.trim().toLowerCase()

  // Roster check
  if (exam.restrictToRoster && exam.allowedIdentifiers.length > 0) {
    const isAllowed = exam.allowedIdentifiers.some(
      (id) => id.trim().toLowerCase() === normalizedIdentifier,
    )
    if (!isAllowed) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "আপনার রোল বা পরিচিতি নম্বরটি অনুমোদিত তালিকায় নেই।",
      })
    }
  }

  // Required extra student fields validation
  const reqFields = (exam.requiredStudentFields as Record<string, boolean> | null) ?? {}
  if (reqFields.batchName && !input.batchName?.trim()) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "ব্যাচের নাম প্রদান করা বাধ্যতামূলক।" })
  }
  if (reqFields.institution && !input.institution?.trim()) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "প্রতিষ্ঠানের নাম প্রদান করা বাধ্যতামূলক।" })
  }
  if (reqFields.guardianPhone && !input.guardianPhone?.trim()) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "অভিভাবকের মোবাইল নম্বর প্রদান করা বাধ্যতামূলক।" })
  }

  const deviceIdHash = input.deviceId ? hashToken(input.deviceId) : null

  // Device lock check: block another student identifier from using the same device if already submitted
  if (exam.enableDeviceLock && deviceIdHash) {
    const existingFromDevice = await tenantDb.examAttempt.findFirst({
      where: {
        examId: exam.id,
        deviceIdHash,
        studentIdentifier: { not: normalizedIdentifier },
        status: { in: ["SUBMITTED", "AUTO_SUBMITTED", "DISQUALIFIED"] },
      },
      select: { id: true },
    })
    if (existingFromDevice) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "এই ডিভাইস থেকে ইতিমধ্যেই একটি পরীক্ষা জমা দেওয়া হয়েছে।",
      })
    }
  }

  // Check if there is an active IN_PROGRESS attempt to resume (single-session lock rotates token)
  const inProgressAttempt = await tenantDb.examAttempt.findFirst({
    where: {
      examId: exam.id,
      studentIdentifier: normalizedIdentifier,
      status: "IN_PROGRESS",
    },
    include: {
      answers: {
        select: { examQuestionId: true, selectedOption: true, isFlagged: true },
      },
    },
  })

  const rawToken = crypto.randomBytes(32).toString("hex")
  const tokenHash = hashToken(rawToken)

  let attempt = inProgressAttempt

  if (attempt) {
    // If expired while disconnected, finalize and check maxAttempts below
    if (attempt.expiresAt <= now) {
      await finalizeAttemptInDb(tenantDb, attempt.id, "AUTO_SUBMITTED")
      attempt = null
    } else {
      // Rotate token (invalidates any previous tab/device) and log MULTIPLE_SESSION
      attempt = await tenantDb.examAttempt.update({
        where: { id: attempt.id },
        data: {
          attemptTokenHash: tokenHash,
          lastHeartbeatAt: now,
          violations: {
            create: {
              type: "MULTIPLE_SESSION",
              metadata: { reason: "Session resumed or opened in another tab/device" },
            },
          },
        },
        include: {
          answers: {
            select: { examQuestionId: true, selectedOption: true, isFlagged: true },
          },
        },
      })
    }
  }

  if (!attempt) {
    const completedCount = await tenantDb.examAttempt.count({
      where: {
        examId: exam.id,
        studentIdentifier: normalizedIdentifier,
        status: { in: ["SUBMITTED", "AUTO_SUBMITTED", "DISQUALIFIED"] },
      },
    })

    if (completedCount >= exam.maxAttempts) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: `আপনি ইতিমধ্যেই সর্বোচ্চ ${exam.maxAttempts} বার এই পরীক্ষায় অংশগ্রহণ করেছেন।`,
      })
    }

    const questionIds = exam.questions.map((q) => q.id)
    const questionOrder = exam.shuffleQuestions
      ? shuffleArray(questionIds)
      : questionIds

    const optionOrderMap: Record<string, number[]> = {}
    for (const q of exam.questions) {
      const indices = q.options.map((_, idx) => idx)
      optionOrderMap[q.id] = exam.shuffleOptions ? shuffleArray(indices) : indices
    }

    const durationDeadline = new Date(
      now.getTime() + exam.durationMinutes * 60 * 1000,
    )
    const expiresAt =
      exam.endTime && exam.endTime < durationDeadline
        ? exam.endTime
        : durationDeadline

    attempt = await tenantDb.examAttempt.create({
      data: {
        examId: exam.id,
        studentName: input.studentName.trim(),
        studentIdentifier: normalizedIdentifier,
        batchName: input.batchName?.trim() || null,
        institution: input.institution?.trim() || null,
        guardianPhone: input.guardianPhone?.trim() || null,
        attemptTokenHash: tokenHash,
        deviceIdHash,
        status: "IN_PROGRESS",
        startedAt: now,
        expiresAt,
        lastHeartbeatAt: now,
        questionOrder,
        optionOrderMap,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      },
      include: {
        answers: {
          select: { examQuestionId: true, selectedOption: true, isFlagged: true },
        },
      },
    })
  }

  const questionOrder = (attempt.questionOrder as string[]) ?? []
  const optionOrderMap = (attempt.optionOrderMap as Record<string, number[]>) ?? {}
  const questionById = new Map(exam.questions.map((q) => [q.id, q]))
  const mcqMetaMap = await fetchMcqMetaMap(exam.questions)

  // Sanitize questions: NEVER send correctAnswer or explanation during an active attempt
  const sanitizedQuestions = questionOrder
    .map((qId) => questionById.get(qId))
    .filter((q): q is NonNullable<typeof q> => Boolean(q))
    .map((q, index) => {
      const order = optionOrderMap[q.id] ?? q.options.map((_, i) => i)
      const orderedOptions = order
        .map((idx) => q.options[idx])
        .filter((opt): opt is string => opt !== undefined)
      const meta = q.sourceMcqId ? mcqMetaMap.get(q.sourceMcqId) : undefined

      return {
        id: q.id,
        number: index + 1,
        question: q.question,
        options: orderedOptions,
        statements: q.statements,
        isMath: q.isMath,
        mcqType:
          meta?.type ?? (q.statements.length > 0 ? "MULTIPLE" : "SINGLE"),
        questionUrl: q.questionUrl ?? meta?.questionUrl ?? null,
        attachments: meta?.attachments ?? [],
        marks: q.marks,
      }
    })

  return {
    tenant,
    attemptId: attempt.id,
    attemptToken: rawToken,
    expiresAt: attempt.expiresAt,
    serverNow: now,
    tabSwitchCount: attempt.tabSwitchCount,
    violationCount: attempt.violationCount,
    exam: {
      id: exam.id,
      examCode: exam.examCode,
      title: exam.title,
      className: exam.className,
      durationMinutes: exam.durationMinutes,
      totalMarks: exam.totalMarks,
      passMarks: exam.passMarks,
      negativeMarking: exam.negativeMarking,
      negativeMarkPerWrong: exam.negativeMarkPerWrong,
      questionDisplayMode: exam.questionDisplayMode as "ONE_BY_ONE" | "ALL_AT_ONCE",
      noBacktracking: exam.noBacktracking,
      enableWatermark: exam.enableWatermark,
      studentName: attempt.studentName,
      studentIdentifier: attempt.studentIdentifier,
      requireFullscreen: exam.requireFullscreen,
      maxTabSwitches: exam.maxTabSwitches,
      autoSubmitOnViolation: exam.autoSubmitOnViolation,
      disableCopyPaste: exam.disableCopyPaste,
    },
    questions: sanitizedQuestions,
    savedAnswers: attempt.answers,
  }
}

export async function saveExamAnswer(input: z.infer<typeof saveExamAnswerSchema>) {
  const { tenantDb } = await resolveTenantBySlug(input.tenantSlug)
  const attempt = await verifyAttemptSession(
    tenantDb,
    input.attemptId,
    input.attemptToken,
  )

  if (attempt.status !== "IN_PROGRESS") {
    return { saved: false, status: attempt.status }
  }

  // 10s network grace window beyond server expiresAt
  const graceDeadline = new Date(attempt.expiresAt.getTime() + 10_000)
  if (new Date() > graceDeadline) {
    await finalizeAttemptInDb(tenantDb, attempt.id, "AUTO_SUBMITTED")
    return { saved: false, status: "AUTO_SUBMITTED" as const }
  }

  await tenantDb.examAnswer.upsert({
    where: {
      attemptId_examQuestionId: {
        attemptId: attempt.id,
        examQuestionId: input.examQuestionId,
      },
    },
    create: {
      attemptId: attempt.id,
      examQuestionId: input.examQuestionId,
      selectedOption: input.selectedOption,
      isFlagged: input.isFlagged ?? false,
      answeredAt: new Date(),
    },
    update: {
      selectedOption: input.selectedOption,
      ...(input.isFlagged !== undefined ? { isFlagged: input.isFlagged } : {}),
      answeredAt: new Date(),
    },
  })

  return { saved: true, status: "IN_PROGRESS" as const }
}

export async function logExamViolation(
  input: z.infer<typeof logExamViolationSchema>,
) {
  const { tenantDb } = await resolveTenantBySlug(input.tenantSlug)
  const attempt = await verifyAttemptSession(
    tenantDb,
    input.attemptId,
    input.attemptToken,
  )

  if (attempt.status !== "IN_PROGRESS") {
    return {
      violationCount: attempt.violationCount,
      tabSwitchCount: attempt.tabSwitchCount,
      autoSubmitted: false,
      status: attempt.status,
    }
  }

  const isTabOrBlur =
    input.type === "TAB_SWITCH" ||
    input.type === "WINDOW_BLUR" ||
    input.type === "FULLSCREEN_EXIT"

  const updated = await tenantDb.examAttempt.update({
    where: { id: attempt.id },
    data: {
      violationCount: { increment: 1 },
      ...(isTabOrBlur ? { tabSwitchCount: { increment: 1 } } : {}),
      violations: {
        create: {
          type: input.type,
          metadata: (input.metadata ?? {}) as any,
        },
      },
    },
  })

  const threshold = attempt.exam.maxTabSwitches
  const shouldAutoSubmit =
    threshold > 0 &&
    attempt.exam.autoSubmitOnViolation &&
    updated.tabSwitchCount >= threshold

  if (shouldAutoSubmit) {
    await finalizeAttemptInDb(tenantDb, attempt.id, "AUTO_SUBMITTED")
    return {
      violationCount: updated.violationCount,
      tabSwitchCount: updated.tabSwitchCount,
      autoSubmitted: true,
      status: "AUTO_SUBMITTED" as const,
    }
  }

  return {
    violationCount: updated.violationCount,
    tabSwitchCount: updated.tabSwitchCount,
    autoSubmitted: false,
    status: "IN_PROGRESS" as const,
  }
}

export async function examHeartbeat(input: z.infer<typeof heartbeatSchema>) {
  const { tenantDb } = await resolveTenantBySlug(input.tenantSlug)
  const attempt = await verifyAttemptSession(
    tenantDb,
    input.attemptId,
    input.attemptToken,
  )

  const now = new Date()
  if (attempt.status === "IN_PROGRESS" && now >= attempt.expiresAt) {
    await finalizeAttemptInDb(tenantDb, attempt.id, "AUTO_SUBMITTED")
    return {
      status: "AUTO_SUBMITTED" as const,
      remainingSeconds: 0,
      serverNow: now,
    }
  }

  if (attempt.status === "IN_PROGRESS") {
    await tenantDb.examAttempt.update({
      where: { id: attempt.id },
      data: { lastHeartbeatAt: now },
    })
  }

  const remainingSeconds = Math.max(
    0,
    Math.floor((attempt.expiresAt.getTime() - now.getTime()) / 1000),
  )

  return {
    status: attempt.status,
    remainingSeconds,
    serverNow: now,
  }
}

export async function submitExamAttempt(
  input: z.infer<typeof submitExamAttemptSchema>,
) {
  const { tenantDb } = await resolveTenantBySlug(input.tenantSlug)
  const attempt = await verifyAttemptSession(
    tenantDb,
    input.attemptId,
    input.attemptToken,
  )

  if (attempt.status === "IN_PROGRESS") {
    await finalizeAttemptInDb(tenantDb, attempt.id, "SUBMITTED")
  }

  const finalized = await tenantDb.examAttempt.findUnique({
    where: { id: attempt.id },
    include: {
      exam: {
        include: {
          questions: {
            orderBy: { orderIndex: "asc" },
          },
        },
      },
      answers: true,
    },
  })

  if (!finalized) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Attempt not found." })
  }

  const showResult = finalized.exam.showResultImmediately
  const showAnswers = finalized.exam.showCorrectAnswers
  const showLeaderboard = finalized.exam.showLeaderboard

  const answerMap = new Map(
    finalized.answers.map((a) => [a.examQuestionId, a.selectedOption]),
  )

  let rank: number | null = null
  let totalParticipants = 0
  let leaderboard: Array<{
    rank: number
    studentName: string
    score: number
    isCurrentStudent: boolean
  }> | null = null

  if (showResult && showLeaderboard) {
    const rankedAttempts = await tenantDb.examAttempt.findMany({
      where: {
        examId: finalized.exam.id,
        status: { in: ["SUBMITTED", "AUTO_SUBMITTED"] },
      },
      orderBy: [{ score: "desc" }, { submittedAt: "asc" }],
      select: {
        id: true,
        studentName: true,
        score: true,
      },
    })
    totalParticipants = rankedAttempts.length
    const idx = rankedAttempts.findIndex((a) => a.id === finalized.id)
    rank = idx >= 0 ? idx + 1 : null
    leaderboard = rankedAttempts.slice(0, 10).map((a, i) => ({
      rank: i + 1,
      studentName: a.studentName,
      score: a.score,
      isCurrentStudent: a.id === finalized.id,
    }))
  }

  let answerKey = null
  if (showResult && showAnswers) {
    const mcqMetaMap = await fetchMcqMetaMap(finalized.exam.questions)
    const questionById = new Map(finalized.exam.questions.map((q) => [q.id, q]))
    const qOrder = (finalized.questionOrder as string[]) ?? []
    const orderedQuestions =
      qOrder.length > 0
        ? qOrder
            .map((id) => questionById.get(id))
            .filter((q): q is NonNullable<typeof q> => Boolean(q))
        : finalized.exam.questions
    const optionOrderMap =
      (finalized.optionOrderMap as Record<string, number[]>) ?? {}

    answerKey = orderedQuestions.map((q, idx) => {
      const order = optionOrderMap[q.id] ?? q.options.map((_, i) => i)
      const orderedOptions = order
        .map((oIdx) => q.options[oIdx])
        .filter((opt): opt is string => opt !== undefined)
      const meta = q.sourceMcqId ? mcqMetaMap.get(q.sourceMcqId) : undefined

      return {
        id: q.id,
        number: idx + 1,
        question: q.question,
        options: orderedOptions,
        statements: q.statements,
        isMath: q.isMath,
        mcqType:
          meta?.type ?? (q.statements.length > 0 ? "MULTIPLE" : "SINGLE"),
        questionUrl: q.questionUrl ?? meta?.questionUrl ?? null,
        attachments: meta?.attachments ?? [],
        marks: q.marks,
        correctAnswer: resolveCorrectOptionText(q.correctAnswer, q.options),
        selectedOption: answerMap.get(q.id) ?? null,
        explanation: q.explanation,
      }
    })
  }

  return {
    status: finalized.status,
    submittedAt: finalized.submittedAt,
    showResultImmediately: showResult,
    showCorrectAnswers: showAnswers,
    showLeaderboard,
    result: showResult
      ? {
          score: finalized.score,
          totalMarks: finalized.exam.totalMarks,
          passMarks: finalized.exam.passMarks,
          passed:
            finalized.status !== "DISQUALIFIED" &&
            finalized.score >= finalized.exam.passMarks,
          correctCount: finalized.correctCount,
          wrongCount: finalized.wrongCount,
          unansweredCount: finalized.unansweredCount,
          tabSwitchCount: finalized.tabSwitchCount,
          violationCount: finalized.violationCount,
          rank,
          totalParticipants,
        }
      : null,
    leaderboard,
    answerKey,
  }
}
