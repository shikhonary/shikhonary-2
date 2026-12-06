import {
  toBengaliDigits as _toBengaliDigits,
  naturalizePlanDescription as _naturalizePlanDescription,
} from "@workspace/utils"

export {
  formatBengaliPrice,
  naturalizePlanName,
} from "@workspace/utils"

// Normalize Bengali OMR and AI acronyms to English for the tenant UI
export const normalizeTenantAcronyms = (text: string): string =>
  text.replace(/\u0993\u098f\u09ae\u0986\u09b0/g, "OMR").replace(/\u098f\u0986\u0987/g, "AI")

export const naturalizePlanDescription = (
  planName?: string | null,
  description?: string | null
): string =>
  normalizeTenantAcronyms(_naturalizePlanDescription(planName, description))

export const toBengaliDigits = (num?: number | string | null): string => {
  if (num === null || num === undefined || num === "") return "০"
  return _toBengaliDigits(num)
}

export const formatBengaliDate = (dateString?: string | Date | null): string => {
  if (!dateString) return "অনির্দিষ্ট"
  const d = new Date(dateString)
  if (isNaN(d.getTime())) return "অনির্দিষ্ট"

  const monthsBn = [
    "জানুয়ারি",
    "ফেব্রুয়ারি",
    "মার্চ",
    "এপ্রিল",
    "মে",
    "জুন",
    "জুলাই",
    "আগস্ট",
    "সেপ্টেম্বর",
    "অক্টোবর",
    "নভেম্বর",
    "ডিসেম্বর",
  ]

  const day = toBengaliDigits(d.getDate())
  const month = monthsBn[d.getMonth()]
  const year = toBengaliDigits(d.getFullYear())

  return `${day} ${month}, ${year}`
}

export const formatSubscriptionStatus = (
  status?: string | null
): { label: string; color: string } => {
  switch (status?.toUpperCase()) {
    case "ACTIVE":
      return {
        label: "সক্রিয়",
        color: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
      }
    case "TRIALING":
      return {
        label: "ট্রায়াল মোড",
        color: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
      }
    case "EXPIRED":
      return {
        label: "মেয়াদোত্তীর্ণ",
        color: "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20",
      }
    case "CANCELLED":
    case "CANCELED":
      return {
        label: "বাতিলকৃত",
        color: "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20",
      }
    case "PAST_DUE":
      return {
        label: "বিল বকেয়া",
        color: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
      }
    default:
      return {
        label: "অপেক্ষমান",
        color: "bg-slate-500/10 text-slate-700 dark:text-slate-400 border-slate-500/20",
      }
  }
}

export const formatTxType = (type?: string | null): string => {
  if (!type) return "লেনদেন"
  const upper = type.toUpperCase()
  const map: Record<string, string> = {
    USAGE: "প্রশ্ন তৈরিতে ব্যবহার",
    TOPUP: "ক্রেডিট রিচার্জ",
    RECHARGE: "ক্রেডিট রিচার্জ",
    BONUS: "ফ্রি বোনাস ক্রেডিট",
    MONTHLY_REFRESH: "মাসিক সাবস্ক্রিপশন ক্রেডিট",
    REFUND: "রিফান্ড ফেরত",
    PURCHASE: "প্যাকেজ ক্রয়",
    ADJUSTMENT: "সমন্বয়",
  }
  return map[upper] || type
}

export const formatPaymentMethod = (method?: string | null): string => {
  if (!method) return "অনলাইন পেমেন্ট"
  const lower = method.toLowerCase()
  if (lower.includes("bkash")) return "বিকাশ"
  if (lower.includes("nagad")) return "নগদ"
  if (lower.includes("rocket")) return "রকেট"
  if (lower.includes("card") || lower.includes("visa") || lower.includes("mastercard")) return "কার্ড"
  if (lower.includes("bank") || lower.includes("beftn") || lower.includes("npsb")) return "ব্যাংক ট্রান্সফার"
  if (lower.includes("citytouch") || lower.includes("ib")) return "ইন্টারনেট ব্যাংকিং"
  return method
}

export const formatInvoiceStatus = (
  status?: string | null
): { label: string; color: string; isPaid: boolean } => {
  switch (status?.toUpperCase()) {
    case "PAID":
      return {
        label: "পরিশোধিত",
        color: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
        isPaid: true,
      }
    case "PENDING":
      return {
        label: "অপেক্ষমান",
        color: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
        isPaid: false,
      }
    case "FAILED":
      return {
        label: "ব্যর্থ",
        color: "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20",
        isPaid: false,
      }
    default:
      return {
        label: "অপেক্ষমান",
        color: "bg-slate-500/10 text-slate-700 dark:text-slate-400 border-slate-500/20",
        isPaid: false,
      }
  }
}
