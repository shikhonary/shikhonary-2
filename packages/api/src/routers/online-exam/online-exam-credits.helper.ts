import type { PrismaClient } from "@workspace/db/main"
import {
  chargeTenantCredits,
  refundTenantCredits,
  roundCredits,
} from "../question-paper/services/helpers/credit-charge"

export const ONLINE_EXAM_MCQ_CREDIT_COST = 1

/**
 * Charges credits for newly added online-exam MCQs and runs `persist`.
 * Automatically refunds if persisting to tenantDb fails.
 */
export async function chargeOnlineExamMcqsAndPersist<T>(params: {
  mainDb: PrismaClient
  tenantId: string
  mcqCount: number
  description: string
  metadata?: Record<string, any>
  persist: () => Promise<T>
}): Promise<T> {
  const amount = roundCredits(params.mcqCount * ONLINE_EXAM_MCQ_CREDIT_COST)
  if (amount <= 0) {
    return params.persist()
  }

  await chargeTenantCredits(params.mainDb, {
    tenantId: params.tenantId,
    amount,
    description: params.description,
    metadata: params.metadata,
  })

  try {
    return await params.persist()
  } catch (error) {
    await refundTenantCredits(params.mainDb, {
      tenantId: params.tenantId,
      amount,
      description: `Refund: ${params.description} failed`,
      metadata: {
        ...params.metadata,
        reason: "tenant_persist_failed",
      },
    }).catch((refundErr) => {
      console.error("[online-exam] Failed to refund credits after error:", refundErr)
    })
    throw error
  }
}

/**
 * Refunds credits after MCQs are removed from an online exam that was NOT
 * imported from an already-billed QuestionPaper.
 */
export async function refundOnlineExamMcqs(params: {
  mainDb: PrismaClient
  tenantId: string
  mcqCount: number
  description: string
  metadata?: Record<string, any>
}): Promise<void> {
  const amount = roundCredits(params.mcqCount * ONLINE_EXAM_MCQ_CREDIT_COST)
  if (amount <= 0) return

  await refundTenantCredits(params.mainDb, {
    tenantId: params.tenantId,
    amount,
    description: params.description,
    metadata: params.metadata,
  }).catch((err) => {
    console.error("[online-exam] Failed to refund MCQ removal credits:", err)
  })
}
