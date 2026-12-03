import { resolveCorrectOptionText } from "../online-exam/grading.helper"
import type {
  OmrAnswerKeyBundle,
  OmrOptionLetter,
} from "./omr.schema"

const BENGALI_LETTERS: readonly OmrOptionLetter[] = ["ক", "খ", "গ", "ঘ"]
const ENGLISH_LETTERS = ["A", "B", "C", "D"] as const

/**
 * Normalizes a QuestionBank / OnlineExam answer (numeric index, A-D, ক-ঘ, or option text)
 * into canonical OMR Bengali option letter ("ক" | "খ" | "গ" | "ঘ").
 */
export function normalizeAnswerToOmrLetter(
  answer: string | null | undefined,
  options?: string[],
): OmrOptionLetter | null {
  if (!answer) return null
  const trimmed = answer.trim()
  if (!trimmed) return null

  if ((BENGALI_LETTERS as readonly string[]).includes(trimmed)) {
    return trimmed as OmrOptionLetter
  }

  const enIdx = ENGLISH_LETTERS.indexOf(trimmed.toUpperCase() as (typeof ENGLISH_LETTERS)[number])
  if (enIdx >= 0) {
    return BENGALI_LETTERS[enIdx]!
  }

  if (/^\d+$/.test(trimmed)) {
    const num = parseInt(trimmed, 10)
    // Handle 0-based (0..3) and fallback 1-based (4 not valid)
    if (num >= 0 && num < 4) {
      return BENGALI_LETTERS[num]!
    }
  }

  if (options && options.length > 0) {
    const resolved = resolveCorrectOptionText(trimmed, options)
    const optIdx = options.findIndex((opt) => opt.trim() === resolved.trim())
    if (optIdx >= 0 && optIdx < 4) {
      return BENGALI_LETTERS[optIdx]!
    }
  }

  return null
}

export interface StoredQuestionDetection {
  questionNumber: number
  selectedOption: string | null
  markedOptions?: string[]
  overrideOption?: string | null // "ক" | "খ" | "গ" | "ঘ" | "BLANK"
  bestGuess?: string | null
  status: "SELECTED" | "BLANK" | "MULTI_MARK" | "AMBIGUOUS"
  confidence: number
  scores: number[]
  cropBase64?: string | null
  expectedOption?: string | null
  outcome?:
    | "CORRECT"
    | "WRONG"
    | "UNANSWERED"
    | "MULTI_MARK"
    | "AMBIGUOUS"
    | "NO_KEY"
    | "SKIPPED_CAP"
}

export interface OmrSubjectScoreBreakdown {
  subjectName: string
  startQuestion: number
  endQuestion: number
  totalQuestions: number
  maxMarks: number
  score: number
  correctCount: number
  wrongCount: number
  unansweredCount: number
  multiMarkedCount: number
  ambiguousCount: number
}

export interface OmrGradeSummary {
  score: number
  correctCount: number
  wrongCount: number
  unansweredCount: number
  multiMarkedCount: number
  ambiguousCount: number
  status: "VERIFIED" | "NEEDS_REVIEW"
  reviewReasons: string[]
  gradedQuestions: StoredQuestionDetection[]
  subjectBreakdown?: OmrSubjectScoreBreakdown[]
}

