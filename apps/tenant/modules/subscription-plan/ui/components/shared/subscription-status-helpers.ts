import {
  toBengaliDigits,
  formatBengaliDate,
  naturalizePlanName,
} from "@/modules/subscription-plan/utils"
import type { TenantSubscriptionDetails } from "@/modules/subscription-plan/types"

export interface SubscriptionStatusSummary {
  planName: string
  status: string
  statusLabel: string
  statusTone: "active" | "trial" | "warning" | "expired"
  isActive: boolean
  isTrial: boolean
  isExpired: boolean
  billingCycleLabel: string
  daysRemaining: number
  periodEndLabel: string
  creditBalance: number
  lifetimeCreditsUsed: number
  teachersUsed: number
  teachersLimit: number
  totalPapers: number
  hasValidSubscription: boolean
}

export function getSubscriptionStatusSummary(
  details?: TenantSubscriptionDetails | null
): SubscriptionStatusSummary {
  const sub = details?.subscription
  const plan = sub?.plan
  const status = sub?.status || "NONE"
  const isTrial = status === "TRIALING"
  const isActive = status === "ACTIVE"
  const isExpired =
    status === "EXPIRED" || status === "CANCELED" || status === "PAST_DUE"

  const hasValidSubscription =
    details?.hasValidSubscription ?? (isActive || isTrial)

  let statusLabel = "সক্রিয় নয়"
  let statusTone: SubscriptionStatusSummary["statusTone"] = "expired"

  if (isActive) {
    statusLabel = "সক্রিয়"
    statusTone = "active"
  } else if (isTrial) {
    statusLabel = "ফ্রি ট্রায়াল"
    statusTone = "trial"
  } else if (status === "PAST_DUE") {
    statusLabel = "বকেয়া"
    statusTone = "warning"
  } else if (status === "EXPIRED" || status === "CANCELED") {
    statusLabel = "মেয়াদোত্তীর্ণ"
    statusTone = "expired"
  }

  const periodEndDate = sub?.currentPeriodEnd
    ? new Date(sub.currentPeriodEnd)
    : null
  const now = new Date()
  const rawDays = periodEndDate
    ? Math.max(
        0,
        Math.ceil(
          (periodEndDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
        )
      )
    : 0

  const billingCycleLabel =
    sub?.billingCycle === "YEARLY" ? "বার্ষিক" : "মাসিক"

  const creditBalance =
    details?.quotas?.credits?.balance ?? details?.usage?.credits ?? 0
  const lifetimeCreditsUsed = details?.quotas?.credits?.usedTotal ?? 0

  const teachersUsed =
    details?.capacity?.teachers?.used ?? details?.usage?.teachers ?? 1
  const teachersLimit =
    details?.capacity?.teachers?.limit ?? plan?.defaultTeacherLimit ?? 10

  const totalPapers = details?.usage?.exams ?? 0

  return {
    planName: naturalizePlanName(plan?.displayName) || "ফ্রি প্ল্যান",
    status,
    statusLabel,
    statusTone,
    isActive,
    isTrial,
    isExpired,
    billingCycleLabel,
    daysRemaining: rawDays,
    periodEndLabel: periodEndDate
      ? formatBengaliDate(periodEndDate)
      : "নির্ধারিত নয়",
    creditBalance,
    lifetimeCreditsUsed,
    teachersUsed,
    teachersLimit,
    totalPapers,
    hasValidSubscription,
  }
}

export function formatStorageLimit(limitMB?: number): string {
  const safeLimit = limitMB || 500
  if (safeLimit >= 1024) {
    const gb = Math.round((safeLimit / 1024) * 10) / 10
    return `${toBengaliDigits(gb)} GB`
  }
  return `${toBengaliDigits(safeLimit)} MB`
}
