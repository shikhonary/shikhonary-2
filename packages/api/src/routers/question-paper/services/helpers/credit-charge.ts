import { TRPCError } from "@trpc/server"
import type { PrismaClient } from "@workspace/db/main"

export interface ChargeCreditsParams {
  tenantId: string
  amount: number
  description: string
  metadata?: Record<string, any>
}

export interface RefundCreditsParams {
  tenantId: string
  amount: number
  description: string
  metadata?: Record<string, any>
}

export function roundCredits(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.round(value * 100) / 100
}

/**
 * Fetch the credit cost of a given question type. Defaults to 1 if not found.
 */
export async function getQuestionTypeCreditCost(
  db: PrismaClient,
  questionTypeId?: string | null
): Promise<number> {
  if (!questionTypeId) return 1

  const qType = await db.questionType.findUnique({
    where: { id: questionTypeId },
    select: { creditCost: true },
  })

  return (qType as any)?.creditCost ?? 1
}

/**
 * Batch resolve credit costs for multiple question type IDs.
 */
export async function getQuestionTypesCreditCosts(
  db: PrismaClient,
  questionTypeIds: string[]
): Promise<Map<string, number>> {
  const uniqueIds = Array.from(new Set(questionTypeIds.filter(Boolean)))
  if (uniqueIds.length === 0) return new Map()

  const qTypes = await db.questionType.findMany({
    where: { id: { in: uniqueIds } },
    select: { id: true, creditCost: true },
  })

  const costMap = new Map<string, number>()
  for (const qt of qTypes) {
    costMap.set(qt.id, (qt as any).creditCost ?? 1)
  }
  return costMap
}

export interface SubscriptionValidityResult {
  isValid: boolean
  reason: "OK" | "NO_SUBSCRIPTION" | "INACTIVE_STATUS" | "PERIOD_EXPIRED" | "TRIAL_EXPIRED" | "FREE_PLAN_REQUIRES_UPGRADE"
}

/**
 * Evaluate whether a tenant subscription currently authorizes credit spending.
 * Credits have unlimited validity in `Tenant.creditBalance`, but remain paused/locked
 * until an active (paid or valid trial) subscription is present.
 */
export function evaluateSubscriptionValidity(
  subscription?: {
    status?: string | null
    currentPeriodEnd?: Date | string | null
    trialEndsAt?: Date | string | null
    plan?: { name?: string | null } | null
  } | null,
  nowMs: number = Date.now(),
): SubscriptionValidityResult {
  if (!subscription) {
    return { isValid: false, reason: "NO_SUBSCRIPTION" }
  }

  const status = (subscription.status || "").toUpperCase()
  if (status !== "ACTIVE" && status !== "TRIALING") {
    return { isValid: false, reason: "INACTIVE_STATUS" }
  }

  const periodEndMs = subscription.currentPeriodEnd
    ? new Date(subscription.currentPeriodEnd).getTime()
    : 0
  if (!periodEndMs || periodEndMs <= nowMs) {
    return { isValid: false, reason: "PERIOD_EXPIRED" }
  }

  if (status === "TRIALING") {
    const trialEndMs = subscription.trialEndsAt
      ? new Date(subscription.trialEndsAt).getTime()
      : periodEndMs
    if (trialEndMs <= nowMs) {
      return { isValid: false, reason: "TRIAL_EXPIRED" }
    }
    return { isValid: true, reason: "OK" }
  }

  const planName = (subscription.plan?.name || "").toLowerCase()
  if (planName === "free") {
    return { isValid: false, reason: "FREE_PLAN_REQUIRES_UPGRADE" }
  }

  return { isValid: true, reason: "OK" }
}

/**
 * Charge credits atomically from tenant balance.
 * Requires both an active valid subscription and sufficient credit balance.
 * Stored credits never expire and remain preserved if the subscription pauses.
 */
