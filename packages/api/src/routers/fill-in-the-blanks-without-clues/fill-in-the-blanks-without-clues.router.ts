import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createFillInTheBlanksWithoutCluesSchema,
  deleteFillInTheBlanksWithoutCluesSchema,
  getFillInTheBlanksWithoutCluesSchema,
  listFillInTheBlanksWithoutCluesSchema,
  updateFillInTheBlanksWithoutCluesSchema,
  bulkDeleteFillInTheBlanksWithoutCluesSchema,
  importFillInTheBlanksWithoutCluesSchema,
  fillInTheBlanksWithoutCluesStatsSchema,
} from "./fill-in-the-blanks-without-clues.schema"
import {
  createFillInTheBlanksWithoutClues,
  deleteFillInTheBlanksWithoutClues,
  getFillInTheBlanksWithoutCluesById,
  listFillInTheBlanksWithoutClues,
  updateFillInTheBlanksWithoutClues,
  bulkDeleteFillInTheBlanksWithoutClues,
  importFillInTheBlanksWithoutClues,
  getFillInTheBlanksWithoutCluesStats,
  bulkToggleFillInTheBlanksWithoutCluesActive,
} from "./fill-in-the-blanks-without-clues.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const fillInTheBlanksWithoutCluesRouter = createTRPCRouter({
  list: qRbac.read
    .input(listFillInTheBlanksWithoutCluesSchema)
    .query(({ ctx, input }) => listFillInTheBlanksWithoutClues(ctx.db, input)),

  stats: qRbac.read
    .input(fillInTheBlanksWithoutCluesStatsSchema.optional())
    .query(({ ctx, input }) => getFillInTheBlanksWithoutCluesStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getFillInTheBlanksWithoutCluesSchema)
    .query(({ ctx, input }) => getFillInTheBlanksWithoutCluesById(ctx.db, input)),

  create: qRbac.create
    .input(createFillInTheBlanksWithoutCluesSchema)
    .mutation(({ ctx, input }) => createFillInTheBlanksWithoutClues(ctx.db, input, ctx.session?.user?.id)),

  update: qRbac.update
    .input(updateFillInTheBlanksWithoutCluesSchema)
    .mutation(({ ctx, input }) => updateFillInTheBlanksWithoutClues(ctx.db, input, ctx.session?.user?.id)),

  delete: qRbac.delete
    .input(deleteFillInTheBlanksWithoutCluesSchema)
    .mutation(({ ctx, input }) => deleteFillInTheBlanksWithoutClues(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteFillInTheBlanksWithoutCluesSchema)
    .mutation(({ ctx, input }) => bulkDeleteFillInTheBlanksWithoutClues(ctx.db, input)),

  import: qRbac.manage
    .input(importFillInTheBlanksWithoutCluesSchema)
    .mutation(({ ctx, input }) => importFillInTheBlanksWithoutClues(ctx.db, input, ctx.session?.user?.id)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleFillInTheBlanksWithoutCluesActive(ctx.db, input)),
})
