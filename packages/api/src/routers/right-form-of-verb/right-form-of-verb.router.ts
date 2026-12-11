import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createRightFormOfVerbSchema,
  deleteRightFormOfVerbSchema,
  getRightFormOfVerbSchema,
  listRightFormOfVerbsSchema,
  updateRightFormOfVerbSchema,
  bulkDeleteRightFormOfVerbsSchema,
  importRightFormOfVerbsSchema,
  rightFormOfVerbsStatsSchema,
} from "./right-form-of-verb.schema"
import {
  createRightFormOfVerb,
  deleteRightFormOfVerb,
  getRightFormOfVerbById,
  listRightFormOfVerbs,
  updateRightFormOfVerb,
  bulkDeleteRightFormOfVerbs,
  importRightFormOfVerbs,
  getRightFormOfVerbsStats,
  bulkToggleRightFormOfVerbActive,
} from "./right-form-of-verb.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const rightFormOfVerbRouter = createTRPCRouter({
  list: qRbac.read
  .input(listRightFormOfVerbsSchema)
  .query(({ ctx, input }) => listRightFormOfVerbs(ctx.db, input)),

  stats: qRbac.read
    .input(rightFormOfVerbsStatsSchema.optional())
    .query(({ ctx, input }) => getRightFormOfVerbsStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getRightFormOfVerbSchema)
    .query(({ ctx, input }) => getRightFormOfVerbById(ctx.db, input)),

  create: qRbac.create
    .input(createRightFormOfVerbSchema)
    .mutation(({ ctx, input }) => createRightFormOfVerb(ctx.db, input)),

  update: qRbac.update
    .input(updateRightFormOfVerbSchema)
    .mutation(({ ctx, input }) => updateRightFormOfVerb(ctx.db, input)),

  delete: qRbac.delete
    .input(deleteRightFormOfVerbSchema)
    .mutation(({ ctx, input }) => deleteRightFormOfVerb(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteRightFormOfVerbsSchema)
    .mutation(({ ctx, input }) => bulkDeleteRightFormOfVerbs(ctx.db, input)),

  import: qRbac.manage
    .input(importRightFormOfVerbsSchema)
    .mutation(({ ctx, input }) => importRightFormOfVerbs(ctx.db, input)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleRightFormOfVerbActive(ctx.db, input)),
})
