import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createWordMeaningSchema,
  deleteWordMeaningSchema,
  getWordMeaningSchema,
  listWordMeaningSchema,
  updateWordMeaningSchema,
  bulkDeleteWordMeaningSchema,
  importWordMeaningSchema,
  wordMeaningStatsSchema,
  toggleWordMeaningActiveSchema,
  wordMeaningBoardYearsSchema,
} from "./word-meaning.schema"
import {
  createWordMeaning,
  deleteWordMeaning,
  getWordMeaningById,
  listWordMeaning,
  updateWordMeaning,
  bulkDeleteWordMeaning,
  importWordMeaning,
  getWordMeaningStats,
  toggleWordMeaningActive,
  getWordMeaningBoardYears,
  bulkToggleWordMeaningActive,
} from "./word-meaning.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const wordMeaningRouter = createTRPCRouter({
  list: qRbac.read
    .input(listWordMeaningSchema)
    .query(({ ctx, input }) => listWordMeaning(ctx.db, input)),

  stats: qRbac.read
    .input(wordMeaningStatsSchema.optional())
    .query(({ ctx, input }) => getWordMeaningStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getWordMeaningSchema)
    .query(({ ctx, input }) => getWordMeaningById(ctx.db, input)),

  boardYears: qRbac.read
    .input(wordMeaningBoardYearsSchema.optional())
    .query(({ ctx, input }) => getWordMeaningBoardYears(ctx.db, input ?? {})),

  create: qRbac.create
    .input(createWordMeaningSchema)
    .mutation(({ ctx, input }) => createWordMeaning(ctx.db, input, ctx.session?.user?.id)),

  update: qRbac.update
    .input(updateWordMeaningSchema)
    .mutation(({ ctx, input }) => updateWordMeaning(ctx.db, input, ctx.session?.user?.id)),

  toggleActive: qRbac.update
    .input(toggleWordMeaningActiveSchema)
    .mutation(({ ctx, input }) => toggleWordMeaningActive(ctx.db, input, ctx.session?.user?.id)),

  delete: qRbac.delete
    .input(deleteWordMeaningSchema)
    .mutation(({ ctx, input }) => deleteWordMeaning(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteWordMeaningSchema)
    .mutation(({ ctx, input }) => bulkDeleteWordMeaning(ctx.db, input)),

  import: qRbac.manage
    .input(importWordMeaningSchema)
    .mutation(({ ctx, input }) => importWordMeaning(ctx.db, input, ctx.session?.user?.id)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleWordMeaningActive(ctx.db, input)),
})
