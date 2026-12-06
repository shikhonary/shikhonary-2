import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import { z } from "zod"
import {
  createCqSchema,
  deleteCqSchema,
  getCqSchema,
  listCqsSchema,
  updateCqSchema,
  bulkDeleteCqsSchema,
  toggleCqActiveSchema,
  bulkToggleCqsActiveSchema,
  importCqsSchema,
  cqStatsSchema,
  resolveCqReportSchema,
  assignCqReportSchema,
} from "./cq.schema"
import {
  createCq,
  deleteCq,
  getCqById,
  listCqs,
  updateCq,
  bulkDeleteCqs,
  toggleCqActive,
  bulkToggleCqsActive,
  importCqs,
  getCqStats,
  getBoardYears,
  resolveCqReport,
  assignCqReport,
} from "./cq.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_CORE)

export const cqRouter = createTRPCRouter({
  list: qRbac.read
    .input(listCqsSchema)
    .query(({ ctx, input }) => listCqs(ctx.db, input)),

  stats: qRbac.read
    .input(cqStatsSchema.optional())
    .query(({ ctx, input }) => getCqStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getCqSchema)
    .query(({ ctx, input }) => getCqById(ctx.db, input)),

  boardYears: qRbac.read
    .input(
      z.object({
        subjectId: z.string().optional(),
        chapterId: z.string().optional(),
      }).optional()
    )
    .query(({ ctx, input }) => getBoardYears(ctx.db, input ?? {})),

  create: qRbac.create
    .input(createCqSchema)
    .mutation(({ ctx, input }) => createCq(ctx.db, input)),

  update: qRbac.update
    .input(updateCqSchema)
    .mutation(({ ctx, input }) => updateCq(ctx.db, input)),

  delete: qRbac.delete
    .input(deleteCqSchema)
    .mutation(({ ctx, input }) => deleteCq(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteCqsSchema)
    .mutation(({ ctx, input }) => bulkDeleteCqs(ctx.db, input)),

  toggleActive: qRbac.update
    .input(toggleCqActiveSchema)
    .mutation(({ ctx, input }) => toggleCqActive(ctx.db, input)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleCqsActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleCqsActive(ctx.db, input)),

  import: qRbac.manage
    .input(importCqsSchema)
    .mutation(({ ctx, input }) => importCqs(ctx.db, input)),

  resolveReport: qRbac.report
    .input(resolveCqReportSchema)
    .mutation(({ ctx, input }) =>
      resolveCqReport(ctx.db, input, ctx.session?.user?.id)
    ),

  assignReport: qRbac.report
    .input(assignCqReportSchema)
    .mutation(({ ctx, input }) =>
      assignCqReport(ctx.db, input, ctx.session?.user?.id)
    ),
})
