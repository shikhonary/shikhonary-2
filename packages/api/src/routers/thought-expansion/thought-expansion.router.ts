import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createThoughtExpansionSchema,
  deleteThoughtExpansionSchema,
  getThoughtExpansionSchema,
  listThoughtExpansionsSchema,
  updateThoughtExpansionSchema,
  bulkDeleteThoughtExpansionsSchema,
  importThoughtExpansionsSchema,
  thoughtExpansionStatsSchema,
  thoughtExpansionBoardYearsSchema,
  toggleThoughtExpansionActiveSchema,
  resolveThoughtExpansionReportSchema,
  assignThoughtExpansionReportSchema,
} from "./thought-expansion.schema"
import {
  createThoughtExpansion,
  deleteThoughtExpansion,
  getThoughtExpansionById,
  listThoughtExpansions,
  updateThoughtExpansion,
  bulkDeleteThoughtExpansions,
  importThoughtExpansions,
  getThoughtExpansionStats,
  getBoardYears,
  toggleThoughtExpansionActive,
  resolveThoughtExpansionReport,
  assignThoughtExpansionReport,
  bulkToggleThoughtExpansionActive,
} from "./thought-expansion.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const thoughtExpansionRouter = createTRPCRouter({
  list: qRbac.read
    .input(listThoughtExpansionsSchema)
    .query(({ ctx, input }) => listThoughtExpansions(ctx.db, input)),

  stats: qRbac.read
    .input(thoughtExpansionStatsSchema.optional())
    .query(({ ctx, input }) => getThoughtExpansionStats(ctx.db, input ?? {})),

  boardYears: qRbac.read
    .input(thoughtExpansionBoardYearsSchema.optional())
    .query(({ ctx, input }) => getBoardYears(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getThoughtExpansionSchema)
    .query(({ ctx, input }) => getThoughtExpansionById(ctx.db, input)),

  create: qRbac.create
    .input(createThoughtExpansionSchema)
    .mutation(({ ctx, input }) => createThoughtExpansion(ctx.db, input)),

  update: qRbac.update
    .input(updateThoughtExpansionSchema)
    .mutation(({ ctx, input }) => updateThoughtExpansion(ctx.db, input)),

  delete: qRbac.delete
    .input(deleteThoughtExpansionSchema)
    .mutation(({ ctx, input }) => deleteThoughtExpansion(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteThoughtExpansionsSchema)
    .mutation(({ ctx, input }) => bulkDeleteThoughtExpansions(ctx.db, input)),

  toggleActive: qRbac.update
    .input(toggleThoughtExpansionActiveSchema)
    .mutation(({ ctx, input }) => toggleThoughtExpansionActive(ctx.db, input)),

  import: qRbac.manage
    .input(importThoughtExpansionsSchema)
    .mutation(({ ctx, input }) => importThoughtExpansions(ctx.db, input)),

  resolveReport: qRbac.report
    .input(resolveThoughtExpansionReportSchema)
    .mutation(({ ctx, input }) =>
      resolveThoughtExpansionReport(ctx.db, input, ctx.session?.user?.id)
    ),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleThoughtExpansionActive(ctx.db, input)),

  assignReport: qRbac.report
    .input(assignThoughtExpansionReportSchema)
    .mutation(({ ctx, input }) =>
      assignThoughtExpansionReport(ctx.db, input, ctx.session?.user?.id)
    ),
})
