import { z } from "zod"
import { idSchema, paginationSchema } from "../../schemas/common"
import { QUESTION_DIFFICULTY } from "@workspace/utils"

export const listEmailsSchema = paginationSchema.extend({
  subjectId: z.string().optional(),
  academicClassId: z.string().optional(),
  board: z.string().optional(),
  reference: z.string().optional(),
  isActive: z.union([z.boolean(), z.string()]).optional(),
  difficulty: z.string().optional(),
  sort: z.string().optional(),
  page: z.number().int().min(1).optional(),
  query: z.string().optional(),
})

export type ListEmailsInput = z.infer<typeof listEmailsSchema>

export const emailStatsSchema = z.object({
  subjectId: z.string().optional(),
  academicClassId: z.string().optional(),
})

export type EmailStatsInput = z.infer<typeof emailStatsSchema>

export const emailBoardYearsSchema = z.object({
  subjectId: z.string().optional(),
  academicClassId: z.string().optional(),
})

export type EmailBoardYearsInput = z.infer<typeof emailBoardYearsSchema>

export const getEmailSchema = idSchema
export type GetEmailInput = z.infer<typeof getEmailSchema>

export const createEmailSchema = z.object({
  title: z.string().min(1, "Title is required"),
  reference: z.array(z.string()).optional().default([]),
  source: z.string().optional().nullable(),
  session: z.string().optional().nullable(),
  difficulty: z.nativeEnum(QUESTION_DIFFICULTY).default(QUESTION_DIFFICULTY.MEDIUM),
  popularityCount: z.number().int().optional().default(0),
  subjectId: z.string().min(1, "Subject is required"),
  questionTypeId: z.string().optional().nullable(),
  isActive: z.boolean().optional().default(true),
})

export type CreateEmailInput = z.infer<typeof createEmailSchema>

export const updateEmailSchema = createEmailSchema.partial().extend({
  id: z.string().min(1),
})

export type UpdateEmailInput = z.infer<typeof updateEmailSchema>

export const deleteEmailSchema = idSchema
export type DeleteEmailInput = z.infer<typeof deleteEmailSchema>

export const bulkDeleteEmailsSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, "At least one ID is required"),
})

export type BulkDeleteEmailsInput = z.infer<typeof bulkDeleteEmailsSchema>

export const toggleEmailActiveSchema = z.object({
  id: z.string().min(1),
  isActive: z.boolean(),
})

export type ToggleEmailActiveInput = z.infer<typeof toggleEmailActiveSchema>

export const importEmailsSchema = z.object({
  emails: z.array(createEmailSchema).min(1, "At least one Email is required"),
  source: z.string().optional().nullable(),
  session: z.string().optional().nullable(),
  difficulty: z.nativeEnum(QUESTION_DIFFICULTY).optional(),
})

export type ImportEmailsInput = z.infer<typeof importEmailsSchema>
