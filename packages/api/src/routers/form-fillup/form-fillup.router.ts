import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createFormFillupSchema,
  deleteFormFillupSchema,
  getFormFillupSchema,
  listFormFillupSchema,
  updateFormFillupSchema,
  bulkDeleteFormFillupSchema,
  importFormFillupSchema,
  formFillupStatsSchema,
} from "./form-fillup.schema"
import {
  createFormFillup,
  deleteFormFillup,
  getFormFillupById,
  listFormFillup,
  updateFormFillup,
  bulkDeleteFormFillup,
  importFormFillup,
  getFormFillupStats,
  bulkToggleFormFillupActive,
} from "./form-fillup.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const formFillupRouter = createTRPCRouter({
  list: qRbac.read
    .input(listFormFillupSchema)
    .query(({ ctx, input }) => listFormFillup(ctx.db, input)),

  stats: qRbac.read
    .input(formFillupStatsSchema.optional())
    .query(({ ctx, input }) => getFormFillupStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getFormFillupSchema)
    .query(({ ctx, input }) => getFormFillupById(ctx.db, input)),

  create: qRbac.create
    .input(createFormFillupSchema)
    .mutation(({ ctx, input }) => createFormFillup(ctx.db, input, ctx.session?.user?.id)),

  update: qRbac.update
    .input(updateFormFillupSchema)
    .mutation(({ ctx, input }) => updateFormFillup(ctx.db, input, ctx.session?.user?.id)),

  delete: qRbac.delete
    .input(deleteFormFillupSchema)
    .mutation(({ ctx, input }) => deleteFormFillup(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteFormFillupSchema)
    .mutation(({ ctx, input }) => bulkDeleteFormFillup(ctx.db, input)),

  import: qRbac.manage
    .input(importFormFillupSchema)
    .mutation(({ ctx, input }) => importFormFillup(ctx.db, input, ctx.session?.user?.id)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleFormFillupActive(ctx.db, input)),
})

export const formFillingRouter = formFillupRouter
