import { z } from "zod"
import { idSchema, paginationSchema } from "../../schemas/common"
import { QUESTION_DIFFICULTY } from "@workspace/utils"

export const listSuffixPrefixesSchema = paginationSchema.extend({
  subjectId: z.string().optional(),
  chapterId: z.string().optional(),
  difficulty: z.string().optional(),
  isActive: z.union([z.boolean(), z.string()]).optional(),
  sort: z.string().optional(),
  page: z.number().int().min(1).optional(),
  query: z.string().optional(),
})

export type ListSuffixPrefixesInput = z.infer<typeof listSuffixPrefixesSchema>

export const suffixPrefixesStatsSchema = z.object({
  subjectId: z.string().optional(),
  chapterId: z.string().optional(),
})

export type SuffixPrefixesStatsInput = z.infer<typeof suffixPrefixesStatsSchema>

export const getSuffixPrefixSchema = idSchema
export type GetSuffixPrefixInput = z.infer<typeof getSuffixPrefixSchema>

export const createSuffixPrefixSchema = z.object({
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

export type CreateSuffixPrefixInput = z.infer<typeof createSuffixPrefixSchema>

export const updateSuffixPrefixSchema = createSuffixPrefixSchema.partial().extend({
  id: z.string().min(1),
})

export type UpdateSuffixPrefixInput = z.infer<typeof updateSuffixPrefixSchema>

export const deleteSuffixPrefixSchema = idSchema
export type DeleteSuffixPrefixInput = z.infer<typeof deleteSuffixPrefixSchema>

export const bulkDeleteSuffixPrefixesSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, "At least one ID is required"),
})

export type BulkDeleteSuffixPrefixesInput = z.infer<typeof bulkDeleteSuffixPrefixesSchema>

export const importSuffixPrefixesSchema = z.object({
  items: z.array(createSuffixPrefixSchema).min(1, "At least one Suffix & Prefix item is required"),
})

export type ImportSuffixPrefixesInput = z.infer<typeof importSuffixPrefixesSchema>
