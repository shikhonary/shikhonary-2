import type { PrismaClient } from "@workspace/db/main"
import { conflict, notFound } from "../../utils/errors"
import { NotificationDispatcher } from "../../services/notification-dispatcher"
import { evaluateSubscriptionValidity, roundCredits } from "../question-paper/services/helpers/credit-charge"
import { processReferralRewardOnFirstSubscription } from "../referral/referral.service"
import type {
  CancelSubscriptionInput,
  ChangeSubscriptionPlanInput,
  CreateSubscriptionInput,
  DeleteSubscriptionInput,
  GetSubscriptionByTenantInput,
  GetSubscriptionInput,
  ListSubscriptionsInput,
  RequestPlanChangeInput,
  UpdateSubscriptionInput,
} from "./subscription.schema"

export async function listSubscriptions(
  db: PrismaClient,
  input: ListSubscriptionsInput,
) {
  const where: any = {}
  if (input.tenantId) where.tenantId = input.tenantId
  if (input.planId) where.planId = input.planId
  if (input.status) where.status = input.status

  const subscriptions = await db.subscription.findMany({
    where,
    take: input.limit,
    skip: input.cursor ? 1 : 0,
    cursor: input.cursor ? { id: input.cursor } : undefined,
    orderBy: { createdAt: "desc" },
    include: {
      plan: true,
      tenant: {
        select: { id: true, name: true, slug: true },
      },
    },
  })

  const nextCursor =
    subscriptions.length === input.limit
      ? subscriptions[subscriptions.length - 1]?.id
      : undefined

  return { subscriptions, nextCursor }
}

export async function getSubscriptionById(
  db: PrismaClient,
  input: GetSubscriptionInput,
) {
  const subscription = await db.subscription.findUnique({
    where: { id: input.id },
    include: {
      plan: true,
      tenant: true,
      history: {
        orderBy: { createdAt: "desc" },
        take: 10,
      },
    },
  })
  if (!subscription) throw notFound("Subscription")
  return subscription
}

export async function getSubscriptionByTenantId(
  db: PrismaClient,
  input: GetSubscriptionByTenantInput,
) {
  const subscription = await db.subscription.findUnique({
    where: { tenantId: input.tenantId },
    include: {
      plan: true,
      history: {
        orderBy: { createdAt: "desc" },
        take: 5,
      },
    },
  })
  if (!subscription) throw notFound("Subscription for this tenant")
  return subscription
}

export async function createSubscription(
  db: PrismaClient,
  input: CreateSubscriptionInput,
) {
  const existing = await db.subscription.findUnique({
    where: { tenantId: input.tenantId },
  })
  if (existing) {
    throw conflict("Tenant already has an active subscription.")
  }

  const plan = await db.subscriptionPlan.findUnique({
    where: { id: input.planId },
  })
  if (!plan) throw notFound("Subscription Plan")

  return db.$transaction(async (tx) => {
    const sub = await tx.subscription.create({
      data: input,
      include: { plan: true },
    })

    await tx.subscriptionHistory.create({
      data: {
        subscriptionId: sub.id,
        event: "CREATED",
        toPlanId: plan.id,
        toStatus: sub.status,
        reason: "Initial subscription creation",
      },
    })

    // Disburse referral reward on first subscription if tenant was referred
    await processReferralRewardOnFirstSubscription(tx, input.tenantId, sub.id)

    return sub
  })
}

export async function updateSubscription(
  db: PrismaClient,
  input: UpdateSubscriptionInput,
) {
  const { id, ...data } = input
  const existing = await db.subscription.findUnique({
    where: { id },
  })
  if (!existing) throw notFound("Subscription")

  return db.subscription.update({
    where: { id },
    data,
    include: { plan: true },
  })
}

