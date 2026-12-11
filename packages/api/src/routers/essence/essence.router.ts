import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createEssenceSchema,
  deleteEssenceSchema,
  getEssenceSchema,
  listEssencesSchema,
  updateEssenceSchema,
  bulkDeleteEssencesSchema,
  importEssencesSchema,
  essenceStatsSchema,
  essenceBoardYearsSchema,
  toggleEssenceActiveSchema,
  resolveEssenceReportSchema,
  assignEssenceReportSchema,
} from "./essence.schema"
import {
  createEssence,
  deleteEssence,
  getEssenceById,
  listEssences,
  updateEssence,
  bulkDeleteEssences,
  importEssences,
  getEssenceStats,
  getBoardYears,
  toggleEssenceActive,
  resolveEssenceReport,
  assignEssenceReport,
  bulkToggleEssenceActive,
} from "./essence.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const essenceRouter = createTRPCRouter({
  list: qRbac.read
    .input(listEssencesSchema)
    .query(({ ctx, input }) => listEssences(ctx.db, input)),

  stats: qRbac.read
    .input(essenceStatsSchema.optional())
    .query(({ ctx, input }) => getEssenceStats(ctx.db, input ?? {})),

  boardYears: qRbac.read
    .input(essenceBoardYearsSchema.optional())
    .query(({ ctx, input }) => getBoardYears(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getEssenceSchema)
    .query(({ ctx, input }) => getEssenceById(ctx.db, input)),

  create: qRbac.create
    .input(createEssenceSchema)
    .mutation(({ ctx, input }) => createEssence(ctx.db, input)),

  update: qRbac.update
    .input(updateEssenceSchema)
    .mutation(({ ctx, input }) => updateEssence(ctx.db, input)),

  delete: qRbac.delete
    .input(deleteEssenceSchema)
    .mutation(({ ctx, input }) => deleteEssence(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteEssencesSchema)
    .mutation(({ ctx, input }) => bulkDeleteEssences(ctx.db, input)),

  toggleActive: qRbac.update
    .input(toggleEssenceActiveSchema)
    .mutation(({ ctx, input }) => toggleEssenceActive(ctx.db, input)),

  resolveReport: qRbac.report
    .input(resolveEssenceReportSchema)
    .mutation(({ ctx, input }) => resolveEssenceReport(ctx.db, input, ctx.session?.user?.id)),

  assignReport: qRbac.report
    .input(assignEssenceReportSchema)
    .mutation(({ ctx, input }) => assignEssenceReport(ctx.db, input, ctx.session?.user?.id)),

  import: qRbac.manage
    .input(importEssencesSchema)
    .mutation(({ ctx, input }) => importEssences(ctx.db, input)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleEssenceActive(ctx.db, input)),
})
