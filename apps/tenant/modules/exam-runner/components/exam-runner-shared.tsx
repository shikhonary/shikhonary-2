"use client"

import type { QuestionAttachmentItemData } from "@workspace/ui/components/question-attachments"

export const OPTION_LETTERS = ["ক", "খ", "গ", "ঘ", "ঙ", "চ", "ছ", "জ"]
export const ROMAN_NUMERALS = ["i.", "ii.", "iii.", "iv.", "v.", "vi.", "vii.", "viii."]

export type FontScale = "sm" | "md" | "lg"
export type SyncStatus = "saved" | "saving" | "error"
export type PaletteFilter = "all" | "answered" | "unanswered" | "flagged"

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

export function formatSecondsBn(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const hrs = Math.floor(s / 3600)
  const mins = Math.floor((s % 3600) / 60)
  const secs = s % 60
  const pad = (n: number) => toBengaliDigits(String(n).padStart(2, "0"))
  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`
  }
  return `${pad(mins)}:${pad(secs)}`
}

export function getTimerProgressPct(remainingSeconds: number, durationMinutes: number): number {
  const totalSeconds = Math.max(1, (durationMinutes || 1) * 60)
  return Math.max(0, Math.min(100, (remainingSeconds / totalSeconds) * 100))
}

export type SanitizedQuestion = {
  id: string
  number: number
  question: string
  options: string[]
  statements: string[]
  isMath: boolean
  mcqType?: string
  questionUrl: string | null
  attachments?: QuestionAttachmentItemData[]
  marks: number
}

export type AttemptSession = {
  attemptId: string
  attemptToken: string
  expiresAt: Date
  exam: {
    id: string
    examCode?: string
    title: string
    className?: string | null
    durationMinutes: number
    totalMarks: number
    passMarks?: number
    negativeMarking: boolean
    negativeMarkPerWrong: number
    questionDisplayMode: "ONE_BY_ONE" | "ALL_AT_ONCE"
    noBacktracking: boolean
    enableWatermark: boolean
    studentName: string
    studentIdentifier: string
    requireFullscreen: boolean
    maxTabSwitches: number
    autoSubmitOnViolation: boolean
    disableCopyPaste: boolean
  }
  questions: SanitizedQuestion[]
}

export type AnswerKeyItem = {
  id?: string
  number: number
  question: string
  options?: string[]
  statements?: string[]
  isMath: boolean
  mcqType?: string
  questionUrl?: string | null
  attachments?: QuestionAttachmentItemData[]
  marks?: number
  correctAnswer: string
  selectedOption: string | null
  explanation: string | null
}

export type SubmitResult = {
  status: string
  submittedAt: Date | null
  showResultImmediately: boolean
  showCorrectAnswers: boolean
  showLeaderboard: boolean
  result: {
    score: number
    totalMarks: number
    passMarks: number
    passed: boolean
    correctCount: number
    wrongCount: number
    unansweredCount: number
    tabSwitchCount: number
    violationCount: number
    rank: number | null
    totalParticipants: number
  } | null
  leaderboard: Array<{
    rank: number
    studentName: string
    score: number
    isCurrentStudent: boolean
  }> | null
  answerKey: AnswerKeyItem[] | null
}

export type ExamLobbyData = {
  tenant: {
    id: string
    name: string
    nameBn: string | null
    slug: string
    logo: string | null
  }
  exam: {
    id: string
    title: string
    description: string | null
    examCode: string
    className: string | null
    status: string
    startTime: Date | null
    endTime: Date | null
    durationMinutes: number
    totalMarks: number
    passMarks: number
    negativeMarking: boolean
    negativeMarkPerWrong: number
    maxAttempts: number
    questionDisplayMode: string
    noBacktracking: boolean
    enableWatermark: boolean
    enableDeviceLock: boolean
    showLeaderboard: boolean
    showResultImmediately?: boolean
    showCorrectAnswers?: boolean
    restrictToRoster?: boolean
    requiredStudentFields: {
      batchName: boolean
      institution: boolean
      guardianPhone: boolean
    }
    requiresPasscode: boolean
    requireFullscreen: boolean
    maxTabSwitches: number
    autoSubmitOnViolation: boolean
    disableCopyPaste: boolean
    questionCount: number
  }
}

export function resolveQuestionMedia(q: {
  id?: string
  mcqType?: string
  questionUrl?: string | null
  attachments?: QuestionAttachmentItemData[]
}) {
  const attachments = Array.isArray(q.attachments) ? q.attachments : []

  const passageAttachment = attachments.find(
    (att) =>
      ((att.type || "").toUpperCase() === "PASSAGE" ||
        (att.type || "").toUpperCase() === "TEXT") &&
      Boolean(att.content?.trim()),
  )

  const combinedContext =
    q.mcqType === "COMBINED"
      ? attachments.find((att) => att.caption)?.caption
      : null

  const contextText = passageAttachment?.content || combinedContext

  const mediaAttachments: QuestionAttachmentItemData[] = attachments.filter((att) => {
    if (att === passageAttachment && !att.url && !att.table && !att.caption) {
      return false
    }
    const t = (att.type || "").toUpperCase()
    if (t === "PASSAGE" && !att.url && !att.table) {
      return att !== passageAttachment && Boolean(att.content?.trim())
    }
    if (t === "TEXT" && !att.url && !att.table) {
      return att !== passageAttachment && Boolean(att.content?.trim() || att.caption)
    }
    return Boolean(att.url || att.table || att.caption || att.content || att.bottomContent)
  })

  if (
    q.questionUrl &&
    !mediaAttachments.some((att) => att.url === q.questionUrl)
  ) {
    mediaAttachments.unshift({
      id: `${q.id || "q"}-question-url`,
      type: "image",
      url: q.questionUrl,
    })
  }

  return { contextText, mediaAttachments }
}
