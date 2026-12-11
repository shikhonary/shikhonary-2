import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createFillInTheBlanksWithCluesSchema,
  deleteFillInTheBlanksWithCluesSchema,
  getFillInTheBlanksWithCluesSchema,
  listFillInTheBlanksWithCluesSchema,
  updateFillInTheBlanksWithCluesSchema,
  bulkDeleteFillInTheBlanksWithCluesSchema,
  importFillInTheBlanksWithCluesSchema,
  fillInTheBlanksWithCluesStatsSchema,
} from "./fill-in-the-blanks-with-clues.schema"
import {
  createFillInTheBlanksWithClues,
  deleteFillInTheBlanksWithClues,
  getFillInTheBlanksWithCluesById,
  listFillInTheBlanksWithClues,
  updateFillInTheBlanksWithClues,
  bulkDeleteFillInTheBlanksWithClues,
  importFillInTheBlanksWithClues,
  getFillInTheBlanksWithCluesStats,
  bulkToggleFillInTheBlanksWithCluesActive,
} from "./fill-in-the-blanks-with-clues.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const fillInTheBlanksWithCluesRouter = createTRPCRouter({
  list: qRbac.read
    .input(listFillInTheBlanksWithCluesSchema)
    .query(({ ctx, input }) => listFillInTheBlanksWithClues(ctx.db, input)),

  stats: qRbac.read
    .input(fillInTheBlanksWithCluesStatsSchema.optional())
    .query(({ ctx, input }) => getFillInTheBlanksWithCluesStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getFillInTheBlanksWithCluesSchema)
    .query(({ ctx, input }) => getFillInTheBlanksWithCluesById(ctx.db, input)),

  create: qRbac.create
    .input(createFillInTheBlanksWithCluesSchema)
    .mutation(({ ctx, input }) => createFillInTheBlanksWithClues(ctx.db, input)),

  update: qRbac.update
    .input(updateFillInTheBlanksWithCluesSchema)
    .mutation(({ ctx, input }) => updateFillInTheBlanksWithClues(ctx.db, input)),

  delete: qRbac.delete
    .input(deleteFillInTheBlanksWithCluesSchema)
    .mutation(({ ctx, input }) => deleteFillInTheBlanksWithClues(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteFillInTheBlanksWithCluesSchema)
    .mutation(({ ctx, input }) => bulkDeleteFillInTheBlanksWithClues(ctx.db, input)),

  import: qRbac.manage
    .input(importFillInTheBlanksWithCluesSchema)
    .mutation(({ ctx, input }) => importFillInTheBlanksWithClues(ctx.db, input)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleFillInTheBlanksWithCluesActive(ctx.db, input)),
})
