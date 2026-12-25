import { TRPCError } from "@trpc/server"
import type { PrismaClient } from "@workspace/db/main"
import {
  chargeTenantCredits,
  evaluateSubscriptionValidity,
  roundCredits,
} from "../question-paper/services/helpers/credit-charge"

export type QuotaResourceType = "PAPER" | "OMR_SHEET" | "ONLINE_EXAM" | "AI_PAPER"

/**
 * Central overage credit costs charged ONLY after a tenant exceeds their
 * subscription plan's included resource limit for the current billing period.
 */
export const OVERAGE_CREDIT_RATES: Record<QuotaResourceType, number> = {
  PAPER: 10, // 10 credits per extra question paper
  OMR_SHEET: 0.5, // 0.5 credits per extra OMR sheet (50 credits per 100 sheets)
  ONLINE_EXAM: 20, // 20 credits per extra online exam
  AI_PAPER: 25, // 25 credits per extra AI-generated paper
}

export const RESOURCE_LABELS_BN: Record<QuotaResourceType, string> = {
  PAPER: "প্রশ্নপত্র",
  OMR_SHEET: "OMR খাতা",
  ONLINE_EXAM: "অনলাইন পরীক্ষা",
  AI_PAPER: "AI পেপার",
}

export interface QuotaCheckResult {
  allowed: boolean
  resourceType: QuotaResourceType
  limit: number
  used: number
  remainingFreeQuota: number
  requestedCount: number
  freeUnits: number
  overageUnits: number
  overageRatePerUnit: number
  overageCostCredits: number
  creditBalance: number
  isUsingOverage: boolean
  creditCharged: number
  newCreditBalance: number
}

function resolvePlanLimit(
  subscription: {
    billingCycle?: string | null
    plan?: {
      name?: string | null
      defaultExamLimit?: number | null
      features?: any
    } | null
  },
  resourceType: QuotaResourceType
): number {
  const isYearly = subscription.billingCycle === "YEARLY"
  const qbFeatures = (subscription.plan?.features as any)?.questionPaperBuilder || {}

  switch (resourceType) {
    case "PAPER":
      return isYearly
        ? (qbFeatures.paperLimitYearly ?? subscription.plan?.defaultExamLimit ?? 360)
        : (qbFeatures.paperLimitMonthly ?? 30)
    case "OMR_SHEET":
      return isYearly
        ? (qbFeatures.omrSheetsYearly ?? 1800)
        : (qbFeatures.omrSheetsMonthly ?? 150)
    case "ONLINE_EXAM":
      return isYearly
        ? (qbFeatures.onlineExamsYearly ?? 60)
        : (qbFeatures.onlineExamsMonthly ?? 5)
    case "AI_PAPER":
      return isYearly
        ? (qbFeatures.aiChatbotPaperLimitYearly ?? 24)
        : (qbFeatures.aiChatbotPaperLimitMonthly ?? 2)
  }
}

async function countCurrentPeriodUsage(
  mainDb: PrismaClient,
  tenantDb: any,
  tenantId: string,
  resourceType: QuotaResourceType,
  periodStart: Date
): Promise<number> {
  try {
    switch (resourceType) {
      case "PAPER":
        if (!tenantDb?.questionPaper) return 0
        return await tenantDb.questionPaper.count({
          where: {
            createdAt: { gte: periodStart },
            deletedAt: null,
          },
        })
      case "OMR_SHEET":
        if (!tenantDb?.omrScanRecord) return 0
        return await tenantDb.omrScanRecord.count({
          where: {
            createdAt: { gte: periodStart },
          },
        })
      case "ONLINE_EXAM":
        if (!tenantDb?.onlineExam) return 0
        return await tenantDb.onlineExam.count({
          where: {
            createdAt: { gte: periodStart },
          },
        })
      case "AI_PAPER":
        return await mainDb.creditTransaction.count({
          where: {
            tenantId,
            type: "USAGE",
            createdAt: { gte: periodStart },
            metadata: {
              path: ["feature"],
              equals: "ai_paper",
            },
          },
        })
    }
  } catch {
    return 0
  }
}

/**
 * Inspect a tenant's current quota & overage status for a resource without charging.
 */
