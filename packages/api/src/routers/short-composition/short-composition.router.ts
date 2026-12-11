import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createShortCompositionSchema,
  deleteShortCompositionSchema,
  getShortCompositionSchema,
  listShortCompositionSchema,
  updateShortCompositionSchema,
  bulkDeleteShortCompositionSchema,
  importShortCompositionSchema,
  shortCompositionStatsSchema,
} from "./short-composition.schema"
import {
  createShortComposition,
  deleteShortComposition,
  getShortCompositionById,
  listShortCompositions,
  updateShortComposition,
  bulkDeleteShortCompositions,
  bulkImportShortCompositions,
  getShortCompositionStats,
  bulkToggleShortCompositionActive,
} from "./short-composition.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const shortCompositionRouter = createTRPCRouter({
  list: qRbac.read
    .input(listShortCompositionSchema)
    .query(({ ctx, input }) => listShortCompositions(ctx.db, input)),

  stats: qRbac.read
    .input(shortCompositionStatsSchema.optional())
    .query(({ ctx, input }) => getShortCompositionStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getShortCompositionSchema)
    .query(({ ctx, input }) => getShortCompositionById(ctx.db, input)),

  create: qRbac.create
    .input(createShortCompositionSchema)
    .mutation(({ ctx, input }) => createShortComposition(ctx.db, input, ctx.session?.user?.id)),

  update: qRbac.update
    .input(updateShortCompositionSchema)
    .mutation(({ ctx, input }) => updateShortComposition(ctx.db, input, ctx.session?.user?.id)),

  delete: qRbac.delete
    .input(deleteShortCompositionSchema)
    .mutation(({ ctx, input }) => deleteShortComposition(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteShortCompositionSchema)
    .mutation(({ ctx, input }) => bulkDeleteShortCompositions(ctx.db, input)),

  import: qRbac.manage
    .input(importShortCompositionSchema)
    .mutation(({ ctx, input }) => bulkImportShortCompositions(ctx.db, input, ctx.session?.user?.id)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleShortCompositionActive(ctx.db, input)),
})
