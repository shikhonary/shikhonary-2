import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createPunctuationSchema,
  deletePunctuationSchema,
  getPunctuationSchema,
  listPunctuationSchema,
  updatePunctuationSchema,
  bulkDeletePunctuationSchema,
  importPunctuationSchema,
  punctuationStatsSchema,
} from "./punctuation.schema"
import {
  createPunctuation,
  deletePunctuation,
  getPunctuationById,
  listPunctuations,
  updatePunctuation,
  bulkDeletePunctuations,
  importPunctuations,
  getPunctuationsStats,
  bulkTogglePunctuationActive,
} from "./punctuation.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const punctuationRouter = createTRPCRouter({
  list: qRbac.read
    .input(listPunctuationSchema)
    .query(({ ctx, input }) => listPunctuations(ctx.db, input)),

  stats: qRbac.read
    .input(punctuationStatsSchema.optional())
    .query(({ ctx, input }) => getPunctuationsStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getPunctuationSchema)
    .query(({ ctx, input }) => getPunctuationById(ctx.db, input)),

  create: qRbac.create
    .input(createPunctuationSchema)
    .mutation(({ ctx, input }) => createPunctuation(ctx.db, input)),

  update: qRbac.update
    .input(updatePunctuationSchema)
    .mutation(({ ctx, input }) => updatePunctuation(ctx.db, input)),

  delete: qRbac.delete
    .input(deletePunctuationSchema)
    .mutation(({ ctx, input }) => deletePunctuation(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeletePunctuationSchema)
    .mutation(({ ctx, input }) => bulkDeletePunctuations(ctx.db, input)),

  import: qRbac.manage
    .input(importPunctuationSchema)
    .mutation(({ ctx, input }) => importPunctuations(ctx.db, input)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkTogglePunctuationActive(ctx.db, input)),
})

