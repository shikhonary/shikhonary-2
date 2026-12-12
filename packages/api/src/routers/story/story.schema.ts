import { z } from "zod"
import { idSchema, paginationSchema } from "../../schemas/common"
import { QUESTION_DIFFICULTY } from "@workspace/utils"

export const listStoriesSchema = paginationSchema.extend({
  subjectId: z.string().optional(),
  chapterId: z.string().optional(),
  academicClassId: z.string().optional(),
  difficulty: z.string().optional(),
  isActive: z.union([z.boolean(), z.string()]).optional(),
  sort: z.string().optional(),
  page: z.number().int().min(1).optional(),
  query: z.string().optional(),
})

export type ListStoriesInput = z.infer<typeof listStoriesSchema>

export const storiesStatsSchema = z.object({
  subjectId: z.string().optional(),
  chapterId: z.string().optional(),
  academicClassId: z.string().optional(),
})

export type StoriesStatsInput = z.infer<typeof storiesStatsSchema>

export const getStorySchema = idSchema
export type GetStoryInput = z.infer<typeof getStorySchema>

export const createStorySchema = z.object({
  title: z.string().optional().nullable(),
  preview: z.string().min(1, "Preview is required"),
  reference: z.array(z.string()).optional().default([]),
  source: z.string().optional().nullable(),
  session: z.string().optional().nullable(),
  difficulty: z.nativeEnum(QUESTION_DIFFICULTY).default(QUESTION_DIFFICULTY.MEDIUM),
  popularityCount: z.number().int().optional().default(0),
  subjectId: z.string().min(1, "Subject is required"),
  chapterId: z.string().optional().nullable(),
  isActive: z.boolean().optional().default(true),
})

export type CreateStoryInput = z.infer<typeof createStorySchema>

export const updateStorySchema = createStorySchema.partial().extend({
  id: z.string().min(1),
})

export type UpdateStoryInput = z.infer<typeof updateStorySchema>

export const deleteStorySchema = idSchema
export type DeleteStoryInput = z.infer<typeof deleteStorySchema>

export const bulkDeleteStoriesSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, "At least one ID is required"),
})

export type BulkDeleteStoriesInput = z.infer<typeof bulkDeleteStoriesSchema>

export const importStoriesSchema = z.object({
  items: z.array(createStorySchema).min(1, "At least one Story is required"),
})

export type ImportStoriesInput = z.infer<typeof importStoriesSchema>
