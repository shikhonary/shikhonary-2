import { z } from "zod"
import { idSchema, paginationSchema } from "../../schemas/common"
import { QUESTION_DIFFICULTY } from "@workspace/utils"

export const listTagQuestionsSchema = paginationSchema.extend({
  subjectId: z.string().optional(),
  chapterId: z.string().optional(),
  difficulty: z.string().optional(),
  isActive: z.union([z.boolean(), z.string()]).optional(),
  sort: z.string().optional(),
  page: z.number().int().min(1).optional(),
  query: z.string().optional(),
})

export type ListTagQuestionsInput = z.infer<typeof listTagQuestionsSchema>

export const tagQuestionsStatsSchema = z.object({
  subjectId: z.string().optional(),
  chapterId: z.string().optional(),
})

export type TagQuestionsStatsInput = z.infer<typeof tagQuestionsStatsSchema>

export const getTagQuestionSchema = idSchema
export type GetTagQuestionInput = z.infer<typeof getTagQuestionSchema>

export const createTagQuestionSchema = z.object({
  options: z.array(z.string()).min(1, "At least one statement option is required"),
  answers: z.array(z.string()).optional().default([]),
  reference: z.array(z.string()).optional().default([]),
  source: z.string().optional().nullable(),
  session: z.string().optional().nullable(),
  difficulty: z.nativeEnum(QUESTION_DIFFICULTY).default(QUESTION_DIFFICULTY.MEDIUM),
  popularityCount: z.number().int().optional().default(0),
  subjectId: z.string().min(1, "Subject is required"),
  chapterId: z.string().optional().nullable(),
})

export type CreateTagQuestionInput = z.infer<typeof createTagQuestionSchema>

export const updateTagQuestionSchema = createTagQuestionSchema.partial().extend({
  id: z.string().min(1),
})

export type UpdateTagQuestionInput = z.infer<typeof updateTagQuestionSchema>

export const deleteTagQuestionSchema = idSchema
export type DeleteTagQuestionInput = z.infer<typeof deleteTagQuestionSchema>

export const bulkDeleteTagQuestionsSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, "At least one ID is required"),
})

export type BulkDeleteTagQuestionsInput = z.infer<typeof bulkDeleteTagQuestionsSchema>

export const importTagQuestionsSchema = z.object({
  items: z.array(createTagQuestionSchema).min(1, "At least one Tag Question item is required"),
})

export type ImportTagQuestionsInput = z.infer<typeof importTagQuestionsSchema>
