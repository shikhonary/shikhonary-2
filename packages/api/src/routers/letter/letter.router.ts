import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createLetterSchema,
  deleteLetterSchema,
  getLetterSchema,
  listLettersSchema,
  updateLetterSchema,
  bulkDeleteLettersSchema,
  importLettersSchema,
  letterStatsSchema,
  letterBoardYearsSchema,
  toggleLetterActiveSchema,
  resolveLetterReportSchema,
  assignLetterReportSchema,
} from "./letter.schema"
import {
  createLetter,
  deleteLetter,
  getLetterById,
  listLetters,
  updateLetter,
  bulkDeleteLetters,
  importLetters,
  getLetterStats,
  getBoardYears,
  toggleLetterActive,
  resolveLetterReport,
  assignLetterReport,
  bulkToggleLetterActive,
} from "./letter.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const letterRouter = createTRPCRouter({
  list: qRbac.read
    .input(listLettersSchema)
    .query(({ ctx, input }) => listLetters(ctx.db, input)),

  stats: qRbac.read
    .input(letterStatsSchema.optional())
    .query(({ ctx, input }) => getLetterStats(ctx.db, input ?? {})),

  boardYears: qRbac.read
    .input(letterBoardYearsSchema.optional())
    .query(({ ctx, input }) => getBoardYears(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getLetterSchema)
    .query(({ ctx, input }) => getLetterById(ctx.db, input)),

  create: qRbac.create
    .input(createLetterSchema)
    .mutation(({ ctx, input }) => createLetter(ctx.db, input)),

  update: qRbac.update
    .input(updateLetterSchema)
    .mutation(({ ctx, input }) => updateLetter(ctx.db, input)),

  delete: qRbac.delete
    .input(deleteLetterSchema)
    .mutation(({ ctx, input }) => deleteLetter(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteLettersSchema)
    .mutation(({ ctx, input }) => bulkDeleteLetters(ctx.db, input)),

  toggleActive: qRbac.update
    .input(toggleLetterActiveSchema)
    .mutation(({ ctx, input }) => toggleLetterActive(ctx.db, input)),

  import: qRbac.manage
    .input(importLettersSchema)
    .mutation(({ ctx, input }) => importLetters(ctx.db, input)),

  resolveReport: qRbac.report
    .input(resolveLetterReportSchema)
    .mutation(({ ctx, input }) =>
      resolveLetterReport(ctx.db, input, ctx.session?.user?.id)
    ),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleLetterActive(ctx.db, input)),

  assignReport: qRbac.report
    .input(assignLetterReportSchema)
    .mutation(({ ctx, input }) =>
      assignLetterReport(ctx.db, input, ctx.session?.user?.id)
    ),
})
