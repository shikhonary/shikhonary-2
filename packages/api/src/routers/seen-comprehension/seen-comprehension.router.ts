import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import { z } from "zod"
import {
  createSeenComprehensionSchema,
  deleteSeenComprehensionSchema,
  getSeenComprehensionSchema,
  listSeenComprehensionsSchema,
  updateSeenComprehensionSchema,
  bulkDeleteSeenComprehensionsSchema,
  toggleSeenComprehensionActiveSchema,
  importSeenComprehensionsSchema,
  seenComprehensionStatsSchema,
} from "./seen-comprehension.schema"
import {
  createSeenComprehension,
  deleteSeenComprehension,
  getSeenComprehensionById,
  listSeenComprehensions,
  updateSeenComprehension,
  bulkDeleteSeenComprehensions,
  toggleSeenComprehensionActive,
  importSeenComprehensions,
  getSeenComprehensionStats,
  getBoardYears,
  bulkToggleSeenComprehensionActive,
} from "./seen-comprehension.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_CORE)

export const seenComprehensionRouter = createTRPCRouter({
  list: qRbac.read
    .input(listSeenComprehensionsSchema)
    .query(({ ctx, input }) => listSeenComprehensions(ctx.db, input, ctx)),

  stats: qRbac.read
    .input(seenComprehensionStatsSchema.optional())
    .query(({ ctx, input }) => getSeenComprehensionStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getSeenComprehensionSchema)
    .query(({ ctx, input }) => getSeenComprehensionById(ctx.db, input)),

  boardYears: qRbac.read
    .input(
      z.object({
        subjectId: z.string(),
        chapterId: z.string().optional(),
        academicChapterId: z.string().optional(),
        comprehensionType: z.string().optional(),
      })
    )
    .query(({ ctx, input }) => getBoardYears(ctx.db, input)),

  create: qRbac.create
    .input(createSeenComprehensionSchema)
    .mutation(({ ctx, input }) => createSeenComprehension(ctx.db, input, ctx)),

  update: qRbac.update
    .input(updateSeenComprehensionSchema)
    .mutation(({ ctx, input }) => updateSeenComprehension(ctx.db, input, ctx)),

  delete: qRbac.delete
    .input(deleteSeenComprehensionSchema)
    .mutation(({ ctx, input }) => deleteSeenComprehension(ctx.db, input, ctx)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteSeenComprehensionsSchema)
    .mutation(({ ctx, input }) => bulkDeleteSeenComprehensions(ctx.db, input, ctx)),

  toggleActive: qRbac.update
    .input(toggleSeenComprehensionActiveSchema)
    .mutation(({ ctx, input }) => toggleSeenComprehensionActive(ctx.db, input, ctx)),

  import: qRbac.manage
    .input(importSeenComprehensionsSchema)
    .mutation(({ ctx, input }) => importSeenComprehensions(ctx.db, input, ctx)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleSeenComprehensionActive(ctx.db, input)),
})
