import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createParagraphSchema,
  deleteParagraphSchema,
  getParagraphSchema,
  listParagraphsSchema,
  updateParagraphSchema,
  bulkDeleteParagraphsSchema,
  importParagraphsSchema,
  paragraphStatsSchema,
  paragraphBoardYearsSchema,
  toggleParagraphActiveSchema,
  resolveParagraphReportSchema,
  assignParagraphReportSchema,
} from "./paragraph.schema"
import {
  createParagraph,
  deleteParagraph,
  getParagraphById,
  listParagraphs,
  updateParagraph,
  bulkDeleteParagraphs,
  importParagraphs,
  getParagraphStats,
  getBoardYears,
  toggleParagraphActive,
  resolveParagraphReport,
  assignParagraphReport,
  bulkToggleParagraphActive,
} from "./paragraph.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const paragraphRouter = createTRPCRouter({
  list: qRbac.read
    .input(listParagraphsSchema)
    .query(({ ctx, input }) => listParagraphs(ctx.db, input)),

  stats: qRbac.read
    .input(paragraphStatsSchema.optional())
    .query(({ ctx, input }) => getParagraphStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getParagraphSchema)
    .query(({ ctx, input }) => getParagraphById(ctx.db, input)),

  boardYears: qRbac.read
    .input(paragraphBoardYearsSchema.optional())
    .query(({ ctx, input }) => getBoardYears(ctx.db, input ?? {})),

  create: qRbac.create
    .input(createParagraphSchema)
    .mutation(({ ctx, input }) => createParagraph(ctx.db, input)),

  update: qRbac.update
    .input(updateParagraphSchema)
    .mutation(({ ctx, input }) => updateParagraph(ctx.db, input)),

  delete: qRbac.delete
    .input(deleteParagraphSchema)
    .mutation(({ ctx, input }) => deleteParagraph(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteParagraphsSchema)
    .mutation(({ ctx, input }) => bulkDeleteParagraphs(ctx.db, input)),

  toggleActive: qRbac.update
    .input(toggleParagraphActiveSchema)
    .mutation(({ ctx, input }) => toggleParagraphActive(ctx.db, input)),

  import: qRbac.manage
    .input(importParagraphsSchema)
    .mutation(({ ctx, input }) => importParagraphs(ctx.db, input)),

  resolveReport: qRbac.report
    .input(resolveParagraphReportSchema)
    .mutation(({ ctx, input }) => resolveParagraphReport(ctx.db, input, ctx.session?.user?.id)),

  assignReport: qRbac.report
    .input(assignParagraphReportSchema)
    .mutation(({ ctx, input }) => assignParagraphReport(ctx.db, input, ctx.session?.user?.id)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleParagraphActive(ctx.db, input)),
})
