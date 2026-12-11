import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createApplicationSchema,
  deleteApplicationSchema,
  getApplicationSchema,
  listApplicationsSchema,
  updateApplicationSchema,
  bulkDeleteApplicationsSchema,
  importApplicationsSchema,
  applicationStatsSchema,
  applicationBoardYearsSchema,
  toggleApplicationActiveSchema,
  resolveApplicationReportSchema,
  assignApplicationReportSchema,
} from "./application.schema"
import {
  createApplication,
  deleteApplication,
  getApplicationById,
  listApplications,
  updateApplication,
  bulkDeleteApplications,
  importApplications,
  getApplicationStats,
  getBoardYears,
  toggleApplicationActive,
  resolveApplicationReport,
  assignApplicationReport,
  bulkToggleApplicationActive,
} from "./application.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const applicationRouter = createTRPCRouter({
  list: qRbac.read
    .input(listApplicationsSchema)
    .query(({ ctx, input }) => listApplications(ctx.db, input)),

  stats: qRbac.read
    .input(applicationStatsSchema.optional())
    .query(({ ctx, input }) => getApplicationStats(ctx.db, input ?? {})),

  boardYears: qRbac.read
    .input(applicationBoardYearsSchema.optional())
    .query(({ ctx, input }) => getBoardYears(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getApplicationSchema)
    .query(({ ctx, input }) => getApplicationById(ctx.db, input)),

  create: qRbac.create
    .input(createApplicationSchema)
    .mutation(({ ctx, input }) => createApplication(ctx.db, input)),

  update: qRbac.update
    .input(updateApplicationSchema)
    .mutation(({ ctx, input }) => updateApplication(ctx.db, input)),

  delete: qRbac.delete
    .input(deleteApplicationSchema)
    .mutation(({ ctx, input }) => deleteApplication(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteApplicationsSchema)
    .mutation(({ ctx, input }) => bulkDeleteApplications(ctx.db, input)),

  toggleActive: qRbac.update
    .input(toggleApplicationActiveSchema)
    .mutation(({ ctx, input }) => toggleApplicationActive(ctx.db, input)),

  import: qRbac.manage
    .input(importApplicationsSchema)
    .mutation(({ ctx, input }) => importApplications(ctx.db, input)),

  resolveReport: qRbac.report
    .input(resolveApplicationReportSchema)
    .mutation(({ ctx, input }) =>
      resolveApplicationReport(ctx.db, input, ctx.session?.user?.id)
    ),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleApplicationActive(ctx.db, input)),

  assignReport: qRbac.report
    .input(assignApplicationReportSchema)
    .mutation(({ ctx, input }) =>
      assignApplicationReport(ctx.db, input, ctx.session?.user?.id)
    ),
})
