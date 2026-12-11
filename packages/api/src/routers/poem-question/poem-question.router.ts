import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createPoemQuestionSchema,
  deletePoemQuestionSchema,
  getPoemQuestionSchema,
  listPoemQuestionsSchema,
  updatePoemQuestionSchema,
  bulkDeletePoemQuestionsSchema,
  importPoemQuestionsSchema,
  poemQuestionsStatsSchema,
} from "./poem-question.schema"
import {
  createPoemQuestion,
  deletePoemQuestion,
  getPoemQuestionById,
  listPoemQuestions,
  updatePoemQuestion,
  bulkDeletePoemQuestions,
  importPoemQuestions,
  getPoemQuestionsStats,
  bulkTogglePoemQuestionActive,
} from "./poem-question.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const poemQuestionRouter = createTRPCRouter({
  list: qRbac.read
    .input(listPoemQuestionsSchema)
    .query(({ ctx, input }) => listPoemQuestions(ctx.db, input)),

  stats: qRbac.read
    .input(poemQuestionsStatsSchema.optional())
    .query(({ ctx, input }) => getPoemQuestionsStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getPoemQuestionSchema)
    .query(({ ctx, input }) => getPoemQuestionById(ctx.db, input)),

  create: qRbac.create
    .input(createPoemQuestionSchema)
    .mutation(({ ctx, input }) => createPoemQuestion(ctx.db, input)),

  update: qRbac.update
    .input(updatePoemQuestionSchema)
    .mutation(({ ctx, input }) => updatePoemQuestion(ctx.db, input)),

  delete: qRbac.delete
    .input(deletePoemQuestionSchema)
    .mutation(({ ctx, input }) => deletePoemQuestion(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeletePoemQuestionsSchema)
    .mutation(({ ctx, input }) => bulkDeletePoemQuestions(ctx.db, input)),

  import: qRbac.manage
    .input(importPoemQuestionsSchema)
    .mutation(({ ctx, input }) => importPoemQuestions(ctx.db, input)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkTogglePoemQuestionActive(ctx.db, input)),
})
