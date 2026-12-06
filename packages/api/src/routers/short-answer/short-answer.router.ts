import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  listShortAnswersSchema,
  shortAnswerStatsSchema,
  shortAnswerBoardYearsSchema,
  getShortAnswerSchema,
  createShortAnswerSchema,
  updateShortAnswerSchema,
  deleteShortAnswerSchema,
  bulkDeleteShortAnswersSchema,
  toggleShortAnswerActiveSchema,
  bulkToggleShortAnswersActiveSchema,
  resolveShortAnswerReportSchema,
  assignShortAnswerReportSchema,
  importShortAnswersSchema,
} from "./short-answer.schema"
import {
  listShortAnswers,
  getShortAnswerById,
  createShortAnswer,
  updateShortAnswer,
  deleteShortAnswer,
  bulkDeleteShortAnswers,
  toggleShortAnswerActive,
  bulkToggleShortAnswersActive,
  getShortAnswerStats,
  getShortAnswerBoardYears,
  resolveShortAnswerReport,
  assignShortAnswerReport,
  importShortAnswers,
} from "./short-answer.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_CORE)

export const shortAnswerRouter = createTRPCRouter({
  list: qRbac.read
    .input(listShortAnswersSchema)
    .query(({ ctx, input }) => listShortAnswers(ctx.db, input)),

  stats: qRbac.read
    .input(shortAnswerStatsSchema.optional())
    .query(({ ctx, input }) => getShortAnswerStats(ctx.db, input ?? {})),

  boardYears: qRbac.read
    .input(shortAnswerBoardYearsSchema.optional())
    .query(({ ctx, input }) => getShortAnswerBoardYears(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getShortAnswerSchema)
    .query(({ ctx, input }) => getShortAnswerById(ctx.db, input)),

  create: qRbac.create
    .input(createShortAnswerSchema)
    .mutation(({ ctx, input }) => createShortAnswer(ctx.db, input)),

  update: qRbac.update
    .input(updateShortAnswerSchema)
    .mutation(({ ctx, input }) => updateShortAnswer(ctx.db, input)),

  delete: qRbac.delete
    .input(deleteShortAnswerSchema)
    .mutation(({ ctx, input }) => deleteShortAnswer(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteShortAnswersSchema)
    .mutation(({ ctx, input }) => bulkDeleteShortAnswers(ctx.db, input)),

  toggleActive: qRbac.update
    .input(toggleShortAnswerActiveSchema)
    .mutation(({ ctx, input }) => toggleShortAnswerActive(ctx.db, input)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleShortAnswersActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleShortAnswersActive(ctx.db, input)),

  import: qRbac.manage
    .input(importShortAnswersSchema)
    .mutation(({ ctx, input }) => importShortAnswers(ctx.db, input)),

  resolveReport: qRbac.report
    .input(resolveShortAnswerReportSchema)
    .mutation(({ ctx, input }) =>
      resolveShortAnswerReport(ctx.db, input, ctx.session?.user?.id)
    ),

  assignReport: qRbac.report
    .input(assignShortAnswerReportSchema)
    .mutation(({ ctx, input }) =>
      assignShortAnswerReport(ctx.db, input, ctx.session?.user?.id)
    ),
})