export async function getResourceQuotaStatus(params: {
  mainDb: PrismaClient
  tenantDb?: any
  tenantId: string
  resourceType: QuotaResourceType
  requestedCount?: number
}): Promise<QuotaCheckResult> {
  const requestedCount = Math.max(0, params.requestedCount ?? 1)

  const tenant = await params.mainDb.tenant.findUnique({
    where: { id: params.tenantId },
    select: {
      id: true,
      creditBalance: true,
      subscription: {
        select: {
          status: true,
          billingCycle: true,
          currentPeriodStart: true,
          currentPeriodEnd: true,
          trialEndsAt: true,
          plan: {
            select: {
              name: true,
              defaultExamLimit: true,
              features: true,
            },
          },
        },
      },
    },
  })

  if (!tenant) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "প্রতিষ্ঠানটি পাওয়া যায়নি।",
    })
  }

  const validity = evaluateSubscriptionValidity(tenant.subscription)
  const creditBalance = roundCredits(tenant.creditBalance ?? 0)
  const overageRatePerUnit = OVERAGE_CREDIT_RATES[params.resourceType]

  if (!validity.isValid || !tenant.subscription) {
    return {
      allowed: false,
      resourceType: params.resourceType,
      limit: 0,
      used: 0,
      remainingFreeQuota: 0,
      requestedCount,
      freeUnits: 0,
      overageUnits: requestedCount,
      overageRatePerUnit,
      overageCostCredits: roundCredits(requestedCount * overageRatePerUnit),
      creditBalance,
      isUsingOverage: false,
      creditCharged: 0,
      newCreditBalance: creditBalance,
    }
  }

  const limit = resolvePlanLimit(tenant.subscription, params.resourceType)
  const periodStart = tenant.subscription.currentPeriodStart ?? new Date()
  const used = await countCurrentPeriodUsage(
    params.mainDb,
    params.tenantDb,
    params.tenantId,
    params.resourceType,
    periodStart
  )

  const remainingFreeQuota = Math.max(0, limit - used)
  const freeUnits = Math.min(requestedCount, remainingFreeQuota)
  const overageUnits = Math.max(0, requestedCount - freeUnits)
  const overageCostCredits = roundCredits(overageUnits * overageRatePerUnit)
  const allowed = overageUnits === 0 || creditBalance + 1e-6 >= overageCostCredits

  return {
    allowed,
    resourceType: params.resourceType,
    limit,
    used,
    remainingFreeQuota,
    requestedCount,
    freeUnits,
    overageUnits,
    overageRatePerUnit,
    overageCostCredits,
    creditBalance,
    isUsingOverage: overageUnits > 0,
    creditCharged: 0,
    newCreditBalance: creditBalance,
  }
}

/**
 * Limit-First Hybrid quota enforcer:
 * 1. Validates active subscription or trial.
 * 2. Allows action for 0 credits when within included plan quota.
 * 3. Charges overage credits ONLY for units exceeding the plan limit.
 */
export async function checkAndConsumeResourceQuota(params: {
  mainDb: PrismaClient
  tenantDb?: any
  tenantId: string
  resourceType: QuotaResourceType
  count?: number
  description?: string
  metadata?: Record<string, any>
  dryRun?: boolean
}): Promise<QuotaCheckResult> {
  const requestedCount = Math.max(1, params.count ?? 1)
  const status = await getResourceQuotaStatus({
    mainDb: params.mainDb,
    tenantDb: params.tenantDb,
    tenantId: params.tenantId,
    resourceType: params.resourceType,
    requestedCount,
  })

  const labelBn = RESOURCE_LABELS_BN[params.resourceType]

  if (status.limit === 0 && !status.allowed) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: `আপনার কোনো সক্রিয় সাবস্ক্রিপশন বা ট্রায়াল নেই। ${labelBn} ব্যবহার করতে অনুগ্রহ করে একটি প্ল্যান চালু করুন।`,
    })
  }

  if (status.overageUnits === 0 || params.dryRun) {
    return status
  }

  if (!status.allowed) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `আপনার চলতি পিরিয়ডের ${status.limit}টি ফ্রি ${labelBn} লিমিট শেষ হয়েছে। অতিরিক্ত ${status.overageUnits}টি ব্যবহার করতে ${status.overageCostCredits} ক্রেডিট প্রয়োজন, কিন্তু আপনার ওয়ালেটে আছে ${status.creditBalance} ক্রেডিট। অনুগ্রহ করে প্ল্যান আপগ্রেড করুন বা ক্রেডিট টপ-আপ নিন।`,
    })
  }

  const chargeDescription =
    params.description ??
    `ওভারেজ চার্জ: অতিরিক্ত ${status.overageUnits}টি ${labelBn}`

  const chargeResult = await chargeTenantCredits(params.mainDb, {
    tenantId: params.tenantId,
    amount: status.overageCostCredits,
    description: chargeDescription,
    metadata: {
      ...(params.metadata ?? {}),
      feature: params.resourceType.toLowerCase(),
      billingMode: "overage",
      freeUnits: status.freeUnits,
      overageUnits: status.overageUnits,
      overageRatePerUnit: status.overageRatePerUnit,
    },
  })

  return {
    ...status,
    creditCharged: status.overageCostCredits,
    newCreditBalance: chargeResult.newBalance,
  }
}