export async function changeSubscriptionPlan(
  db: PrismaClient,
  input: ChangeSubscriptionPlanInput,
) {
  const existing = await db.subscription.findUnique({
    where: { id: input.id },
    include: { plan: true },
  })
  if (!existing) throw notFound("Subscription")

  const newPlan = await db.subscriptionPlan.findUnique({
    where: { id: input.planId },
  })
  if (!newPlan) throw notFound("Subscription Plan")

  return db.$transaction(async (tx) => {
    const updated = await tx.subscription.update({
      where: { id: input.id },
      data: {
        planId: newPlan.id,
        billingCycle: input.billingCycle,
        pricePerMonth: newPlan.monthlyPriceBDT,
        pricePerYear: newPlan.yearlyPriceBDT,
      },
      include: { plan: true },
    })

    await tx.subscriptionHistory.create({
      data: {
        subscriptionId: updated.id,
        event: "PLAN_CHANGED",
        fromPlanId: existing.planId,
        toPlanId: newPlan.id,
        reason: input.reason || "Plan updated by admin",
      },
    })

    return updated
  })
}

export async function cancelSubscription(
  db: PrismaClient,
  input: CancelSubscriptionInput,
) {
  const existing = await db.subscription.findUnique({
    where: { id: input.id },
  })
  if (!existing) throw notFound("Subscription")

  return db.$transaction(async (tx) => {
    const updated = await tx.subscription.update({
      where: { id: input.id },
      data: {
        status: input.cancelAtPeriodEnd ? existing.status : "CANCELED",
        cancelAtPeriodEnd: input.cancelAtPeriodEnd,
        canceledAt: new Date(),
        cancelReason: input.cancelReason || null,
      },
    })

    await tx.subscriptionHistory.create({
      data: {
        subscriptionId: updated.id,
        event: "CANCELED",
        fromStatus: existing.status,
        toStatus: updated.status,
        reason: input.cancelReason || "Subscription canceled",
      },
    })

    return updated
  })
}

export async function deleteSubscription(
  db: PrismaClient,
  input: DeleteSubscriptionInput,
) {
  const existing = await db.subscription.findUnique({
    where: { id: input.id },
  })
  if (!existing) throw notFound("Subscription")

  await db.subscription.delete({ where: { id: input.id } })
  return { success: true }
}

export async function getSubscriptionStats(db: PrismaClient) {
  const [total, active, trialing, pastDue, canceled] = await Promise.all([
    db.subscription.count(),
    db.subscription.count({ where: { status: "ACTIVE" } }),
    db.subscription.count({ where: { status: "TRIALING" } }),
    db.subscription.count({ where: { status: "PAST_DUE" } }),
    db.subscription.count({ where: { status: "CANCELED" } }),
  ])

  return { total, active, trialing, pastDue, canceled }
}

