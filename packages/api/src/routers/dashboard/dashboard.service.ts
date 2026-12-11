import type { PrismaClient } from "@workspace/db/main"

export async function getAdminStats(db: PrismaClient) {
  const [totalUsers, totalSubscriptions, activeSubscriptions, totalFiscalYears] =
    await Promise.all([
      db.user.count(),
      db.subscription.count(),
      db.subscription.count({ where: { status: "ACTIVE" } }),
      db.fiscalYear.count(),
    ])

  return {
    totalUsers,
    totalSubscriptions,
    activeSubscriptions,
    totalFiscalYears,
  }
}

export async function getOperationalSummary(db: PrismaClient) {
  const [totalTenants, activeTenants, pendingApplications, pendingReports, openSupportCount] =
    await Promise.all([
      db.tenant.count(),
      db.tenant.count({ where: { isActive: true, isSuspended: false } }),
      db.onboardingApplication.count({ where: { status: "PENDING" } }),
      db.questionReport.count({ where: { status: "PENDING" } }),
      db.supportConversation.count({ where: { status: "OPEN" } }),
    ])

  return {
    totalTenants,
    activeTenants,
    pendingApplications,
    pendingReports,
    openSupportCount,
  }
}

const BN_MONTHS = [
  "জানু",
  "ফেব্রু",
  "মার্চ",
  "এপ্রিল",
  "মে",
  "জুন",
  "জুলাই",
  "আগস্ট",
  "সেপ্টে",
  "অক্টো",
  "নভে",
  "ডিসে",
]

