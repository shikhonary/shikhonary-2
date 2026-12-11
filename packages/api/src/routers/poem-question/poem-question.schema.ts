import { z } from "zod"
import { idSchema, paginationSchema } from "../../schemas/common"
import { QUESTION_DIFFICULTY } from "@workspace/utils"

export const listPoemQuestionsSchema = paginationSchema.extend({
  subjectId: z.string().optional(),
  chapterId: z.string().optional(),
  academicClassId: z.string().optional(),
  difficulty: z.string().optional(),
  isActive: z.union([z.boolean(), z.string()]).optional(),
  sort: z.string().optional(),
  page: z.number().int().min(1).optional(),
  query: z.string().optional(),
})

export type ListPoemQuestionsInput = z.infer<typeof listPoemQuestionsSchema>

export const poemQuestionsStatsSchema = z.object({
  subjectId: z.string().optional(),
  chapterId: z.string().optional(),
  academicClassId: z.string().optional(),
})

export type PoemQuestionsStatsInput = z.infer<typeof poemQuestionsStatsSchema>

export const getPoemQuestionSchema = idSchema
export type GetPoemQuestionInput = z.infer<typeof getPoemQuestionSchema>

export const createPoemQuestionSchema = z.object({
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

export type CreatePoemQuestionInput = z.infer<typeof createPoemQuestionSchema>

export const updatePoemQuestionSchema = createPoemQuestionSchema.partial().extend({
  id: z.string().min(1),
})

export type UpdatePoemQuestionInput = z.infer<typeof updatePoemQuestionSchema>

export const deletePoemQuestionSchema = idSchema
export type DeletePoemQuestionInput = z.infer<typeof deletePoemQuestionSchema>

export const bulkDeletePoemQuestionsSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, "At least one ID is required"),
})

export type BulkDeletePoemQuestionsInput = z.infer<typeof bulkDeletePoemQuestionsSchema>

export const importPoemQuestionsSchema = z.object({
  items: z
    .array(createPoemQuestionSchema)
    .min(1, "At least one Poem Question is required"),
})

export type ImportPoemQuestionsInput = z.infer<typeof importPoemQuestionsSchema>
