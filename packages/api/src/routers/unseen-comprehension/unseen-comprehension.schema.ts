import { z } from "zod"
import { idSchema, paginationSchema } from "../../schemas/common"
import { COMPREHENSION_ITEM_TYPES, QUESTION_DIFFICULTY } from "@workspace/utils"

export const unseenComprehensionQuestionTypeSchema = z.enum([
  COMPREHENSION_ITEM_TYPES.INFORMATION_TRANSFER,
  COMPREHENSION_ITEM_TYPES.SUMMARY,
  COMPREHENSION_ITEM_TYPES.TRUE_FALSE,
  COMPREHENSION_ITEM_TYPES.MATCHING,
  COMPREHENSION_ITEM_TYPES.SHORT_ANSWER,
  COMPREHENSION_ITEM_TYPES.FILL_IN_THE_GAP,
  COMPREHENSION_ITEM_TYPES.FILL_IN_THE_BLANKS,
  COMPREHENSION_ITEM_TYPES.FLOW_CHART,
  COMPREHENSION_ITEM_TYPES.MCQ,
])

export type UnseenComprehensionQuestionType = z.infer<typeof unseenComprehensionQuestionTypeSchema>

export const unseenComprehensionQuestionSchema = z.object({
  id: z.string().optional(),
  groupNumber: z.number().int().default(1),
  groupTitle: z.string().optional().nullable(),
  itemLabel: z.string().optional().nullable(),
  orderIndex: z.number().int().default(0),
  type: unseenComprehensionQuestionTypeSchema.default(COMPREHENSION_ITEM_TYPES.INFORMATION_TRANSFER),
  question: z.string().min(1, "Question text is required"),
  options: z.any().optional().nullable(),
  answer: z.string().optional().nullable(),
  answers: z.array(z.string()).optional().default([]),
  explanation: z.string().optional().nullable(),
  marks: z.number().default(1.0),
})

export type UnseenComprehensionQuestionInput = z.infer<typeof unseenComprehensionQuestionSchema>

export const listUnseenComprehensionsSchema = paginationSchema.extend({
  subjectId: z.string().optional(),
  chapterId: z.string().optional(),
  academicChapterId: z.string().optional(),
  subQuestionType: unseenComprehensionQuestionTypeSchema.optional(),
  board: z.string().optional(),
  difficulty: z.string().optional(),
  sort: z.string().optional(),
  page: z.number().int().min(1).optional(),
  query: z.string().optional(),
  isActive: z.boolean().optional(),
})

export type ListUnseenComprehensionsInput = z.infer<typeof listUnseenComprehensionsSchema>

export const unseenComprehensionStatsSchema = z.object({
  subjectId: z.string().optional(),
  chapterId: z.string().optional(),
  academicChapterId: z.string().optional(),
})

export type UnseenComprehensionStatsInput = z.infer<typeof unseenComprehensionStatsSchema>

export const getUnseenComprehensionSchema = idSchema
export type GetUnseenComprehensionInput = z.infer<typeof getUnseenComprehensionSchema>

export const createUnseenComprehensionSchema = z.object({
  subjectId: z.string().min(1, "Subject is required"),
  academicChapterId: z.string().optional().nullable(),
  chapterId: z.string().optional().nullable(),
  questionTypeId: z.string().optional().nullable(),
  title: z.string().optional().nullable(),
  passage: z.string().min(1, "Passage content is required"),
  instruction: z.string().optional().nullable(),
  source: z.string().optional().nullable(),
  reference: z.array(z.string()).optional().default([]),
  session: z.string().optional().nullable(),
  difficulty: z.string().default(QUESTION_DIFFICULTY.MEDIUM),
  totalMarks: z.number().optional().nullable(),
  isActive: z.boolean().default(true),
  questions: z.array(unseenComprehensionQuestionSchema).optional().default([]),
})

export type CreateUnseenComprehensionInput = z.infer<typeof createUnseenComprehensionSchema>

export const updateUnseenComprehensionSchema = createUnseenComprehensionSchema.partial().extend({
  id: z.string().min(1),
})

export type UpdateUnseenComprehensionInput = z.infer<typeof updateUnseenComprehensionSchema>

export const deleteUnseenComprehensionSchema = idSchema
export type DeleteUnseenComprehensionInput = z.infer<typeof deleteUnseenComprehensionSchema>

export const bulkDeleteUnseenComprehensionsSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, "At least one ID is required"),
})

export type BulkDeleteUnseenComprehensionsInput = z.infer<typeof bulkDeleteUnseenComprehensionsSchema>

export const toggleUnseenComprehensionActiveSchema = z.object({
  id: z.string().min(1),
  isActive: z.boolean(),
})

export type ToggleUnseenComprehensionActiveInput = z.infer<typeof toggleUnseenComprehensionActiveSchema>

export const importUnseenComprehensionsSchema = z.object({
  items: z.array(createUnseenComprehensionSchema).min(1, "At least one Unseen Comprehension is required"),
})

export type ImportUnseenComprehensionsInput = z.infer<typeof importUnseenComprehensionsSchema>
