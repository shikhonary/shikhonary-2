import { z } from "zod"

export const examViolationTypeSchema = z.enum([
  "TAB_SWITCH",
  "WINDOW_BLUR",
  "FULLSCREEN_EXIT",
  "COPY_ATTEMPT",
  "PASTE_ATTEMPT",
  "RIGHT_CLICK",
  "DEVTOOLS_SHORTCUT",
  "MULTIPLE_SESSION",
])

export const getExamLobbySchema = z.object({
  tenantSlug: z.string().min(1),
  examCode: z.string().min(1),
})

export const startExamAttemptSchema = z.object({
  tenantSlug: z.string().min(1),
  examCode: z.string().min(1),
  studentName: z.string().trim().min(2, "অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন").max(120),
  studentIdentifier: z
    .string()
    .trim()
    .min(2, "অনুগ্রহ করে রোল নম্বর, মোবাইল বা ইমেইল লিখুন")
    .max(120),
  passcode: z.string().trim().optional(),
  deviceId: z.string().trim().max(128).optional(),
  batchName: z.string().trim().max(120).optional(),
  institution: z.string().trim().max(160).optional(),
  guardianPhone: z.string().trim().max(40).optional(),
})

export const saveExamAnswerSchema = z.object({
  tenantSlug: z.string().min(1),
  attemptId: z.string().min(1),
  attemptToken: z.string().min(1),
  examQuestionId: z.string().min(1),
  selectedOption: z.string().nullable(),
  isFlagged: z.boolean().optional(),
})

export const logExamViolationSchema = z.object({
  tenantSlug: z.string().min(1),
  attemptId: z.string().min(1),
  attemptToken: z.string().min(1),
  type: examViolationTypeSchema,
  metadata: z.record(z.string(), z.unknown()).optional(),
})

export const heartbeatSchema = z.object({
  tenantSlug: z.string().min(1),
  attemptId: z.string().min(1),
  attemptToken: z.string().min(1),
})

export const submitExamAttemptSchema = z.object({
  tenantSlug: z.string().min(1),
  attemptId: z.string().min(1),
  attemptToken: z.string().min(1),
})
