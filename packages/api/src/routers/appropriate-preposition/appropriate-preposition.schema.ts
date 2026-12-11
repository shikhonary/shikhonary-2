import { z } from "zod"
import { idSchema, paginationSchema } from "../../schemas/common"
import { QUESTION_DIFFICULTY } from "@workspace/utils"

export const listAppropriatePrepositionsSchema = paginationSchema.extend({
  subjectId: z.string().optional(),
  chapterId: z.string().optional(),
  difficulty: z.string().optional(),
  isActive: z.union([z.boolean(), z.string()]).optional(),
  sort: z.string().optional(),
  page: z.number().int().min(1).optional(),
  query: z.string().optional(),
})

export type ListAppropriatePrepositionsInput = z.infer<typeof listAppropriatePrepositionsSchema>

export const appropriatePrepositionsStatsSchema = z.object({
  subjectId: z.string().optional(),
  chapterId: z.string().optional(),
})

export type AppropriatePrepositionsStatsInput = z.infer<typeof appropriatePrepositionsStatsSchema>

export const getAppropriatePrepositionSchema = idSchema
export type GetAppropriatePrepositionInput = z.infer<typeof getAppropriatePrepositionSchema>

export const createAppropriatePrepositionSchema = z.object({
  content: z.string().optional().nullable(),
  options: z.array(z.string()).optional().default([]),
  answers: z.array(z.string()).optional().default([]),
  reference: z.array(z.string()).optional().default([]),
  source: z.string().optional().nullable(),
  session: z.string().optional().nullable(),
  difficulty: z.nativeEnum(QUESTION_DIFFICULTY).default(QUESTION_DIFFICULTY.MEDIUM),
  popularityCount: z.number().int().optional().default(0),
  subjectId: z.string().min(1, "Subject is required"),
  chapterId: z.string().optional().nullable(),
})

export type CreateAppropriatePrepositionInput = z.infer<typeof createAppropriatePrepositionSchema>

export const updateAppropriatePrepositionSchema = createAppropriatePrepositionSchema.partial().extend({
  id: z.string().min(1),
})

export type UpdateAppropriatePrepositionInput = z.infer<typeof updateAppropriatePrepositionSchema>

export const deleteAppropriatePrepositionSchema = idSchema
export type DeleteAppropriatePrepositionInput = z.infer<typeof deleteAppropriatePrepositionSchema>

export const bulkDeleteAppropriatePrepositionsSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, "At least one ID is required"),
})

export type BulkDeleteAppropriatePrepositionsInput = z.infer<typeof bulkDeleteAppropriatePrepositionsSchema>

export const importAppropriatePrepositionsSchema = z.object({
  items: z.array(createAppropriatePrepositionSchema).min(1, "At least one Appropriate Preposition item is required"),
})

export type ImportAppropriatePrepositionsInput = z.infer<typeof importAppropriatePrepositionsSchema>
