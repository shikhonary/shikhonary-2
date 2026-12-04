/**
 * Bengali localization utilities for Shikhonary.
 * Provides numeral conversion, date formatting, and natural language helpers.
 */

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"]
const EN_DIGITS_MAP: Record<string, string> = {
  "০": "0",
  "১": "1",
  "২": "2",
  "৩": "3",
  "৪": "4",
  "৫": "5",
  "৬": "6",
  "৭": "7",
  "৮": "8",
  "৯": "9",
}

/**
 * Converts English digits (0-9) to Bengali digits (০-৯).
 */
export function toBengaliDigits(num: number | string | undefined | null): string {
  if (num === undefined || num === null || num === "") return "—"
  return String(num).replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)] ?? d)
}

/**
 * Converts Bengali digits (০-৯) to English digits (0-9).
 * Useful when parsing inputs submitted by users with Bengali keyboards.
 */
export function toEnglishDigits(str: string | undefined | null): string {
  if (!str) return ""
  return str.replace(/[০-৯]/g, (d) => EN_DIGITS_MAP[d] ?? d)
}

/**
 * Strict Bangladeshi mobile phone number regex.
 * Valid prefixes: 013, 014, 015, 016, 017, 018, 019 followed by 8 digits (total 11 digits).
 */
export const BD_PHONE_REGEX = /^01[3-9]\d{8}$/

/**
 * Normalizes a Bangladeshi phone number:
 * 1. Converts Bengali numerals to English digits
 * 2. Strips spaces, dashes, brackets, and leading +
 * 3. Removes leading Bangladesh country code 88 if present
 */
export function normalizeBdPhoneNumber(phone: string | undefined | null): string {
  if (!phone) return ""
  let normalized = toEnglishDigits(phone)
  normalized = normalized.replace(/[\s\-()+]/g, "")
  if (normalized.startsWith("8801")) {
    normalized = normalized.slice(2)
  }
  return normalized
}

/**
 * Strictly verifies whether a given phone number is a valid 11-digit Bangladeshi mobile number.
 */
export function isValidBdPhoneNumber(phone: string | undefined | null): boolean {
  const normalized = normalizeBdPhoneNumber(phone)
  return BD_PHONE_REGEX.test(normalized)
}

/**
 * Formats a date into natural Bengali string (e.g., "২৪ অক্টোবর, ২০২৬").
 */
export function formatBengaliDate(dateInput: string | Date | undefined | null): string {
  if (!dateInput) return "—"
  try {
    const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput
    if (isNaN(date.getTime())) return "—"
    return date.toLocaleDateString("bn-BD", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  } catch {
    return "—"
  }
}

/**
 * Formats an integer BDT price in Bengali numerals (e.g., "৳১,২০০").
 */
export function formatBengaliPrice(amount: number): string {
  return `৳${toBengaliDigits(amount.toLocaleString("en-IN"))}`
}

/**
 * Normalizes subscription plan display names to natural Bengali labels.
 */
export function naturalizePlanName(name?: string | null): string {
  if (!name) return "শিক্ষক প্যাক"
  const trimmed = name.trim()
  const lower = trimmed.toLowerCase()
  if (lower === "teacher" || lower === "teacher pack" || lower.includes("teacher")) {
    return "শিক্ষক প্যাক"
  }
  if (lower === "academy" || lower === "academy pack" || lower.includes("academy")) {
    return "একাডেমি প্যাক"
  }
  if (lower === "campus" || lower === "campus pack" || lower.includes("campus")) {
    return "ক্যাম্পাস প্যাক"
  }
  if (lower === "free" || lower === "free pack" || lower.includes("free")) {
    return "ফ্রি প্যাক"
  }
  return trimmed
}

/**
 * Normalizes subscription plan descriptions to natural Bengali descriptions.
 */
export function naturalizePlanDescription(
  planName?: string | null,
  description?: string | null
): string {
  const isEnglish = description && /^[A-Za-z0-9\s.,!?:;'"()-]+$/.test(description.trim())
  if (!description || isEnglish) {
    const lower = (planName || "").toLowerCase()
    if (lower.includes("teacher")) {
      return "ব্যক্তিগত শিক্ষক ও গৃহশিক্ষকদের জন্য আদর্শ প্রশ্নপত্র ও পরীক্ষা প্যাক"
    }
    if (lower.includes("academy")) {
      return "কোচিং সেন্টার ও একাডেমি প্রতিষ্ঠানের জন্য সম্পূর্ণ প্রশ্নভাণ্ডার ও ওএমআর প্যাকেজ"
    }
    if (lower.includes("campus")) {
      return "স্কুল, কলেজ ও বৃহৎ শিক্ষাপ্রতিষ্ঠানের জন্য কাস্টম ব্র্যান্ডিং ও আনলিমিটেড রিসোর্স প্যাক"
    }
    return "ডিজিটাল প্রশ্নপত্র তৈরি, ওএমআর ও অনলাইন পরীক্ষার সম্পূর্ণ সমাধান"
  }
  return description
}
