import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createStoryQuestionSchema,
  deleteStoryQuestionSchema,
  getStoryQuestionSchema,
  listStoryQuestionsSchema,
  updateStoryQuestionSchema,
  bulkDeleteStoryQuestionsSchema,
  importStoryQuestionsSchema,
  storyQuestionsStatsSchema,
} from "./story-question.schema"
import {
  createStoryQuestion,
  deleteStoryQuestion,
  getStoryQuestionById,
  listStoryQuestions,
  updateStoryQuestion,
  bulkDeleteStoryQuestions,
  importStoryQuestions,
  getStoryQuestionsStats,
  bulkToggleStoryQuestionActive,
} from "./story-question.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const storyQuestionRouter = createTRPCRouter({
  list: qRbac.read
    .input(listStoryQuestionsSchema)
    .query(({ ctx, input }) => listStoryQuestions(ctx.db, input)),

  stats: qRbac.read
    .input(storyQuestionsStatsSchema.optional())
    .query(({ ctx, input }) => getStoryQuestionsStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getStoryQuestionSchema)
    .query(({ ctx, input }) => getStoryQuestionById(ctx.db, input)),

  create: qRbac.create
    .input(createStoryQuestionSchema)
    .mutation(({ ctx, input }) => createStoryQuestion(ctx.db, input)),

  update: qRbac.update
    .input(updateStoryQuestionSchema)
    .mutation(({ ctx, input }) => updateStoryQuestion(ctx.db, input)),

  delete: qRbac.delete
    .input(deleteStoryQuestionSchema)
    .mutation(({ ctx, input }) => deleteStoryQuestion(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteStoryQuestionsSchema)
    .mutation(({ ctx, input }) => bulkDeleteStoryQuestions(ctx.db, input)),

  import: qRbac.manage
    .input(importStoryQuestionsSchema)
    .mutation(({ ctx, input }) => importStoryQuestions(ctx.db, input)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleStoryQuestionActive(ctx.db, input)),
})
