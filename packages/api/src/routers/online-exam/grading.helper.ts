import type { TenantPrismaClient } from "@workspace/db/tenant"

export type GradeResult = {
  score: number
  correctCount: number
  wrongCount: number
  unansweredCount: number
}

const BENGALI_LETTERS = ["ক", "খ", "গ", "ঘ", "ঙ", "চ", "ছ", "জ"]
const ENGLISH_LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H"]

/**
 * Resolves stored OnlineExamQuestion.correctAnswer (which may be a 0-based index,
 * Bengali letter ক-ঘ, English letter A-D, or literal option text) to canonical
 * matching option text so grading works reliably against selectedOption text.
 */
export function resolveCorrectOptionText(
  correctAnswer: string,
  options?: string[],
): string {
  const normalized = correctAnswer.trim()
  if (!options || options.length === 0) return normalized

  // 1. Direct option text match
  const direct = options.find((opt) => opt.trim() === normalized)
  if (direct !== undefined) return direct.trim()

  // 2. Numeric index ("0", "1", "2", "3")
  if (/^\d+$/.test(normalized)) {
    const idx = parseInt(normalized, 10)
    if (idx >= 0 && idx < options.length && options[idx] !== undefined) {
      return options[idx].trim()
    }
  }

  // 3. Bengali option letter ("ক", "খ", "গ", "ঘ")
  const bnIdx = BENGALI_LETTERS.indexOf(normalized)
  if (bnIdx >= 0 && bnIdx < options.length && options[bnIdx] !== undefined) {
    return options[bnIdx].trim()
  }

  // 4. English option letter ("A", "B", "C", "D")
  const enIdx = ENGLISH_LETTERS.indexOf(normalized.toUpperCase())
  if (enIdx >= 0 && enIdx < options.length && options[enIdx] !== undefined) {
    return options[enIdx].trim()
  }

  return normalized
}

/**
 * Computes the score for an attempt strictly on the server using
 * frozen OnlineExamQuestion.correctAnswer and exam negative marking rules.
 */
export function computeAttemptScore(params: {
  questions: Array<{
    id: string
    correctAnswer: string
    options?: string[]
    marks: number
  }>
  answers: Array<{ examQuestionId: string; selectedOption: string | null }>
  negativeMarking: boolean
  negativeMarkPerWrong: number
}): GradeResult {
  const answerMap = new Map<string, string | null>()
  for (const ans of params.answers) {
    answerMap.set(ans.examQuestionId, ans.selectedOption)
  }

  let score = 0
  let correctCount = 0
  let wrongCount = 0
  let unansweredCount = 0

  for (const q of params.questions) {
    const selected = answerMap.get(q.id)
    if (selected === undefined || selected === null || selected.trim() === "") {
      unansweredCount += 1
      continue
    }

    const expected = resolveCorrectOptionText(q.correctAnswer, q.options)
    if (selected.trim() === expected) {
      correctCount += 1
      score += q.marks
    } else {
      wrongCount += 1
      if (params.negativeMarking) {
        score -= params.negativeMarkPerWrong
      }
    }
  }

  // Rounding to 2 decimals avoids floating point drift (e.g. 12.7500000001).
  const roundedScore = Math.round(score * 100) / 100

  return {
    score: roundedScore,
    correctCount,
    wrongCount,
    unansweredCount,
  }
}

/**
 * Finalizes and grades an IN_PROGRESS ExamAttempt atomically.
 * Returns null if the attempt was already finalized.
 */
export async function finalizeAttemptInDb(
  tenantDb: TenantPrismaClient,
  attemptId: string,
  targetStatus: "SUBMITTED" | "AUTO_SUBMITTED" | "DISQUALIFIED",
) {
  return tenantDb.$transaction(async (tx) => {
    const attempt = await tx.examAttempt.findUnique({
      where: { id: attemptId },
      include: {
        exam: {
          include: {
            questions: {
              select: { id: true, correctAnswer: true, options: true, marks: true },
            },
          },
        },
        answers: {
          select: { examQuestionId: true, selectedOption: true },
        },
      },
    })

    if (!attempt || attempt.status !== "IN_PROGRESS") {
      return null
    }

    const grade =
      targetStatus === "DISQUALIFIED"
        ? {
            score: 0,
            correctCount: 0,
            wrongCount: 0,
            unansweredCount: attempt.exam.questions.length,
          }
        : computeAttemptScore({
            questions: attempt.exam.questions,
            answers: attempt.answers,
            negativeMarking: attempt.exam.negativeMarking,
            negativeMarkPerWrong: attempt.exam.negativeMarkPerWrong,
          })

    const claimed = await tx.examAttempt.updateMany({
      where: { id: attempt.id, status: "IN_PROGRESS" },
      data: {
        status: targetStatus,
        submittedAt: new Date(),
        score: grade.score,
        correctCount: grade.correctCount,
        wrongCount: grade.wrongCount,
        unansweredCount: grade.unansweredCount,
      },
    })

    if (claimed.count === 0) {
      return null
    }

    return tx.examAttempt.findUnique({
      where: { id: attempt.id },
    })
  })
}
