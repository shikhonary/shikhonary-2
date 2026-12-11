import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createEssaySchema,
  deleteEssaySchema,
  getEssaySchema,
  listEssaysSchema,
  updateEssaySchema,
  bulkDeleteEssaysSchema,
  importEssaysSchema,
  essayStatsSchema,
  essayBoardYearsSchema,
  toggleEssayActiveSchema,
  resolveEssayReportSchema,
  assignEssayReportSchema,
} from "./essay.schema"
import {
  createEssay,
  deleteEssay,
  getEssayById,
  listEssays,
  updateEssay,
  bulkDeleteEssays,
  importEssays,
  getEssayStats,
  getBoardYears,
  toggleEssayActive,
  resolveEssayReport,
  assignEssayReport,
  bulkToggleEssayActive,
} from "./essay.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const essayRouter = createTRPCRouter({
  list: qRbac.read
    .input(listEssaysSchema)
    .query(({ ctx, input }) => listEssays(ctx.db, input)),

  stats: qRbac.read
    .input(essayStatsSchema.optional())
    .query(({ ctx, input }) => getEssayStats(ctx.db, input ?? {})),

  boardYears: qRbac.read
    .input(essayBoardYearsSchema.optional())
    .query(({ ctx, input }) => getBoardYears(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getEssaySchema)
    .query(({ ctx, input }) => getEssayById(ctx.db, input)),

  create: qRbac.create
    .input(createEssaySchema)
    .mutation(({ ctx, input }) => createEssay(ctx.db, input)),

  update: qRbac.update
    .input(updateEssaySchema)
    .mutation(({ ctx, input }) => updateEssay(ctx.db, input)),

  delete: qRbac.delete
    .input(deleteEssaySchema)
    .mutation(({ ctx, input }) => deleteEssay(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteEssaysSchema)
    .mutation(({ ctx, input }) => bulkDeleteEssays(ctx.db, input)),

  toggleActive: qRbac.update
    .input(toggleEssayActiveSchema)
    .mutation(({ ctx, input }) => toggleEssayActive(ctx.db, input)),

  import: qRbac.manage
    .input(importEssaysSchema)
    .mutation(({ ctx, input }) => importEssays(ctx.db, input)),

  resolveReport: qRbac.report
    .input(resolveEssayReportSchema)
    .mutation(({ ctx, input }) =>
      resolveEssayReport(ctx.db, input, ctx.session?.user?.id)
    ),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleEssayActive(ctx.db, input)),

  assignReport: qRbac.report
    .input(assignEssayReportSchema)
    .mutation(({ ctx, input }) =>
      assignEssayReport(ctx.db, input, ctx.session?.user?.id)
    ),
})