export function gradeOmrDetections(params: {
  totalQuestions: number
  answerKey: OmrAnswerKeyBundle
  hasSetCode: boolean
  setCode: string | null
  hasRollNumber: boolean
  studentRoll: string | null
  rollNeedsReview: boolean
  baseReviewReasons: string[]
  detections: StoredQuestionDetection[]
  marksPerCorrect: number
  negativeMarking: boolean
  negativeMarkPerWrong: number
}): OmrGradeSummary {
  const normalizedSet = params.setCode?.trim() || null
  const activeKeyMap: Record<string, OmrOptionLetter> =
    params.hasSetCode && normalizedSet && params.answerKey.sets?.[normalizedSet]
      ? params.answerKey.sets[normalizedSet]!
      : params.answerKey.default || {}

  const detByQ = new Map<number, StoredQuestionDetection>()
  for (const d of params.detections) {
    detByQ.set(d.questionNumber, d)
  }

  let score = 0
  let correctCount = 0
  let wrongCount = 0
  let unansweredCount = 0
  let multiMarkedCount = 0
  let borderlineMultiMarkCount = 0
  let ambiguousCount = 0

  const gradedQuestions: StoredQuestionDetection[] = []

  const ranges = Array.isArray(params.answerKey.subjectRanges)
    ? params.answerKey.subjectRanges
    : []
  const rangeStates = ranges.map((r) => ({
    range: r,
    attemptedCount: 0,
    score: 0,
    correctCount: 0,
    wrongCount: 0,
    unansweredCount: 0,
    multiMarkedCount: 0,
    ambiguousCount: 0,
  }))

  const findRangeState = (qNum: number) =>
    rangeStates.find(
      (st) => qNum >= st.range.startQuestion && qNum <= st.range.endQuestion,
    )

  for (let qNum = 1; qNum <= params.totalQuestions; qNum++) {
    const det = detByQ.get(qNum) ?? {
      questionNumber: qNum,
      selectedOption: null,
      status: "BLANK" as const,
      confidence: 1,
      scores: [0, 0, 0, 0],
    }

    const expected = activeKeyMap[String(qNum)] ?? null
    const override = det.overrideOption ?? null
    const qMarks =
      params.answerKey.questionMarks?.[String(qNum)] ?? params.marksPerCorrect
    const rangeState = findRangeState(qNum)
    const rangeCap = rangeState?.range.questionsToAttempt ?? null

    let effectiveSelected: string | null = null
    let effectiveStatus = det.status

    if (override === "BLANK") {
      effectiveSelected = null
      effectiveStatus = "BLANK"
    } else if (override && (BENGALI_LETTERS as readonly string[]).includes(override)) {
      effectiveSelected = override
      effectiveStatus = "SELECTED"
    } else if (det.status === "SELECTED" && det.selectedOption) {
      effectiveSelected = det.selectedOption
    }

    let outcome: StoredQuestionDetection["outcome"] = "UNANSWERED"
    let deltaScore = 0
    const isCountedAttempt =
      effectiveStatus === "MULTI_MARK" || Boolean(effectiveSelected)
    const capExceeded =
      rangeCap !== null &&
      rangeState !== undefined &&
      isCountedAttempt &&
      rangeState.attemptedCount >= rangeCap

    if (effectiveStatus === "AMBIGUOUS") {
      ambiguousCount += 1
      if (rangeState) rangeState.ambiguousCount += 1
      outcome = "AMBIGUOUS"
      // Do not guess unverified ambiguous answers as wrong unless verified
    } else if (capExceeded) {
      outcome = "SKIPPED_CAP"
    } else if (effectiveStatus === "MULTI_MARK") {
      if (rangeState) rangeState.attemptedCount += 1
      multiMarkedCount += 1
      wrongCount += 1
      outcome = "MULTI_MARK"
      const sortedScores = [...(det.scores || [])].sort((a, b) => b - a)
      if ((sortedScores[1] ?? 0) < 0.45) {
        borderlineMultiMarkCount += 1
      }
      if (params.negativeMarking) {
        deltaScore = -params.negativeMarkPerWrong
        score += deltaScore
      }
      if (rangeState) {
        rangeState.multiMarkedCount += 1
        rangeState.wrongCount += 1
        rangeState.score += deltaScore
      }
    } else if (!effectiveSelected) {
      unansweredCount += 1
      if (rangeState) rangeState.unansweredCount += 1
      outcome = "UNANSWERED"
    } else if (!expected) {
      if (rangeState) rangeState.attemptedCount += 1
      outcome = "NO_KEY"
    } else if (effectiveSelected === expected) {
      if (rangeState) rangeState.attemptedCount += 1
      correctCount += 1
      deltaScore = qMarks
      score += deltaScore
      outcome = "CORRECT"
      if (rangeState) {
        rangeState.correctCount += 1
        rangeState.score += deltaScore
      }
    } else {
      if (rangeState) rangeState.attemptedCount += 1
      wrongCount += 1
      if (params.negativeMarking) {
        deltaScore = -params.negativeMarkPerWrong
        score += deltaScore
      }
      outcome = "WRONG"
      if (rangeState) {
        rangeState.wrongCount += 1
        rangeState.score += deltaScore
      }
    }

    gradedQuestions.push({
      ...det,
      expectedOption: expected,
      outcome,
      // Strip crop data once resolved by an override
      cropBase64: override ? null : det.cropBase64,
    })
  }

  const roundedScore = Math.round(score * 100) / 100

  const reasons = new Set<string>(
    params.baseReviewReasons.filter(
      (r) =>
        r !== "AMBIGUOUS_ANSWERS" &&
        r !== "MULTI_MARKED_ANSWERS" &&
        r !== "ROLL_NEEDS_REVIEW" &&
        r !== "SET_CODE_NEEDS_REVIEW",
    ),
  )

  if (ambiguousCount > 0) reasons.add("AMBIGUOUS_ANSWERS")
  if (multiMarkedCount > 0) reasons.add("MULTI_MARKED_ANSWERS")

  const rollUnresolved =
    params.hasRollNumber &&
    (params.rollNeedsReview || !params.studentRoll || params.studentRoll.includes("?"))
  if (rollUnresolved) reasons.add("ROLL_NEEDS_REVIEW")

  if (params.hasSetCode && !normalizedSet) {
    reasons.add("SET_CODE_NEEDS_REVIEW")
  }

  const incompleteMultiPage = reasons.has("INCOMPLETE_MULTI_PAGE")

  const needsReview =
    incompleteMultiPage ||
    ambiguousCount > 0 ||
    borderlineMultiMarkCount > 0 ||
    rollUnresolved ||
    (params.hasSetCode && !normalizedSet)

  const subjectBreakdown: OmrSubjectScoreBreakdown[] | undefined =
    rangeStates.length > 1
      ? rangeStates.map((st) => {
          const effectiveQCount =
            st.range.questionsToAttempt &&
            st.range.questionsToAttempt < st.range.questionCount
              ? st.range.questionsToAttempt
              : st.range.questionCount
          return {
            subjectName: st.range.subjectName,
            startQuestion: st.range.startQuestion,
            endQuestion: st.range.endQuestion,
            totalQuestions: effectiveQCount,
            maxMarks: Math.round(effectiveQCount * st.range.marksPerQuestion * 100) / 100,
            score: Math.round(st.score * 100) / 100,
            correctCount: st.correctCount,
            wrongCount: st.wrongCount,
            unansweredCount: st.unansweredCount,
            multiMarkedCount: st.multiMarkedCount,
            ambiguousCount: st.ambiguousCount,
          }
        })
      : undefined

  return {
    score: roundedScore,
    correctCount,
    wrongCount,
    unansweredCount,
    multiMarkedCount,
    ambiguousCount,
    status: needsReview ? "NEEDS_REVIEW" : "VERIFIED",
    reviewReasons: Array.from(reasons),
    gradedQuestions,
    ...(subjectBreakdown ? { subjectBreakdown } : {}),
  }
}
