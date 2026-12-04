import { z } from "zod"

export const SUPPORT_TOPICS = [
  "BILLING",
  "QUESTION_PAPER",
  "OMR",
  "ONLINE_EXAM",
  "TECHNICAL",
  "GENERAL",
] as const

export const SUPPORT_STATUSES = [
  "OPEN",
  "WAITING_ADMIN",
  "WAITING_USER",
  "RESOLVED",
  "CLOSED",
] as const

export const SUPPORT_HANDLING_MODES = ["HUMAN", "AI"] as const

export const SUPPORT_SENDER_TYPES = [
  "TENANT_USER",
  "ADMIN",
  "AI",
  "SYSTEM",
] as const

export const listMyConversationsSchema = z.object({
  status: z.enum(SUPPORT_STATUSES).optional(),
  limit: z.number().int().min(1).max(50).optional().default(20),
})

export const conversationIdSchema = z.object({
  conversationId: z.string().min(1),
})

export const createSupportConversationSchema = z.object({
  topic: z.enum(SUPPORT_TOPICS).optional().default("GENERAL"),
  subject: z.string().trim().max(160).optional(),
  message: z.string().trim().min(1, "বার্তা লিখুন").max(4000),
  pathname: z.string().max(300).optional(),
})

export const sendTenantSupportMessageSchema = z.object({
  conversationId: z.string().min(1),
  body: z.string().trim().min(1, "বার্তা লিখুন").max(4000),
})

export const adminListSupportConversationsSchema = z.object({
  status: z.enum(SUPPORT_STATUSES).optional(),
  search: z.string().trim().max(120).optional(),
  page: z.number().int().min(1).optional().default(1),
  limit: z.number().int().min(1).max(50).optional().default(25),
})

export const adminSendSupportMessageSchema = z.object({
  conversationId: z.string().min(1),
  body: z.string().trim().min(1, "Reply message cannot be empty").max(4000),
})

export const adminUpdateSupportStatusSchema = z.object({
  conversationId: z.string().min(1),
  status: z.enum(SUPPORT_STATUSES),
})

export type CreateSupportConversationInput = z.infer<typeof createSupportConversationSchema>
export type SendTenantSupportMessageInput = z.infer<typeof sendTenantSupportMessageSchema>
export type AdminListSupportConversationsInput = z.infer<typeof adminListSupportConversationsSchema>
export type AdminSendSupportMessageInput = z.infer<typeof adminSendSupportMessageSchema>
export type AdminUpdateSupportStatusInput = z.infer<typeof adminUpdateSupportStatusSchema>
