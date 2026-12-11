import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createNumberInWordsSchema,
  deleteNumberInWordsSchema,
  getNumberInWordsSchema,
  listNumberInWordsSchema,
  updateNumberInWordsSchema,
  bulkDeleteNumberInWordsSchema,
  importNumberInWordsSchema,
  numberInWordsStatsSchema,
  toggleNumberInWordsActiveSchema,
} from "./number-in-words.schema"
import {
  createNumberInWords,
  deleteNumberInWords,
  getNumberInWordsById,
  listNumberInWords,
  updateNumberInWords,
  bulkDeleteNumberInWords,
  importNumberInWords,
  getNumberInWordsStats,
  getNumberInWordsBoardYears,
  toggleNumberInWordsActive,
  bulkToggleNumberInWordsActive,
} from "./number-in-words.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_MATH)

export const numberInWordsRouter = createTRPCRouter({
  list: qRbac.read
    .input(listNumberInWordsSchema)
    .query(({ ctx, input }) => listNumberInWords(ctx.db, input)),

  stats: qRbac.read
    .input(numberInWordsStatsSchema.optional())
    .query(({ ctx, input }) => getNumberInWordsStats(ctx.db, input ?? {})),

  boardYears: qRbac.read
    .input(numberInWordsStatsSchema.optional())
    .query(({ ctx, input }) => getNumberInWordsBoardYears(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getNumberInWordsSchema)
    .query(({ ctx, input }) => getNumberInWordsById(ctx.db, input)),

  create: qRbac.create
    .input(createNumberInWordsSchema)
    .mutation(({ ctx, input }) => createNumberInWords(ctx.db, input, ctx.session?.user?.id)),

  update: qRbac.update
    .input(updateNumberInWordsSchema)
    .mutation(({ ctx, input }) => updateNumberInWords(ctx.db, input, ctx.session?.user?.id)),

  toggleActive: qRbac.update
    .input(toggleNumberInWordsActiveSchema)
    .mutation(({ ctx, input }) => toggleNumberInWordsActive(ctx.db, input)),

  delete: qRbac.delete
    .input(deleteNumberInWordsSchema)
    .mutation(({ ctx, input }) => deleteNumberInWords(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteNumberInWordsSchema)
    .mutation(({ ctx, input }) => bulkDeleteNumberInWords(ctx.db, input)),

  import: qRbac.manage
    .input(importNumberInWordsSchema)
    .mutation(({ ctx, input }) => importNumberInWords(ctx.db, input, ctx.session?.user?.id)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleNumberInWordsActive(ctx.db, input)),
})
