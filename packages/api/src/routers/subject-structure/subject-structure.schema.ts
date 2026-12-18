import { z } from "zod"

const comprehensionTypeMarkRuleSchema = z.object({
  count: z.number().int().positive(),
  marksPerItem: z.number().positive(),
})

const questionTypeConfigSchema = z.object({
  questionTypeId: z.string().min(1),
  customLabel: z.string().optional().nullable(),
  mark: z.number().min(0),
  requiredCount: z.number().int().min(0),
  totalQuestions: z.number().int().min(0),
  selectionMode: z.enum(["SINGLE_WITH_ALT", "SINGLE_NO_ALT", "MULTIPLE"]).optional().nullable(),
  renderMethod: z.coerce.number().int().default(1).optional(),
  showSectionInstruction: z.boolean().default(true).optional(),
  position: z.number().int().default(0).optional(),
  markDistribution: z
    .record(z.string(), z.union([z.number(), comprehensionTypeMarkRuleSchema]))
    .optional()
    .nullable(),
})

export const saveSubjectStructureSchema = z.object({
  subjectId: z.string().min(1),
  sections: z.array(
    z.object({
      id: z.string().optional(),
      nameEn: z.string().optional().nullable(),
      nameBn: z.string().optional().nullable(),
      position: z.number().int().default(0),
      instructions: z.string().optional().nullable(),
      subSections: z.array(
        z.object({
          id: z.string().optional(),
          nameEn: z.string().optional().nullable(),
          nameBn: z.string().optional().nullable(),
          position: z.number().int().default(0),
          instructions: z.string().optional().nullable(),
          questionTypes: z.array(questionTypeConfigSchema),
        })
      ).default([]),
      questionTypes: z.array(questionTypeConfigSchema).default([]),
    })
  ),
})

export type SaveSubjectStructureInput = z.infer<typeof saveSubjectStructureSchema>
