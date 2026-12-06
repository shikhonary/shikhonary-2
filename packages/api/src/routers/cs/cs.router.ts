import { z } from "zod"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createCsSchema,
  deleteCsSchema,
  getCsSchema,
  listCsSchema,
  updateCsSchema,
  bulkDeleteCsSchema,
  toggleCsActiveSchema,
  bulkToggleCsActiveSchema,
  importCsSchema,
  csStatsSchema,
  resolveCsReportSchema,
  assignCsReportSchema,
} from "./cs.schema"
import {
  createCs,
  deleteCs,
  getCsById,
  listCs,
  updateCs,
  bulkDeleteCs,
  toggleCsActive,
  bulkToggleCsActive,
  importCs,
  getCsStats,
  getBoardYears,
  resolveCsReport,
  assignCsReport,
} from "./cs.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_CORE)

export const csRouter = createTRPCRouter({
  list: qRbac.read
    .input(listCsSchema)
    .query(({ ctx, input }) => listCs(ctx.db, input)),

  boardYears: qRbac.read
    .input(
      z.object({
        subjectId: z.string().optional(),
        chapterId: z.string().optional(),
      }).optional()
    )
    .query(({ ctx, input }) => getBoardYears(ctx.db, input ?? {})),

  stats: qRbac.read
    .input(csStatsSchema.optional())
    .query(({ ctx, input }) => getCsStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getCsSchema)
    .query(({ ctx, input }) => getCsById(ctx.db, input)),

  create: qRbac.create
    .input(createCsSchema)
    .mutation(({ ctx, input }) => createCs(ctx.db, input)),

  update: qRbac.update
    .input(updateCsSchema)
    .mutation(({ ctx, input }) => updateCs(ctx.db, input)),

  delete: qRbac.delete
    .input(deleteCsSchema)
    .mutation(({ ctx, input }) => deleteCs(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteCsSchema)
    .mutation(({ ctx, input }) => bulkDeleteCs(ctx.db, input)),

  toggleActive: qRbac.update
    .input(toggleCsActiveSchema)
    .mutation(({ ctx, input }) => toggleCsActive(ctx.db, input)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleCsActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleCsActive(ctx.db, input)),

  import: qRbac.manage
    .input(importCsSchema)
    .mutation(({ ctx, input }) => importCs(ctx.db, input)),

  resolveReport: qRbac.report
    .input(resolveCsReportSchema)
    .mutation(({ ctx, input }) =>
      resolveCsReport(ctx.db, input, ctx.session?.user?.id)
    ),

  assignReport: qRbac.report
    .input(assignCsReportSchema)
    .mutation(({ ctx, input }) =>
      assignCsReport(ctx.db, input, ctx.session?.user?.id)
    ),
})
