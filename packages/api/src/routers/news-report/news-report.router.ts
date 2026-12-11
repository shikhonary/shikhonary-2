import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createNewsReportSchema,
  deleteNewsReportSchema,
  getNewsReportSchema,
  listNewsReportsSchema,
  updateNewsReportSchema,
  bulkDeleteNewsReportsSchema,
  importNewsReportsSchema,
  newsReportStatsSchema,
  newsReportBoardYearsSchema,
  toggleNewsReportActiveSchema,
  resolveNewsReportReportSchema,
  assignNewsReportReportSchema,
} from "./news-report.schema"
import {
  createNewsReport,
  deleteNewsReport,
  getNewsReportById,
  listNewsReports,
  updateNewsReport,
  bulkDeleteNewsReports,
  importNewsReports,
  getNewsReportStats,
  getBoardYears,
  toggleNewsReportActive,
  resolveNewsReportReport,
  assignNewsReportReport,
  bulkToggleNewsReportActive,
} from "./news-report.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const newsReportRouter = createTRPCRouter({
  list: qRbac.read
    .input(listNewsReportsSchema)
    .query(({ ctx, input }) => listNewsReports(ctx.db, input)),

  stats: qRbac.read
    .input(newsReportStatsSchema.optional())
    .query(({ ctx, input }) => getNewsReportStats(ctx.db, input ?? {})),

  boardYears: qRbac.read
    .input(newsReportBoardYearsSchema.optional())
    .query(({ ctx, input }) => getBoardYears(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getNewsReportSchema)
    .query(({ ctx, input }) => getNewsReportById(ctx.db, input)),

  create: qRbac.create
    .input(createNewsReportSchema)
    .mutation(({ ctx, input }) => createNewsReport(ctx.db, input)),

  update: qRbac.update
    .input(updateNewsReportSchema)
    .mutation(({ ctx, input }) => updateNewsReport(ctx.db, input)),

  delete: qRbac.delete
    .input(deleteNewsReportSchema)
    .mutation(({ ctx, input }) => deleteNewsReport(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteNewsReportsSchema)
    .mutation(({ ctx, input }) => bulkDeleteNewsReports(ctx.db, input)),

  toggleActive: qRbac.update
    .input(toggleNewsReportActiveSchema)
    .mutation(({ ctx, input }) => toggleNewsReportActive(ctx.db, input)),

  import: qRbac.manage
    .input(importNewsReportsSchema)
    .mutation(({ ctx, input }) => importNewsReports(ctx.db, input)),

  resolveReport: qRbac.report
    .input(resolveNewsReportReportSchema)
    .mutation(({ ctx, input }) =>
      resolveNewsReportReport(ctx.db, input, ctx.session?.user?.id)
    ),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleNewsReportActive(ctx.db, input)),

  assignReport: qRbac.report
    .input(assignNewsReportReportSchema)
    .mutation(({ ctx, input }) =>
      assignNewsReportReport(ctx.db, input, ctx.session?.user?.id)
    ),
})
