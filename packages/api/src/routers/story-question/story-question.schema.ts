import { z } from "zod"
import { idSchema, paginationSchema } from "../../schemas/common"
import { QUESTION_DIFFICULTY } from "@workspace/utils"

export const listStoryQuestionsSchema = paginationSchema.extend({
  subjectId: z.string().optional(),
  chapterId: z.string().optional(),
  academicClassId: z.string().optional(),
  difficulty: z.string().optional(),
  isActive: z.union([z.boolean(), z.string()]).optional(),
  sort: z.string().optional(),
  page: z.number().int().min(1).optional(),
  query: z.string().optional(),
})

export type ListStoryQuestionsInput = z.infer<typeof listStoryQuestionsSchema>

export const storyQuestionsStatsSchema = z.object({
  subjectId: z.string().optional(),
  chapterId: z.string().optional(),
  academicClassId: z.string().optional(),
})

export type StoryQuestionsStatsInput = z.infer<typeof storyQuestionsStatsSchema>

export const getStoryQuestionSchema = idSchema
export type GetStoryQuestionInput = z.infer<typeof getStoryQuestionSchema>

export const createStoryQuestionSchema = z.object({
  question: z.string().min(1, "Question is required"),
  answer: z.string().optional().nullable(),
  reference: z.array(z.string()).optional().default([]),
  source: z.string().optional().nullable(),
  session: z.string().optional().nullable(),
  difficulty: z.nativeEnum(QUESTION_DIFFICULTY).default(QUESTION_DIFFICULTY.MEDIUM),
  popularityCount: z.number().int().optional().default(0),
  subjectId: z.string().min(1, "Subject is required"),
  chapterId: z.string().optional().nullable(),
  isActive: z.boolean().optional().default(true),
})

export type CreateStoryQuestionInput = z.infer<typeof createStoryQuestionSchema>

export const updateStoryQuestionSchema = createStoryQuestionSchema.partial().extend({
  id: z.string().min(1),
})

export type UpdateStoryQuestionInput = z.infer<typeof updateStoryQuestionSchema>

export const deleteStoryQuestionSchema = idSchema
export type DeleteStoryQuestionInput = z.infer<typeof deleteStoryQuestionSchema>

export const bulkDeleteStoryQuestionsSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, "At least one ID is required"),
})

export type BulkDeleteStoryQuestionsInput = z.infer<typeof bulkDeleteStoryQuestionsSchema>

export const importStoryQuestionsSchema = z.object({
  items: z
    .array(createStoryQuestionSchema)
    .min(1, "At least one Story Question is required"),
})

export type ImportStoryQuestionsInput = z.infer<typeof importStoryQuestionsSchema>
