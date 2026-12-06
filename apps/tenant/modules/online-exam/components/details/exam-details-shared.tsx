"use client"

import { AlertTriangle, CheckCircle, Clock, StopCircle } from "lucide-react"

export const toBengaliDigits = (num?: number | string | null): string => {
  if (num === null || num === undefined || num === "") return "০"
  const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"]
  return num
    .toString()
    .split("")
    .map((char) => (/\d/.test(char) ? bengaliDigits[parseInt(char)] : char))
    .join("")
}

export function formatDurationBn(minutes: number): string {
  if (!minutes) return "০ মিনিট"
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  if (hours > 0 && mins > 0) {
    return `${toBengaliDigits(hours)} ঘণ্টা ${toBengaliDigits(mins)} মিনিট`
  }
  if (hours > 0) {
    return `${toBengaliDigits(hours)} ঘণ্টা`
  }
  return `${toBengaliDigits(mins)} মিনিট`
}

export const OPTION_PREFIXES = ["ক", "খ", "গ", "ঘ"]

export type ExamDetailsTab = "questions" | "monitor" | "results" | "settings"

export function getExamStatusBadge(status?: string) {
  if (status === "LIVE") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/40 font-headline shrink-0">
        <CheckCircle className="h-3 w-3 shrink-0" />
        <span>চলমান</span>
      </span>
    )
  }
  if (status === "SCHEDULED") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-400 dark:border-indigo-800/40 font-headline shrink-0">
        <Clock className="h-3 w-3 shrink-0" />
        <span>সময় নির্ধারিত</span>
      </span>
    )
  }
  if (status === "ENDED" || status === "ARCHIVED") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-muted text-muted-foreground border border-border/60 font-headline shrink-0">
        <StopCircle className="h-3 w-3 shrink-0" />
        {status === "ARCHIVED" ? (
          <span>সংরক্ষিত</span>
        ) : (
          <>
            <span className="md:hidden">পরীক্ষা শেষ</span>
            <span className="hidden md:inline">সমাপ্ত</span>
          </>
        )}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800/40 font-headline shrink-0">
      <AlertTriangle className="h-3 w-3 shrink-0" />
      <span>খসড়া</span>
    </span>
  )
}

export function getAttemptStatusLabel(status: string): string {
  switch (status) {
    case "IN_PROGRESS":
      return "পরীক্ষা দিচ্ছে"
    case "DISQUALIFIED":
      return "বাতিলকৃত"
    case "SUBMITTED":
      return "জমা দিয়েছে"
    case "AUTO_SUBMITTED":
      return "স্বয়ংক্রিয় জমা"
    default:
      return status
  }
}

export function getViolationTypeLabel(type: string): string {
  switch (type.toUpperCase()) {
    case "TAB_SWITCH":
    case "WINDOW_BLUR":
      return "পর্দা পরিবর্তন"
    case "FULLSCREEN_EXIT":
      return "পূর্ণ-পর্দা ত্যাগ"
    case "COPY_ATTEMPT":
    case "COPY":
      return "কপি করার চেষ্টা"
    case "PASTE_ATTEMPT":
    case "PASTE":
      return "পেস্ট করার চেষ্টা"
    case "RIGHT_CLICK":
      return "রাইট-ক্লিক চেষ্টা"
    case "DEVTOOLS_OPEN":
      return "ডেভেলপার টুল খোলা"
    case "DEVICE_MISMATCH":
      return "ভিন্ন ডিভাইস শনাক্ত"
    default:
      return "অনিয়ম শনাক্ত"
  }
}

export function isCorrectOption(
  optionText: string,
  optionIndex: number,
  correctAnswer: string,
): boolean {
  const normalized = correctAnswer.trim()
  const prefix = OPTION_PREFIXES[optionIndex] || `${optionIndex + 1}`
  return (
    optionText.trim() === normalized ||
    String(optionIndex) === normalized ||
    prefix === normalized ||
    ["A", "B", "C", "D"][optionIndex] === normalized
  )
}
