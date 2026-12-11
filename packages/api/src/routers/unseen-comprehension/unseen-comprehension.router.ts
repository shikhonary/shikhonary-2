import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import { z } from "zod"
import {
  createUnseenComprehensionSchema,
  deleteUnseenComprehensionSchema,
  getUnseenComprehensionSchema,
  listUnseenComprehensionsSchema,
  updateUnseenComprehensionSchema,
  bulkDeleteUnseenComprehensionsSchema,
  toggleUnseenComprehensionActiveSchema,
  importUnseenComprehensionsSchema,
  unseenComprehensionStatsSchema,
} from "./unseen-comprehension.schema"
import {
  createUnseenComprehension,
  deleteUnseenComprehension,
  getUnseenComprehensionById,
  listUnseenComprehensions,
  updateUnseenComprehension,
  bulkDeleteUnseenComprehensions,
  toggleUnseenComprehensionActive,
  importUnseenComprehensions,
  getUnseenComprehensionStats,
  getUnseenBoardYears,
  bulkToggleUnseenComprehensionActive,
} from "./unseen-comprehension.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_CORE)

export const unseenComprehensionRouter = createTRPCRouter({
  list: qRbac.read
    .input(listUnseenComprehensionsSchema)
    .query(({ ctx, input }) => listUnseenComprehensions(ctx.db, input, ctx)),

  stats: qRbac.read
    .input(unseenComprehensionStatsSchema.optional())
    .query(({ ctx, input }) => getUnseenComprehensionStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getUnseenComprehensionSchema)
    .query(({ ctx, input }) => getUnseenComprehensionById(ctx.db, input)),

  boardYears: qRbac.read
    .input(
      z.object({
        subjectId: z.string(),
        chapterId: z.string().optional(),
        academicChapterId: z.string().optional(),
      })
    )
    .query(({ ctx, input }) => getUnseenBoardYears(ctx.db, input)),

  create: qRbac.create
    .input(createUnseenComprehensionSchema)
    .mutation(({ ctx, input }) => createUnseenComprehension(ctx.db, input, ctx)),

  update: qRbac.update
    .input(updateUnseenComprehensionSchema)
    .mutation(({ ctx, input }) => updateUnseenComprehension(ctx.db, input, ctx)),

  delete: qRbac.delete
    .input(deleteUnseenComprehensionSchema)
    .mutation(({ ctx, input }) => deleteUnseenComprehension(ctx.db, input, ctx)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteUnseenComprehensionsSchema)
    .mutation(({ ctx, input }) => bulkDeleteUnseenComprehensions(ctx.db, input, ctx)),

  toggleActive: qRbac.update
    .input(toggleUnseenComprehensionActiveSchema)
    .mutation(({ ctx, input }) => toggleUnseenComprehensionActive(ctx.db, input, ctx)),

  import: qRbac.manage
    .input(importUnseenComprehensionsSchema)
    .mutation(({ ctx, input }) => importUnseenComprehensions(ctx.db, input, ctx)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleUnseenComprehensionActive(ctx.db, input)),
})
