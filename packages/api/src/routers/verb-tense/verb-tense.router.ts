import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createVerbTenseSchema,
  deleteVerbTenseSchema,
  getVerbTenseSchema,
  listVerbTenseSchema,
  updateVerbTenseSchema,
  bulkDeleteVerbTenseSchema,
  importVerbTenseSchema,
  verbTenseStatsSchema,
} from "./verb-tense.schema"
import {
  createVerbTense,
  deleteVerbTense,
  getVerbTenseById,
  listVerbTense,
  updateVerbTense,
  bulkDeleteVerbTense,
  importVerbTense,
  getVerbTenseStats,
  bulkToggleVerbTenseActive,
} from "./verb-tense.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const verbTenseRouter = createTRPCRouter({
  list: qRbac.read
    .input(listVerbTenseSchema)
    .query(({ ctx, input }) => listVerbTense(ctx.db, input)),

  stats: qRbac.read
    .input(verbTenseStatsSchema.optional())
    .query(({ ctx, input }) => getVerbTenseStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getVerbTenseSchema)
    .query(({ ctx, input }) => getVerbTenseById(ctx.db, input)),

  create: qRbac.create
    .input(createVerbTenseSchema)
    .mutation(({ ctx, input }) => createVerbTense(ctx.db, input, ctx.session?.user?.id)),

  update: qRbac.update
    .input(updateVerbTenseSchema)
    .mutation(({ ctx, input }) => updateVerbTense(ctx.db, input, ctx.session?.user?.id)),

  delete: qRbac.delete
    .input(deleteVerbTenseSchema)
    .mutation(({ ctx, input }) => deleteVerbTense(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteVerbTenseSchema)
    .mutation(({ ctx, input }) => bulkDeleteVerbTense(ctx.db, input)),

  import: qRbac.manage
    .input(importVerbTenseSchema)
    .mutation(({ ctx, input }) => importVerbTense(ctx.db, input, ctx.session?.user?.id)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleVerbTenseActive(ctx.db, input)),
})
