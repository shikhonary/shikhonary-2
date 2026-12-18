import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import { z } from "zod"
import {
  createMcqSchema,
  deleteMcqSchema,
  getMcqSchema,
  listMcqsSchema,
  updateMcqSchema,
  bulkDeleteMcqsSchema,
  toggleMcqActiveSchema,
  bulkToggleMcqsActiveSchema,
  bulkUpdateMcqsSourceSchema,
  importMcqsSchema,
  mcqStatsSchema,
  resolveMcqReportSchema,
  assignMcqReportSchema,
} from "./mcq.schema"
import {
  createMcq,
  deleteMcq,
  getMcqById,
  listMcqs,
  updateMcq,
  bulkDeleteMcqs,
  toggleMcqActive,
  bulkToggleMcqsActive,
  bulkUpdateMcqsSource,
  importMcqs,
  getMcqStats,
  getBoardYears,
  resolveMcqReport,
  assignMcqReport,
} from "./mcq.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_CORE)

export const mcqRouter = createTRPCRouter({
  list: qRbac.read
    .input(listMcqsSchema)
    .query(({ ctx, input }) => listMcqs(ctx.db, input)),

  stats: qRbac.read
    .input(mcqStatsSchema.optional())
    .query(({ ctx, input }) => getMcqStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getMcqSchema)
    .query(({ ctx, input }) => getMcqById(ctx.db, input)),

  boardYears: qRbac.read
    .input(
      z
        .object({
          subjectId: z.string().optional(),
          chapterId: z.string().optional(),
        })
        .optional()
    )
    .query(({ ctx, input }) => getBoardYears(ctx.db, input ?? {})),

  create: qRbac.create
    .input(createMcqSchema)
    .mutation(({ ctx, input }) => createMcq(ctx.db, input)),

  update: qRbac.update
    .input(updateMcqSchema)
    .mutation(({ ctx, input }) => updateMcq(ctx.db, input)),

  delete: qRbac.delete
    .input(deleteMcqSchema)
    .mutation(({ ctx, input }) => deleteMcq(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteMcqsSchema)
    .mutation(({ ctx, input }) => bulkDeleteMcqs(ctx.db, input)),

  toggleActive: qRbac.update
    .input(toggleMcqActiveSchema)
    .mutation(({ ctx, input }) => toggleMcqActive(ctx.db, input)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleMcqsActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleMcqsActive(ctx.db, input)),

  bulkUpdateSource: qRbac.update
    .input(bulkUpdateMcqsSourceSchema)
    .mutation(({ ctx, input }) => bulkUpdateMcqsSource(ctx.db, input)),

  import: qRbac.manage
    .input(importMcqsSchema)
    .mutation(({ ctx, input }) => importMcqs(ctx.db, input)),

  resolveReport: qRbac.report
    .input(resolveMcqReportSchema)
    .mutation(({ ctx, input }) =>
      resolveMcqReport(ctx.db, input, ctx.session?.user?.id)
    ),

  assignReport: qRbac.report
    .input(assignMcqReportSchema)
    .mutation(({ ctx, input }) =>
      assignMcqReport(ctx.db, input, ctx.session?.user?.id)
    ),
})
