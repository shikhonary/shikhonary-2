import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createChangingSentenceSchema,
  deleteChangingSentenceSchema,
  getChangingSentenceSchema,
  listChangingSentencesSchema,
  updateChangingSentenceSchema,
  bulkDeleteChangingSentencesSchema,
  importChangingSentencesSchema,
  changingSentencesStatsSchema,
} from "./changing-sentence.schema"
import {
  createChangingSentence,
  deleteChangingSentence,
  getChangingSentenceById,
  listChangingSentences,
  updateChangingSentence,
  bulkDeleteChangingSentences,
  importChangingSentences,
  getChangingSentencesStats,
  bulkToggleChangingSentenceActive,
} from "./changing-sentence.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const changingSentenceRouter = createTRPCRouter({
  list: qRbac.read
    .input(listChangingSentencesSchema)
    .query(({ ctx, input }) => listChangingSentences(ctx.db, input)),

  stats: qRbac.read
    .input(changingSentencesStatsSchema.optional())
    .query(({ ctx, input }) => getChangingSentencesStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getChangingSentenceSchema)
    .query(({ ctx, input }) => getChangingSentenceById(ctx.db, input)),

  create: qRbac.create
    .input(createChangingSentenceSchema)
    .mutation(({ ctx, input }) => createChangingSentence(ctx.db, input)),

  update: qRbac.update
    .input(updateChangingSentenceSchema)
    .mutation(({ ctx, input }) => updateChangingSentence(ctx.db, input)),

  delete: qRbac.delete
    .input(deleteChangingSentenceSchema)
    .mutation(({ ctx, input }) => deleteChangingSentence(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteChangingSentencesSchema)
    .mutation(({ ctx, input }) => bulkDeleteChangingSentences(ctx.db, input)),

  import: qRbac.manage
    .input(importChangingSentencesSchema)
    .mutation(({ ctx, input }) => importChangingSentences(ctx.db, input)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleChangingSentenceActive(ctx.db, input)),
})
