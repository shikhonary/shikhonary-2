import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createProseEssenceSchema,
  deleteProseEssenceSchema,
  getProseEssenceSchema,
  listProseEssenceSchema,
  updateProseEssenceSchema,
  bulkDeleteProseEssenceSchema,
  importProseEssenceSchema,
  proseEssenceStatsSchema,
} from "./prose-essence.schema"
import {
  createProseEssence,
  deleteProseEssence,
  getProseEssenceById,
  listProseEssence,
  updateProseEssence,
  bulkDeleteProseEssence,
  importProseEssence,
  getProseEssenceStats,
  bulkToggleProseEssenceActive,
} from "./prose-essence.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const proseEssenceRouter = createTRPCRouter({
  list: qRbac.read
    .input(listProseEssenceSchema)
    .query(({ ctx, input }) => listProseEssence(ctx.db, input)),

  stats: qRbac.read
    .input(proseEssenceStatsSchema.optional())
    .query(({ ctx, input }) => getProseEssenceStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getProseEssenceSchema)
    .query(({ ctx, input }) => getProseEssenceById(ctx.db, input)),

  create: qRbac.create
    .input(createProseEssenceSchema)
    .mutation(({ ctx, input }) => createProseEssence(ctx.db, input, ctx.session?.user?.id)),

  update: qRbac.update
    .input(updateProseEssenceSchema)
    .mutation(({ ctx, input }) => updateProseEssence(ctx.db, input, ctx.session?.user?.id)),

  delete: qRbac.delete
    .input(deleteProseEssenceSchema)
    .mutation(({ ctx, input }) => deleteProseEssence(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteProseEssenceSchema)
    .mutation(({ ctx, input }) => bulkDeleteProseEssence(ctx.db, input)),

  import: qRbac.manage
    .input(importProseEssenceSchema)
    .mutation(({ ctx, input }) => importProseEssence(ctx.db, input, ctx.session?.user?.id)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleProseEssenceActive(ctx.db, input)),
})