export async function chargeTenantCredits(
  db: PrismaClient,
  params: ChargeCreditsParams
): Promise<{ success: boolean; newBalance: number }> {
  const chargeAmount = roundCredits(params.amount)
  if (chargeAmount <= 0) return { success: true, newBalance: 0 }

  return db.$transaction(async (tx) => {
    const tenant = await tx.tenant.findUnique({
      where: { id: params.tenantId },
      select: {
        id: true,
        creditBalance: true,
        totalCreditsUsed: true,
        name: true,
        subscription: {
          select: {
            status: true,
            currentPeriodEnd: true,
            trialEndsAt: true,
            plan: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    })

    if (!tenant) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Tenant not found.",
      })
    }

    const currentBalance = roundCredits(tenant.creditBalance)
    const validity = evaluateSubscriptionValidity(tenant.subscription)

    if (!validity.isValid) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: `আপনার ওয়ালেটে ${currentBalance} ক্রেডিট নিরাপদে সংরক্ষিত আছে। ক্রেডিট ব্যবহার করতে অনুগ্রহ করে সক্রিয় সাবস্ক্রিপশন নবায়ন বা চালু করুন।`,
      })
    }

    if (currentBalance + 1e-6 < chargeAmount) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: `পর্যাপ্ত ক্রেডিট নেই। এই কাজের জন্য ${chargeAmount} ক্রেডিট প্রয়োজন, কিন্তু আপনার ওয়ালেটে আছে ${currentBalance} ক্রেডিট। অনুগ্রহ করে ক্রেডিট রিচার্জ করুন।`,
      })
    }

    // Atomic conditional decrement to prevent concurrent double-spend race conditions
    const atomicUpdate = await tx.tenant.updateMany({
      where: {
        id: params.tenantId,
        creditBalance: { gte: chargeAmount },
      },
      data: {
        creditBalance: { decrement: chargeAmount },
        totalCreditsUsed: { increment: chargeAmount },
      },
    })

    if (atomicUpdate.count === 0) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: `পর্যাপ্ত ক্রেডিট নেই। এই কাজের জন্য ${chargeAmount} ক্রেডিট প্রয়োজন। অনুগ্রহ করে ক্রেডিট রিচার্জ করুন।`,
      })
    }

    const refreshed = await tx.tenant.findUnique({
      where: { id: params.tenantId },
      select: { creditBalance: true },
    })
    const newBalance = Math.max(0, roundCredits(refreshed?.creditBalance ?? currentBalance - chargeAmount))

    await tx.creditTransaction.create({
      data: {
        tenantId: params.tenantId,
        type: "USAGE",
        amount: -chargeAmount,
        balance: newBalance,
        description: params.description,
        metadata: (params.metadata ?? {}) as any,
      },
    })

    return { success: true, newBalance }
  })
}

/**
 * Refund credits atomically to tenant balance when questions are removed.
 */
export async function refundTenantCredits(
  db: PrismaClient,
  params: RefundCreditsParams
): Promise<{ success: boolean; newBalance: number }> {
  const refundAmount = roundCredits(params.amount)
  if (refundAmount <= 0) return { success: true, newBalance: 0 }

  return db.$transaction(async (tx) => {
    const tenant = await tx.tenant.findUnique({
      where: { id: params.tenantId },
      select: { id: true, creditBalance: true, totalCreditsUsed: true },
    })

    if (!tenant) return { success: false, newBalance: 0 }

    const newBalance = roundCredits(tenant.creditBalance + refundAmount)
    const newTotalUsed = Math.max(0, roundCredits(tenant.totalCreditsUsed - refundAmount))

    await tx.tenant.update({
      where: { id: params.tenantId },
      data: {
        creditBalance: newBalance,
        totalCreditsUsed: newTotalUsed,
      },
    })

    await tx.creditTransaction.create({
      data: {
        tenantId: params.tenantId,
        type: "REFUND",
        amount: refundAmount,
        balance: newBalance,
        description: params.description,
        metadata: (params.metadata ?? {}) as any,
      },
    })

    return { success: true, newBalance }
  })
}
