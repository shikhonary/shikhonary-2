import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createTagQuestionSchema,
  deleteTagQuestionSchema,
  getTagQuestionSchema,
  listTagQuestionsSchema,
  updateTagQuestionSchema,
  bulkDeleteTagQuestionsSchema,
  importTagQuestionsSchema,
  tagQuestionsStatsSchema,
} from "./tag-question.schema"
import {
  createTagQuestion,
  deleteTagQuestion,
  getTagQuestionById,
  listTagQuestions,
  updateTagQuestion,
  bulkDeleteTagQuestions,
  importTagQuestions,
  getTagQuestionsStats,
  bulkToggleTagQuestionActive,
} from "./tag-question.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const tagQuestionRouter = createTRPCRouter({
  list: qRbac.read
    .input(listTagQuestionsSchema)
    .query(({ ctx, input }) => listTagQuestions(ctx.db, input)),

  stats: qRbac.read
    .input(tagQuestionsStatsSchema.optional())
    .query(({ ctx, input }) => getTagQuestionsStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getTagQuestionSchema)
    .query(({ ctx, input }) => getTagQuestionById(ctx.db, input)),

  create: qRbac.create
    .input(createTagQuestionSchema)
    .mutation(({ ctx, input }) => createTagQuestion(ctx.db, input)),

  update: qRbac.update
    .input(updateTagQuestionSchema)
    .mutation(({ ctx, input }) => updateTagQuestion(ctx.db, input)),

  delete: qRbac.delete
    .input(deleteTagQuestionSchema)
    .mutation(({ ctx, input }) => deleteTagQuestion(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteTagQuestionsSchema)
    .mutation(({ ctx, input }) => bulkDeleteTagQuestions(ctx.db, input)),

  import: qRbac.manage
    .input(importTagQuestionsSchema)
    .mutation(({ ctx, input }) => importTagQuestions(ctx.db, input)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleTagQuestionActive(ctx.db, input)),
})
