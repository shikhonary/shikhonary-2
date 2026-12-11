import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createPoemEssenceSchema,
  deletePoemEssenceSchema,
  getPoemEssenceSchema,
  listPoemEssenceSchema,
  updatePoemEssenceSchema,
  bulkDeletePoemEssenceSchema,
  importPoemEssenceSchema,
  poemEssenceStatsSchema,
} from "./poem-essence.schema"
import {
  createPoemEssence,
  deletePoemEssence,
  getPoemEssenceById,
  listPoemEssence,
  updatePoemEssence,
  bulkDeletePoemEssence,
  importPoemEssence,
  getPoemEssenceStats,
  bulkTogglePoemEssenceActive,
} from "./poem-essence.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const poemEssenceRouter = createTRPCRouter({
  list: qRbac.read
    .input(listPoemEssenceSchema)
    .query(({ ctx, input }) => listPoemEssence(ctx.db, input)),

  stats: qRbac.read
    .input(poemEssenceStatsSchema.optional())
    .query(({ ctx, input }) => getPoemEssenceStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getPoemEssenceSchema)
    .query(({ ctx, input }) => getPoemEssenceById(ctx.db, input)),

  create: qRbac.create
    .input(createPoemEssenceSchema)
    .mutation(({ ctx, input }) => createPoemEssence(ctx.db, input, ctx.session?.user?.id)),

  update: qRbac.update
    .input(updatePoemEssenceSchema)
    .mutation(({ ctx, input }) => updatePoemEssence(ctx.db, input, ctx.session?.user?.id)),

  delete: qRbac.delete
    .input(deletePoemEssenceSchema)
    .mutation(({ ctx, input }) => deletePoemEssence(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeletePoemEssenceSchema)
    .mutation(({ ctx, input }) => bulkDeletePoemEssence(ctx.db, input)),

  import: qRbac.manage
    .input(importPoemEssenceSchema)
    .mutation(({ ctx, input }) => importPoemEssence(ctx.db, input, ctx.session?.user?.id)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkTogglePoemEssenceActive(ctx.db, input)),
})
