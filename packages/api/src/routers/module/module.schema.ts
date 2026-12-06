import { z } from "zod"
import { idSchema, paginationSchema } from "../../schemas/common"

export const listModulesSchema = paginationSchema.extend({
  query: z.string().optional(),
  group: z.string().optional(),
  isActive: z.boolean().optional(),
})

export type ListModulesInput = z.infer<typeof listModulesSchema>

export const getModuleSchema = idSchema
export type GetModuleInput = z.infer<typeof getModuleSchema>

export const createModuleSchema = z.object({
  key: z.string().min(2).max(60),
  name: z.string().min(1).max(120),
  nameEn: z.string().max(120).optional(),
  description: z.string().max(500).optional(),
  group: z.string().min(1).max(80),
  sortOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
})

export type CreateModuleInput = z.infer<typeof createModuleSchema>

export const updateModuleSchema = z.object({
  id: z.string().min(1),
  key: z.string().min(2).max(60).optional(),
  name: z.string().min(1).max(120).optional(),
  nameEn: z.string().max(120).optional().nullable(),
  description: z.string().max(500).optional().nullable(),
  group: z.string().min(1).max(80).optional(),
  sortOrder: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
})

export type UpdateModuleInput = z.infer<typeof updateModuleSchema>

export const toggleModuleActiveSchema = z.object({
  id: z.string().min(1),
  isActive: z.boolean().optional(),
})

export type ToggleModuleActiveInput = z.infer<typeof toggleModuleActiveSchema>
export type DeleteModuleInput = z.infer<typeof idSchema>
export const deleteModuleSchema = idSchema