export async function getTenantSubscriptionDetails(
  db: PrismaClient,
  tenantId: string,
  tenantDb?: any
) {
  const subscription = await db.subscription.findUnique({
    where: { tenantId },
    include: {
      plan: true,
      history: {
        orderBy: { createdAt: "desc" },
        take: 5,
      },
    },
  })

  // Calculate remaining days
  const now = new Date()
  const currentPeriodEnd = subscription?.currentPeriodEnd
    ? new Date(subscription.currentPeriodEnd)
    : now
  const remainingDays = Math.max(
    0,
    Math.ceil((currentPeriodEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  )

  const isYearly = subscription?.billingCycle === "YEARLY"
  const qbFeatures = (subscription?.plan?.features as any)?.questionPaperBuilder || {}

  // Resolve plan limits
  const paperLimit = isYearly
    ? (qbFeatures.paperLimitYearly ?? subscription?.plan.defaultExamLimit ?? 600)
    : (qbFeatures.paperLimitMonthly ?? 50)

  const aiChatbotLimit = isYearly
    ? (qbFeatures.aiChatbotPaperLimitYearly ?? 60)
    : (qbFeatures.aiChatbotPaperLimitMonthly ?? 5)

  const omrLimit = isYearly
    ? (qbFeatures.omrSheetsYearly ?? 1200)
    : (qbFeatures.omrSheetsMonthly ?? 100)

  const onlineExamLimit = isYearly
    ? (qbFeatures.onlineExamsYearly ?? 60)
    : (qbFeatures.onlineExamsMonthly ?? 5)

  const creditRefreshQuota = isYearly
    ? (qbFeatures.creditsYearly ?? 6000)
    : (qbFeatures.creditsMonthly ?? 500)

  // Query actual QuestionPaper, OMR, & OnlineExam usage if tenantDb is available
  let papersUsed = 0
  let omrSheetsUsed = 0
  let aiChatbotPapersUsed = 0
  let onlineExamsUsed = 0
  const periodStart = subscription?.currentPeriodStart ?? now

  if (tenantDb?.questionPaper) {
    try {
      papersUsed = await tenantDb.questionPaper.count({
        where: {
          createdAt: { gte: periodStart },
          deletedAt: null,
        },
      })
    } catch {
      papersUsed = 0
    }
  }

  if (tenantDb?.omrScanRecord) {
    try {
      omrSheetsUsed = await tenantDb.omrScanRecord.count({
        where: {
          createdAt: { gte: periodStart },
        },
      })
    } catch {
      omrSheetsUsed = 0
    }
  }

  if (tenantDb?.onlineExam) {
    try {
      onlineExamsUsed = await tenantDb.onlineExam.count({
        where: {
          createdAt: { gte: periodStart },
        },
      })
    } catch {
      onlineExamsUsed = 0
    }
  }

  // Query tenant credit balance, total usage, real team count, and credit usage breakdown from main db
  const [tenantRecord, lastCreditTransaction, pendingReferral, teachersCount, periodUsageTxs] =
    await Promise.all([
      db.tenant.findUnique({
        where: { id: tenantId },
        select: { creditBalance: true, totalCreditsUsed: true },
      }),
      db.creditTransaction.findFirst({
        where: { tenantId },
        orderBy: { createdAt: "desc" },
        select: { balance: true },
      }),
      db.referral.findFirst({
        where: {
          referredTenantId: tenantId,
          status: "PENDING",
        },
        include: {
          referrerTenant: {
            select: { name: true, nameBn: true },
          },
        },
      }),
      db.tenantMember.count({
        where: { tenantId },
      }),
      db.creditTransaction.findMany({
        where: {
          tenantId,
          type: "USAGE",
          createdAt: { gte: periodStart },
        },
        select: {
          amount: true,
          description: true,
          metadata: true,
        },
      }),
    ])

  let questionPapersCredits = 0
  let aiAssistantCredits = 0
  let omrCredits = 0
  let onlineExamCredits = 0
  let otherCredits = 0

  for (const tx of periodUsageTxs) {
    const spent = Math.abs(tx.amount || 0)
    const meta = (tx.metadata as Record<string, any> | null) || {}
    const hint = `${meta.feature || ""} ${meta.source || ""} ${meta.type || ""} ${tx.description || ""}`.toLowerCase()

    if (hint.includes("omr") || hint.includes("খাতা")) {
      omrCredits += spent
    } else if (hint.includes("online") || hint.includes("অনলাইন")) {
      onlineExamCredits += spent
    } else if (hint.includes("ai") || hint.includes("assistant") || hint.includes("চ্যাট")) {
      aiAssistantCredits += spent
    } else if (hint.includes("paper") || hint.includes("question") || hint.includes("প্রশ্ন") || hint.includes("পেপার")) {
      questionPapersCredits += spent
    } else {
      otherCredits += spent
    }
  }

  const totalPeriodCreditsUsed = roundCredits(
    questionPapersCredits + aiAssistantCredits + omrCredits + onlineExamCredits + otherCredits
  )

  const creditBalance = roundCredits(
    tenantRecord?.creditBalance ?? lastCreditTransaction?.balance ?? subscription?.plan.defaultCreditLimit ?? 500
  )
  const totalCreditsUsed = roundCredits(tenantRecord?.totalCreditsUsed ?? 0)
  const validity = evaluateSubscriptionValidity(subscription, now.getTime())

  const teacherLimit = subscription?.customTeacherLimit ?? subscription?.plan?.defaultTeacherLimit ?? 10
  const studentLimit = subscription?.customStudentLimit ?? subscription?.plan?.defaultStudentLimit ?? 1000
  const storageLimitMB = subscription?.customStorageLimit ?? subscription?.plan?.defaultStorageLimit ?? 500

  const buildQuota = (used: number, limit: number, unit: string) => ({
    used,
    limit,
    remaining: Math.max(0, limit - used),
    percentage: limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0,
    unit,
  })

  return {
    subscription,
    remainingDays,
    hasValidSubscription: validity.isValid,
    creditPolicy: {
      unlimitedValidity: true,
      requiresActiveSubscription: true,
      isEffective: validity.isValid,
      lockReason: validity.reason,
    },
    capacity: {
      teachers: buildQuota(teachersCount, teacherLimit, "জন"),
      students: buildQuota(0, studentLimit, "জন"),
      storageMB: buildQuota(0, storageLimitMB, "MB"),
    },
    creditBreakdown: {
      questionPapers: roundCredits(questionPapersCredits),
      aiAssistant: roundCredits(aiAssistantCredits),
      omr: roundCredits(omrCredits),
      onlineExam: roundCredits(onlineExamCredits),
      other: roundCredits(otherCredits),
      totalPeriodUsed: totalPeriodCreditsUsed,
    },
    quotas: {
      papers: buildQuota(papersUsed, paperLimit, "টি"),
      aiChatbotPapers: buildQuota(aiChatbotPapersUsed, aiChatbotLimit, "টি"),
      omrSheets: buildQuota(omrSheetsUsed, omrLimit, "টি খাতা"),
      onlineExams: buildQuota(onlineExamsUsed, onlineExamLimit, "টি পরীক্ষা"),
      credits: {
        balance: creditBalance,
        usedTotal: totalCreditsUsed,
        usedThisPeriod: totalPeriodCreditsUsed,
        monthlyRefresh: creditRefreshQuota,
        neverExpires: true,
        isEffective: validity.isValid,
      },
    },
    usage: {
      teachers: teachersCount,
      students: 0,
      exams: papersUsed,
      omrScans: omrSheetsUsed,
      onlineExams: onlineExamsUsed,
      storageMB: 0,
      credits: creditBalance,
    },
    pendingReferralBonus: pendingReferral
      ? {
          bonusCredits: 100,
          referrerName:
            pendingReferral.referrerTenant?.nameBn ||
            pendingReferral.referrerTenant?.name ||
            "পার্টনার প্রতিষ্ঠান",
        }
      : null,
  }
}

export async function getTenantInvoices(db: PrismaClient, tenantId: string) {
  return db.invoice.findMany({
    where: { tenantId },
    orderBy: { createdAt: "desc" },
  })
}

export async function tenantChangeSubscriptionPlan(
  db: PrismaClient,
  tenantId: string,
  userId: string,
  input: RequestPlanChangeInput
) {
  const [subscription, newPlan, tenant] = await Promise.all([
    db.subscription.findUnique({
      where: { tenantId },
      include: { plan: true },
    }),
    db.subscriptionPlan.findUnique({
      where: { id: input.planId },
    }),
    db.tenant.findUnique({
      where: { id: tenantId },
      select: { id: true, name: true },
    }),
  ])

  if (!tenant) throw notFound("Tenant")
  if (!newPlan) throw notFound("Subscription Plan")

  const isYearly = input.billingCycle === "YEARLY"
  const planPriceBDT = isYearly
    ? (newPlan.yearlyPriceBDT ?? newPlan.monthlyPriceBDT * 12)
    : newPlan.monthlyPriceBDT

  const now = new Date()
  const periodEnd = isYearly
    ? new Date(now.getFullYear() + 1, now.getMonth(), now.getDate())
    : new Date(now.getFullYear(), now.getMonth() + 1, now.getDate())

  const qbFeatures = (newPlan.features as any)?.questionPaperBuilder || {}
  const creditsToAllocate = isYearly
    ? (qbFeatures.creditsYearly ?? newPlan.defaultCreditLimit * 12)
    : (qbFeatures.creditsMonthly ?? newPlan.defaultCreditLimit)

  const invoiceNumber = `INV-SUB-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`

  // Never activate paid plans or mint subscription credits without verified payment / admin approval.
  // Create a PENDING invoice and record the plan change request in subscription history.
  const result = await db.$transaction(async (tx) => {
    const invoice = await tx.invoice.create({
      data: {
        tenantId,
        invoiceNumber,
        amount: planPriceBDT,
        currency: "BDT",
        status: "PENDING",
        periodStart: now,
        periodEnd,
        paidAt: null,
        description: `সাবস্ক্রিপশন প্ল্যান পরিবর্তনের অনুরোধ: ${newPlan.displayName} (${isYearly ? "বার্ষিক" : "মাসিক"})`,
        lineItems: [
          {
            type: "SUBSCRIPTION_PLAN_CHANGE",
            fromPlanId: subscription?.planId ?? null,
            toPlanId: newPlan.id,
            toPlanName: newPlan.name,
            toPlanDisplayName: newPlan.displayName,
            billingCycle: input.billingCycle,
            amountBDT: planPriceBDT,
            creditsToAllocate,
            requestedBy: userId,
          },
        ],
      },
    })

    if (subscription) {
      await tx.subscriptionHistory.create({
        data: {
          subscriptionId: subscription.id,
          event: "PLAN_CHANGE_REQUESTED",
          fromPlanId: subscription.planId,
          toPlanId: newPlan.id,
          createdBy: userId,
          reason:
            input.reason ||
            `প্ল্যান পরিবর্তনের অনুরোধ (${newPlan.displayName}, ইনভয়েস: ${invoiceNumber})`,
        },
      })
    }

    return {
      subscription,
      invoice,
    }
  })

  void NotificationDispatcher.sendToSuperAdmins(
    {
      title: "নতুন সাবস্ক্রিপশন প্ল্যান পরিবর্তনের অনুরোধ",
      titleBn: "নতুন সাবস্ক্রিপশন প্ল্যান পরিবর্তনের অনুরোধ",
      message: `"${tenant.name}" প্রতিষ্ঠানটি "${newPlan.displayName}" (${isYearly ? "বার্ষিক" : "মাসিক"}, ৳${planPriceBDT}) প্ল্যানের জন্য অনুরোধ পাঠিয়েছে (ইনভয়েস: ${invoiceNumber})।`,
      messageBn: `"${tenant.name}" প্রতিষ্ঠানটি "${newPlan.displayName}" (${isYearly ? "বার্ষিক" : "মাসিক"}, ৳${planPriceBDT}) প্ল্যানের জন্য অনুরোধ পাঠিয়েছে (ইনভয়েস: ${invoiceNumber})।`,
      category: "FEE_PAYMENT",
      priority: "HIGH",
      actionUrl: "/subscriptions",
      metadata: {
        tenantId,
        invoiceId: result.invoice.id,
        invoiceNumber,
        toPlanId: newPlan.id,
        billingCycle: input.billingCycle,
        amount: planPriceBDT,
      },
    },
    db
  ).catch((err) =>
    console.error("[Subscription] Failed notifying super admins:", err)
  )

  return {
    ...(result.subscription ?? {}),
    pendingApproval: true,
    invoiceId: result.invoice.id,
    invoiceNumber,
    requestedPlan: {
      id: newPlan.id,
      name: newPlan.name,
      displayName: newPlan.displayName,
      billingCycle: input.billingCycle,
      amountBDT: planPriceBDT,
    },
  }
}

