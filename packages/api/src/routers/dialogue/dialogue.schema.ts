import { z } from "zod"
import { idSchema, paginationSchema } from "../../schemas/common"
import { QUESTION_DIFFICULTY } from "@workspace/utils"

export const listDialoguesSchema = paginationSchema.extend({
  subjectId: z.string().optional(),
  academicClassId: z.string().optional(),
  difficulty: z.string().optional(),
  isActive: z.union([z.boolean(), z.string()]).optional(),
  sort: z.string().optional(),
  page: z.number().int().min(1).optional(),
  query: z.string().optional(),
})

export type ListDialoguesInput = z.infer<typeof listDialoguesSchema>

export const dialoguesStatsSchema = z.object({
  subjectId: z.string().optional(),
  academicClassId: z.string().optional(),
})

export type DialoguesStatsInput = z.infer<typeof dialoguesStatsSchema>

export const getDialogueSchema = idSchema
export type GetDialogueInput = z.infer<typeof getDialogueSchema>

export const createDialogueSchema = z.object({
  title: z.string().min(1, "Title is required"),
  reference: z.array(z.string()).optional().default([]),
  source: z.string().optional().nullable(),
  session: z.string().optional().nullable(),
  difficulty: z.nativeEnum(QUESTION_DIFFICULTY).default(QUESTION_DIFFICULTY.MEDIUM),
  popularityCount: z.number().int().optional().default(0),
  subjectId: z.string().min(1, "Subject is required"),
  isActive: z.boolean().optional().default(true),
})

export type CreateDialogueInput = z.infer<typeof createDialogueSchema>

export const updateDialogueSchema = createDialogueSchema.partial().extend({
  id: z.string().min(1),
})

export type UpdateDialogueInput = z.infer<typeof updateDialogueSchema>

export const deleteDialogueSchema = idSchema
export type DeleteDialogueInput = z.infer<typeof deleteDialogueSchema>

export const bulkDeleteDialoguesSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, "At least one ID is required"),
})

export type BulkDeleteDialoguesInput = z.infer<typeof bulkDeleteDialoguesSchema>

export const importDialoguesSchema = z.object({
  items: z.array(createDialogueSchema).min(1, "At least one Dialogue is required"),
})

export type ImportDialoguesInput = z.infer<typeof importDialoguesSchema>
