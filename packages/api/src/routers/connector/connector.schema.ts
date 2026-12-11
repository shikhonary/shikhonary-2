import { z } from "zod"
import { idSchema, paginationSchema } from "../../schemas/common"
import { QUESTION_DIFFICULTY } from "@workspace/utils"

export const listConnectorsSchema = paginationSchema.extend({
  subjectId: z.string().optional(),
  chapterId: z.string().optional(),
  difficulty: z.string().optional(),
  isActive: z.union([z.boolean(), z.string()]).optional(),
  sort: z.string().optional(),
  page: z.number().int().min(1).optional(),
  query: z.string().optional(),
})

export type ListConnectorsInput = z.infer<typeof listConnectorsSchema>

export const connectorsStatsSchema = z.object({
  subjectId: z.string().optional(),
  chapterId: z.string().optional(),
})

export type ConnectorsStatsInput = z.infer<typeof connectorsStatsSchema>

export const getConnectorSchema = idSchema
export type GetConnectorInput = z.infer<typeof getConnectorSchema>

export const createConnectorSchema = z.object({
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

export type CreateConnectorInput = z.infer<typeof createConnectorSchema>

export const updateConnectorSchema = createConnectorSchema.partial().extend({
  id: z.string().min(1),
})

export type UpdateConnectorInput = z.infer<typeof updateConnectorSchema>

export const deleteConnectorSchema = idSchema
export type DeleteConnectorInput = z.infer<typeof deleteConnectorSchema>

export const bulkDeleteConnectorsSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, "At least one ID is required"),
})

export type BulkDeleteConnectorsInput = z.infer<typeof bulkDeleteConnectorsSchema>

export const importConnectorsSchema = z.object({
  items: z.array(createConnectorSchema).min(1, "At least one Connector item is required"),
})

export type ImportConnectorsInput = z.infer<typeof importConnectorsSchema>
