import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createSummarySchema,
  deleteSummarySchema,
  getSummarySchema,
  listSummariesSchema,
  updateSummarySchema,
  bulkDeleteSummariesSchema,
  importSummariesSchema,
  summaryStatsSchema,
  summaryBoardYearsSchema,
  toggleSummaryActiveSchema,
  resolveSummaryReportSchema,
  assignSummaryReportSchema,
} from "./summary.schema"
import {
  createSummary,
  deleteSummary,
  getSummaryById,
  listSummaries,
  updateSummary,
  bulkDeleteSummaries,
  importSummaries,
  getSummaryStats,
  getBoardYears,
  toggleSummaryActive,
  resolveSummaryReport,
  assignSummaryReport,
  bulkToggleSummaryActive,
} from "./summary.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const summaryRouter = createTRPCRouter({
  list: qRbac.read
    .input(listSummariesSchema)
    .query(({ ctx, input }) => listSummaries(ctx.db, input)),

  stats: qRbac.read
    .input(summaryStatsSchema.optional())
    .query(({ ctx, input }) => getSummaryStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getSummarySchema)
    .query(({ ctx, input }) => getSummaryById(ctx.db, input)),

  boardYears: qRbac.read
    .input(summaryBoardYearsSchema.optional())
    .query(({ ctx, input }) => getBoardYears(ctx.db, input ?? {})),

  create: qRbac.create
    .input(createSummarySchema)
    .mutation(({ ctx, input }) => createSummary(ctx.db, input)),

  update: qRbac.update
    .input(updateSummarySchema)
    .mutation(({ ctx, input }) => updateSummary(ctx.db, input)),

  delete: qRbac.delete
    .input(deleteSummarySchema)
    .mutation(({ ctx, input }) => deleteSummary(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteSummariesSchema)
    .mutation(({ ctx, input }) => bulkDeleteSummaries(ctx.db, input)),

  toggleActive: qRbac.update
    .input(toggleSummaryActiveSchema)
    .mutation(({ ctx, input }) => toggleSummaryActive(ctx.db, input)),

  import: qRbac.manage
    .input(importSummariesSchema)
    .mutation(({ ctx, input }) => importSummaries(ctx.db, input)),

  resolveReport: qRbac.report
    .input(resolveSummaryReportSchema)
    .mutation(({ ctx, input }) =>
      resolveSummaryReport(ctx.db, input, ctx.session?.user?.id)
    ),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleSummaryActive(ctx.db, input)),

  assignReport: qRbac.report
    .input(assignSummaryReportSchema)
    .mutation(({ ctx, input }) =>
      assignSummaryReport(ctx.db, input, ctx.session?.user?.id)
    ),
})