export async function getAnalyticsOverview(db: PrismaClient, monthsCount = 6) {
  const now = new Date()
  const rangeStart = new Date(now.getFullYear(), now.getMonth() - (monthsCount - 1), 1)

  const [
    totalUsers,
    newUsersInRange,
    totalTenants,
    activeTenants,
    totalSubscriptions,
    activeSubscriptions,
    pastDueOrExpiringCount,
    totalFiscalYears,
    pendingApplications,
    pendingReports,
    resolvedReports,
    openSupportCount,
    totalSubjects,
    totalChapters,
    mcqCount,
    cqCount,
    csCount,
    mathCount,
    shortAnswerCount,
    grammarCount,
    essayCount,
    usersInRange,
    tenantsInRange,
    subscriptionsInRange,
    allSubscriptionsWithPlan,
    recentApplications,
  ] = await Promise.all([
    db.user.count(),
    db.user.count({ where: { createdAt: { gte: rangeStart } } }),
    db.tenant.count(),
    db.tenant.count({ where: { isActive: true, isSuspended: false } }),
    db.subscription.count(),
    db.subscription.count({ where: { status: "ACTIVE" } }),
    db.subscription.count({ where: { status: { in: ["PAST_DUE", "EXPIRED"] } } }),
    db.fiscalYear.count(),
    db.onboardingApplication.count({ where: { status: "PENDING" } }),
    db.questionReport.count({ where: { status: "PENDING" } }),
    db.questionReport.count({ where: { status: "RESOLVED" } }),
    db.supportConversation.count({ where: { status: "OPEN" } }),
    db.academicSubject.count(),
    db.academicChapter.count(),
    db.mcq.count(),
    db.cq.count(),
    (db as any).cS.count() as Promise<number>,
    db.mathQuestion.count(),
    db.shortAnswer.count(),
    db.grammarQuestion.count(),
    db.essay.count(),
    db.user.findMany({
      where: { createdAt: { gte: rangeStart } },
      select: { createdAt: true },
    }),
    db.tenant.findMany({
      where: { createdAt: { gte: rangeStart } },
      select: { createdAt: true },
    }),
    db.subscription.findMany({
      where: { createdAt: { gte: rangeStart } },
      select: { createdAt: true, pricePerYear: true, pricePerMonth: true, billingCycle: true },
    }),
    db.subscription.findMany({
      select: {
        status: true,
        pricePerYear: true,
        pricePerMonth: true,
        billingCycle: true,
        plan: { select: { displayName: true } },
      },
    }),
    db.onboardingApplication.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      include: {
        user: { select: { name: true, email: true } },
      },
    }),
  ])

  const totalQuestions =
    mcqCount + cqCount + csCount + mathCount + shortAnswerCount + grammarCount + essayCount

  const activeRevenue = allSubscriptionsWithPlan
    .filter((s) => s.status === "ACTIVE")
    .reduce((sum, s) => {
      const amount =
        s.billingCycle === "YEARLY" ? (s.pricePerYear ?? 0) : (s.pricePerMonth ?? 0)
      return sum + amount
    }, 0)

  // Build monthly buckets
  const monthBuckets = Array.from({ length: monthsCount }, (_, idx) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (monthsCount - 1 - idx), 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
    return {
      key,
      label: BN_MONTHS[d.getMonth()] ?? key,
      users: 0,
      tenants: 0,
      subscriptions: 0,
      revenue: 0,
    }
  })
  const bucketMap = new Map(monthBuckets.map((b) => [b.key, b]))

  const toMonthKey = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`

  for (const u of usersInRange) {
    const b = bucketMap.get(toMonthKey(u.createdAt))
    if (b) b.users += 1
  }
  for (const t of tenantsInRange) {
    const b = bucketMap.get(toMonthKey(t.createdAt))
    if (b) b.tenants += 1
  }
  for (const s of subscriptionsInRange) {
    const b = bucketMap.get(toMonthKey(s.createdAt))
    if (b) {
      b.subscriptions += 1
      b.revenue += s.billingCycle === "YEARLY" ? (s.pricePerYear ?? 0) : (s.pricePerMonth ?? 0)
    }
  }

  // Plan distribution
  const planCounts = new Map<string, number>()
  for (const s of allSubscriptionsWithPlan) {
    const name = s.plan?.displayName || "অন্যান্য"
    planCounts.set(name, (planCounts.get(name) ?? 0) + 1)
  }
  const planDistribution = Array.from(planCounts.entries()).map(([name, count]) => ({
    name,
    count,
  }))

  const questionDistribution = [
    { key: "mcq", label: "MCQ", count: mcqCount },
    { key: "cq", label: "সৃজনশীল (CQ)", count: cqCount },
    { key: "cs", label: "দক্ষতাভিত্তিক (CS)", count: csCount },
    { key: "math", label: "গণিত প্রশ্ন", count: mathCount },
    { key: "shortAnswer", label: "সংক্ষিপ্ত প্রশ্ন", count: shortAnswerCount },
    { key: "grammar", label: "ব্যাকরণ / Grammar", count: grammarCount },
    { key: "essay", label: "রচনা / Essay", count: essayCount },
  ]

  const totalReports = pendingReports + resolvedReports
  const reportResolutionRate =
    totalReports > 0 ? Math.round((resolvedReports / totalReports) * 100) : 100

  return {
    kpis: {
      totalUsers,
      newUsersInRange,
      totalTenants,
      activeTenants,
      totalSubscriptions,
      activeSubscriptions,
      activeRevenue,
      totalFiscalYears,
      totalQuestions,
      totalSubjects,
      totalChapters,
      reportResolutionRate,
    },
    operational: {
      pendingApplications,
      pendingReports,
      openSupportCount,
      pastDueOrExpiringCount,
    },
    monthlyTrends: monthBuckets,
    questionDistribution,
    planDistribution,
    recentApplications: recentApplications.map((app) => ({
      id: app.id,
      name: app.name,
      phone: app.phone,
      status: app.status,
      createdAt: app.createdAt,
      applicantName: app.user?.name || app.user?.email || "অজানা আবেদনকারী",
    })),
  }
}

export async function getSubscriptionStatusDistribution(db: PrismaClient) {
  const statusGroup = await db.subscription.groupBy({
    by: ["status"],
    _count: { id: true },
  })

  const total = statusGroup.reduce((sum, item) => sum + item._count.id, 0)

  const statusColors: Record<string, string> = {
    ACTIVE: "#10b981",
    TRIALING: "#3b82f6",
    PAST_DUE: "#f59e0b",
    CANCELED: "#94a3b8",
    EXPIRED: "#f43f5e",
  }

  if (total === 0) {
    return []
  }

  return statusGroup.map((item) => ({
    name: item.status,
    value: Math.round((item._count.id / total) * 100),
    count: item._count.id,
    color: statusColors[item.status] || "#6366f1",
  }))
}

export async function getRecentSubscriptions(db: PrismaClient) {
  const subscriptions = await db.subscription.findMany({
    orderBy: { createdAt: "desc" },
    take: 10,
    include: {
      plan: true,
      tenant: { select: { name: true } },
    },
  })

  return subscriptions.map((s) => ({
    id: s.id,
    tenantId: s.tenantId,
    tenantName: s.tenant?.name || s.tenantId,
    planName: s.plan?.displayName || s.planId,
    status: s.status,
    startDate: s.currentPeriodStart,
    endDate: s.currentPeriodEnd,
    price: s.pricePerYear ?? s.pricePerMonth,
    billingCycle: s.billingCycle,
  }))
}
