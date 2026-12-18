export type ReferralFilter = "ALL" | "REWARDED" | "PENDING"

export interface ReferralStatsData {
  totalReferrals?: number
  activeInstitutions?: number
  totalEarnedCredits?: number
  pendingReferrals?: number
  potentialBonusCredits?: number
}

export interface ReferralHistoryItem {
  id: string
  status: string
  referredInstitutionName?: string | null
  referredEmail?: string | null
  referredPhone?: string | null
  referrerBonusCredits?: number | null
  createdAt?: string | Date | null
  referredTenant?: {
    name?: string | null
    nameBn?: string | null
  } | null
}

export function toBengaliDigits(num?: number | string | null): string {
  if (num === null || num === undefined || num === "") return "০"
  const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"]
  return num
    .toString()
    .split("")
    .map((char) => (/\d/.test(char) ? bengaliDigits[parseInt(char, 10)] : char))
    .join("")
}

export function formatReferralDateBn(dateInput?: string | Date | null): string {
  if (!dateInput) return "—"
  try {
    const d = new Date(dateInput)
    return d.toLocaleDateString("bn-BD", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  } catch {
    return String(dateInput)
  }
}

export function getReferralStatusMeta(status: string): {
  label: string
  tone: "rewarded" | "activated" | "pending"
  badgeClass: string
} {
  if (status === "REWARDED") {
    return {
      label: "রিওয়ার্ড অর্জিত",
      tone: "rewarded",
      badgeClass: "bg-primary/15 text-primary border-primary/25",
    }
  }
  if (status === "ACTIVATED") {
    return {
      label: "সক্রিয়",
      tone: "activated",
      badgeClass:
        "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/25",
    }
  }
  return {
    label: "অপেক্ষমাণ",
    tone: "pending",
    badgeClass:
      "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25",
  }
}

export function getInstitutionDisplayName(item: ReferralHistoryItem): string {
  return (
    item.referredInstitutionName ||
    item.referredTenant?.nameBn ||
    item.referredTenant?.name ||
    "শিক্ষা প্রতিষ্ঠান"
  )
}
