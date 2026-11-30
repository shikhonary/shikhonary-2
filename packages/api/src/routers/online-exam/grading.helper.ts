import type { TenantPrismaClient } from "@workspace/db/tenant"

export type GradeResult = {
  score: number
  correctCount: number
  wrongCount: number
  unansweredCount: number
}

/**
 * Computes the score for an attempt strictly on the server using
 * frozen OnlineExamQuestion.correctAnswer and exam negative marking rules.
 */
export function computeAttemptScore(params: {
  questions: Array<{ id: string; correctAnswer: string; marks: number }>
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

    if (selected.trim() === q.correctAnswer.trim()) {
      correctCount += 1
      score += q.marks
    } else {
      wrongCount += 1
      if (params.negativeMarking) {
        score -= params.negativeMarkPerWrong
      }
    }
  }

  // Clamp at 0? Keep exact or clamp at 0 — standard MCQ exams allow 0 floor or raw.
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
              select: { id: true, correctAnswer: true, marks: true },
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

    return tx.examAttempt.update({
      where: { id: attempt.id },
      data: {
        status: targetStatus,
        submittedAt: new Date(),
        score: grade.score,
        correctCount: grade.correctCount,
        wrongCount: grade.wrongCount,
        unansweredCount: grade.unansweredCount,
      },
    })
  })
}
