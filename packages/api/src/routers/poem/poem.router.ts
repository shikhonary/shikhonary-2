import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createPoemSchema,
  deletePoemSchema,
  getPoemSchema,
  listPoemsSchema,
  updatePoemSchema,
  bulkDeletePoemsSchema,
  importPoemsSchema,
  poemStatsSchema,
} from "./poem.schema"
import {
  createPoem,
  deletePoem,
  getPoemById,
  listPoems,
  updatePoem,
  bulkDeletePoems,
  importPoems,
  getPoemStats,
  bulkTogglePoemActive,
} from "./poem.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const poemRouter = createTRPCRouter({
  list: qRbac.read
    .input(listPoemsSchema)
    .query(({ ctx, input }) => listPoems(ctx.db, input)),

  stats: qRbac.read
    .input(poemStatsSchema.optional())
    .query(({ ctx, input }) => getPoemStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getPoemSchema)
    .query(({ ctx, input }) => getPoemById(ctx.db, input)),

  create: qRbac.create
    .input(createPoemSchema)
    .mutation(({ ctx, input }) => createPoem(ctx.db, input)),

  update: qRbac.update
    .input(updatePoemSchema)
    .mutation(({ ctx, input }) => updatePoem(ctx.db, input)),

  delete: qRbac.delete
    .input(deletePoemSchema)
    .mutation(({ ctx, input }) => deletePoem(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeletePoemsSchema)
    .mutation(({ ctx, input }) => bulkDeletePoems(ctx.db, input)),

  import: qRbac.manage
    .input(importPoemsSchema)
    .mutation(({ ctx, input }) => importPoems(ctx.db, input)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkTogglePoemActive(ctx.db, input)),
})
