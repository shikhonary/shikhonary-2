import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createAppropriatePrepositionSchema,
  deleteAppropriatePrepositionSchema,
  getAppropriatePrepositionSchema,
  listAppropriatePrepositionsSchema,
  updateAppropriatePrepositionSchema,
  bulkDeleteAppropriatePrepositionsSchema,
  importAppropriatePrepositionsSchema,
  appropriatePrepositionsStatsSchema,
} from "./appropriate-preposition.schema"
import {
  createAppropriatePreposition,
  deleteAppropriatePreposition,
  getAppropriatePrepositionById,
  listAppropriatePrepositions,
  updateAppropriatePreposition,
  bulkDeleteAppropriatePrepositions,
  importAppropriatePrepositions,
  getAppropriatePrepositionsStats,
  bulkToggleAppropriatePrepositionActive,
} from "./appropriate-preposition.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const appropriatePrepositionRouter = createTRPCRouter({
  list: qRbac.read
    .input(listAppropriatePrepositionsSchema)
    .query(({ ctx, input }) => listAppropriatePrepositions(ctx.db, input)),

  stats: qRbac.read
    .input(appropriatePrepositionsStatsSchema.optional())
    .query(({ ctx, input }) => getAppropriatePrepositionsStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getAppropriatePrepositionSchema)
    .query(({ ctx, input }) => getAppropriatePrepositionById(ctx.db, input)),

  create: qRbac.create
    .input(createAppropriatePrepositionSchema)
    .mutation(({ ctx, input }) => createAppropriatePreposition(ctx.db, input)),

  update: qRbac.update
    .input(updateAppropriatePrepositionSchema)
    .mutation(({ ctx, input }) => updateAppropriatePreposition(ctx.db, input)),

  delete: qRbac.delete
    .input(deleteAppropriatePrepositionSchema)
    .mutation(({ ctx, input }) => deleteAppropriatePreposition(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteAppropriatePrepositionsSchema)
    .mutation(({ ctx, input }) => bulkDeleteAppropriatePrepositions(ctx.db, input)),

  import: qRbac.manage
    .input(importAppropriatePrepositionsSchema)
    .mutation(({ ctx, input }) => importAppropriatePrepositions(ctx.db, input)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleAppropriatePrepositionActive(ctx.db, input)),
})
