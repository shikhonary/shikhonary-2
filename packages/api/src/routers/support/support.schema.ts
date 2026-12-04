import { z } from "zod"

export const SUPPORT_SOURCES = ["TENANT", "HOME"] as const

export const SUPPORT_TOPICS = [
  "BILLING",
  "PRICING",
  "DEMO",
  "ONBOARDING",
  "QUESTION_PAPER",
  "OMR",
  "ONLINE_EXAM",
  "TECHNICAL",
  "CONTACT",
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
  "GUEST",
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

export const publicListSupportConversationsSchema = z.object({
  visitorToken: z.string().min(12).max(128),
  limit: z.number().int().min(1).max(30).optional().default(15),
})

export const publicSupportMessagesSchema = z.object({
  conversationId: z.string().min(1),
  visitorToken: z.string().min(12).max(128),
})

export const publicCreateSupportConversationSchema = z.object({
  visitorToken: z.string().min(12).max(128),
  guestName: z.string().trim().min(1, "আপনার নাম লিখুন").max(100),
  guestPhone: z.string().trim().min(6, "সঠিক মোবাইল নম্বর দিন").max(30),
  guestEmail: z.string().trim().email("সঠিক ইমেইল দিন").optional().or(z.literal("")),
  guestInstitution: z.string().trim().max(150).optional(),
  topic: z.enum(SUPPORT_TOPICS).optional().default("GENERAL"),
  subject: z.string().trim().max(160).optional(),
  message: z.string().trim().min(1, "বার্তা লিখুন").max(4000),
  pathname: z.string().max(300).optional(),
})

export const publicSendSupportMessageSchema = z.object({
  conversationId: z.string().min(1),
  visitorToken: z.string().min(12).max(128),
  body: z.string().trim().min(1, "বার্তা লিখুন").max(4000),
})

export const adminListSupportConversationsSchema = z.object({
  source: z.enum(SUPPORT_SOURCES).optional(),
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
export type PublicCreateSupportConversationInput = z.infer<typeof publicCreateSupportConversationSchema>
export type PublicSendSupportMessageInput = z.infer<typeof publicSendSupportMessageSchema>
export type AdminListSupportConversationsInput = z.infer<typeof adminListSupportConversationsSchema>
export type AdminSendSupportMessageInput = z.infer<typeof adminSendSupportMessageSchema>
export type AdminUpdateSupportStatusInput = z.infer<typeof adminUpdateSupportStatusSchema>
