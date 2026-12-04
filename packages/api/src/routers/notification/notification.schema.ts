import { z } from "zod"

export const NOTIFICATION_CATEGORIES = [
  "SYSTEM",
  "ONBOARDING",
  "ACADEMIC",
  "ATTENDANCE",
  "FEE_PAYMENT",
  "EXAM_RESULT",
  "ADMISSION",
  "SECURITY",
  "SUPPORT",
] as const

export const listNotificationsSchema = z.object({
  page: z.number().int().min(1).optional().default(1),
  limit: z.number().int().min(1).max(50).optional().default(10),
  isRead: z.boolean().optional(),
  category: z.enum(NOTIFICATION_CATEGORIES).optional(),
})

export type ListNotificationsInput = z.infer<typeof listNotificationsSchema>

export const markAsReadSchema = z.object({
  id: z.string().optional(),
  ids: z.array(z.string()).optional(),
})

export type MarkAsReadInput = z.infer<typeof markAsReadSchema>

export const registerDeviceTokenSchema = z.object({
  token: z.string().min(10, "Invalid device token"),
  platform: z.string().optional().default("WEB"),
  userAgent: z.string().optional(),
})

export type RegisterDeviceTokenInput = z.infer<typeof registerDeviceTokenSchema>

export const unregisterDeviceTokenSchema = z.object({
  token: z.string().min(10),
})

export type UnregisterDeviceTokenInput = z.infer<typeof unregisterDeviceTokenSchema>
