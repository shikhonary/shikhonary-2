import type { TenantPrismaClient } from "@workspace/db/tenant"
import type { PrismaClient } from "@workspace/db/main"
import { evaluateSubscriptionValidity } from "../question-paper/services/helpers/credit-charge"

export async function getTenantDashboardStats(
  tenantDb: TenantPrismaClient,
  db: PrismaClient,
  tenantId: string,
) {
  const now = new Date()
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1)

  const [
    totalPapers,
    publishedPapers,
    draftPapers,
    totalQuestionsCount,
    recentPapers,
    classGroupedPapers,
    recentHistory,
    tenantWithSubscription,
    totalOnlineExams,
    liveOnlineExams,
    recentOnlineExams,
    totalOmrSessions,
    recentOmrSessions,
    teamMemberCount,
    lastSixMonthPapers,
    totalExamAttempts,
    totalOmrScans,
  ] = await Promise.all([
    // 1. Total Question Papers
    tenantDb.questionPaper.count({
      where: { deletedAt: null },
    }),

    // 2. Published Papers
    tenantDb.questionPaper.count({
      where: { deletedAt: null, status: "Published" },
    }),

    // 3. Draft Papers
    tenantDb.questionPaper.count({
      where: { deletedAt: null, status: "Draft" },
    }),

    // 4. Total Questions across active papers
    tenantDb.questionPaperQuestion.count({
      where: {
        questionPaper: { deletedAt: null },
      },
    }),

    // 5. Recent 6 Question Papers
    tenantDb.questionPaper.findMany({
      where: { deletedAt: null },
      orderBy: { updatedAt: "desc" },
      take: 6,
      include: {
        subjects: {
          select: {
            id: true,
            subjectName: true,
            subjectTotal: true,
          },
        },
        _count: {
          select: {
            questions: true,
            subjects: true,
          },
        },
      },
    }),

    // 6. Question papers grouped by class
    tenantDb.questionPaper.groupBy({
      by: ["classId", "className"],
      where: { deletedAt: null },
      _count: {
        id: true,
      },
    }),

    // 7. Recent 5 audit history logs
    tenantDb.questionPaperHistory.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      include: {
        questionPaper: {
          select: {
            id: true,
            title: true,
            examName: true,
          },
        },
      },
    }),

    // 8. Main DB: Tenant credit & subscription details
    db.tenant.findUnique({
      where: { id: tenantId },
      select: {
        creditBalance: true,
        totalCreditsUsed: true,
        subscription: {
          select: {
            status: true,
            currentPeriodStart: true,
            currentPeriodEnd: true,
            trialEndsAt: true,
            plan: {
              select: {
                name: true,
                displayName: true,
              },
            },
          },
        },
      },
    }),

    // 9. Total Online Exams
    tenantDb.onlineExam.count({
      where: { deletedAt: null },
    }),

    // 10. Live Online Exams
    tenantDb.onlineExam.count({
      where: { deletedAt: null, status: "LIVE" },
    }),

    // 11. Recent 5 Online Exams
    tenantDb.onlineExam.findMany({
      where: { deletedAt: null },
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: {
        id: true,
        title: true,
        examCode: true,
        className: true,
        status: true,
        durationMinutes: true,
        totalMarks: true,
        startTime: true,
        updatedAt: true,
        _count: {
          select: {
            questions: true,
            attempts: true,
          },
        },
      },
    }),

    // 12. Total OMR Verification Sessions
    tenantDb.omrVerificationSession.count({
      where: { deletedAt: null },
    }),

    // 13. Recent 5 OMR Verification Sessions
    tenantDb.omrVerificationSession.findMany({
      where: { deletedAt: null },
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: {
        id: true,
        title: true,
        totalQuestions: true,
        updatedAt: true,
        _count: {
          select: {
            scans: true,
          },
        },
      },
    }),

    // 14. Active Team Members Count (Main DB)
    db.tenantMember.count({
      where: {
        tenantId,
        isActive: true,
      },
    }),

    // 15. Question papers created in last 6 months (for monthly trend)
    tenantDb.questionPaper.findMany({
      where: {
        deletedAt: null,
        createdAt: { gte: sixMonthsAgo },
      },
      select: { createdAt: true },
    }),

    // 16. Total online exam student attempts
    tenantDb.examAttempt.count(),

    // 17. Total OMR scanned sheets
    tenantDb.omrScanRecord.count(),
  ])

  // Build 6-month paper creation trend buckets
  const monthBuckets: Array<{ key: string; monthLabel: string; count: number }> = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
    const monthLabel = d.toLocaleDateString("bn-BD", { month: "short" })
    monthBuckets.push({ key, monthLabel, count: 0 })
  }
  const bucketMap = new Map(monthBuckets.map((b) => [b.key, b]))
  for (const row of lastSixMonthPapers as Array<{ createdAt: Date }>) {
    const d = new Date(row.createdAt)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
    const bucket = bucketMap.get(key)
    if (bucket) bucket.count += 1
  }

  // Process class distribution list
  const classDistribution = (classGroupedPapers as Array<{ classId: string; className: string | null; _count: { id: number } }>).map((c) => ({
    classId: c.classId,
    className: c.className || "অনির্দিষ্ট",
    count: c._count.id,
  }))

  return {
    metrics: {
      totalPapers,
      publishedPapers,
      draftPapers,
      totalQuestions: totalQuestionsCount,
      creditBalance: tenantWithSubscription?.creditBalance ?? 0,
      lifetimeCreditsSpent: tenantWithSubscription?.totalCreditsUsed ?? 0,
      totalOnlineExams,
      liveOnlineExams,
      totalOmrSessions,
      teamMemberCount,
      totalExamAttempts,
      totalOmrScans,
    },
    monthlyPaperTrend: monthBuckets.map(({ key, monthLabel, count }) => ({
      key,
      monthLabel,
      count,
    })),
    recentPapers: recentPapers.map((p: any) => ({
      id: p.id,
      title: p.title,
      examName: p.examName,
      className: p.className,
      status: p.status,
      total: p.total,
      timeInMinutes: p.timeInMinutes,
      questionCount: p._count.questions,
      subjectCount: p._count.subjects,
      subjects: p.subjects,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    })),
    onlineExams: recentOnlineExams.map((e: any) => ({
      id: e.id,
      title: e.title,
      examCode: e.examCode,
      className: e.className || null,
      status: e.status as string,
      durationMinutes: e.durationMinutes,
      totalMarks: e.totalMarks,
      questionCount: e._count.questions,
      attemptCount: e._count.attempts,
      startTime: e.startTime,
      updatedAt: e.updatedAt,
    })),
    omrSessions: recentOmrSessions.map((s: any) => ({
      id: s.id,
      title: s.title,
      totalQuestions: s.totalQuestions,
      scanCount: s._count.scans,
      updatedAt: s.updatedAt,
    })),
    classDistribution,
    recentHistory: recentHistory.map((h: any) => ({
      id: h.id,
      action: h.action,
      actorType: h.actorType,
      createdAt: h.createdAt,
      paperTitle: h.questionPaper?.title || h.questionPaper?.examName || "প্রশ্নপত্র",
      paperId: h.questionPaper?.id || null,
    })),
    subscription: tenantWithSubscription?.subscription
      ? {
          status: tenantWithSubscription.subscription.status,
          planName: tenantWithSubscription.subscription.plan.displayName || tenantWithSubscription.subscription.plan.name,
          currentPeriodEnd: tenantWithSubscription.subscription.currentPeriodEnd,
          isCreditsEffective: evaluateSubscriptionValidity(tenantWithSubscription.subscription).isValid,
        }
      : null,
  }
}
