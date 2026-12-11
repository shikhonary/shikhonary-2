import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createDescriptiveQuestionSchema,
  deleteDescriptiveQuestionSchema,
  getDescriptiveQuestionSchema,
  listDescriptiveQuestionsSchema,
  updateDescriptiveQuestionSchema,
  bulkDeleteDescriptiveQuestionsSchema,
  importDescriptiveQuestionsSchema,
  descriptiveQuestionStatsSchema,
  descriptiveQuestionBoardYearsSchema,
} from "./descriptive-question.schema"
import {
  createDescriptiveQuestion,
  deleteDescriptiveQuestion,
  getDescriptiveQuestionById,
  listDescriptiveQuestions,
  updateDescriptiveQuestion,
  bulkDeleteDescriptiveQuestions,
  importDescriptiveQuestions,
  getDescriptiveQuestionStats,
  getDescriptiveQuestionBoardYears,
  bulkToggleDescriptiveQuestionActive,
} from "./descriptive-question.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_CORE)

export const descriptiveQuestionRouter = createTRPCRouter({
  list: qRbac.read
    .input(listDescriptiveQuestionsSchema)
    .query(({ ctx, input }) => listDescriptiveQuestions(ctx.db, input)),

  stats: qRbac.read
    .input(descriptiveQuestionStatsSchema.optional())
    .query(({ ctx, input }) => getDescriptiveQuestionStats(ctx.db, input ?? {})),

  boardYears: qRbac.read
    .input(descriptiveQuestionBoardYearsSchema)
    .query(({ ctx, input }) => getDescriptiveQuestionBoardYears(ctx.db, input)),

  byId: qRbac.read
    .input(getDescriptiveQuestionSchema)
    .query(({ ctx, input }) => getDescriptiveQuestionById(ctx.db, input)),

  create: qRbac.create
    .input(createDescriptiveQuestionSchema)
    .mutation(({ ctx, input }) => createDescriptiveQuestion(ctx.db, input)),

  update: qRbac.update
    .input(updateDescriptiveQuestionSchema)
    .mutation(({ ctx, input }) => updateDescriptiveQuestion(ctx.db, input)),

  delete: qRbac.delete
    .input(deleteDescriptiveQuestionSchema)
    .mutation(({ ctx, input }) => deleteDescriptiveQuestion(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteDescriptiveQuestionsSchema)
    .mutation(({ ctx, input }) => bulkDeleteDescriptiveQuestions(ctx.db, input)),

  import: qRbac.manage
    .input(importDescriptiveQuestionsSchema)
    .mutation(({ ctx, input }) => importDescriptiveQuestions(ctx.db, input)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleDescriptiveQuestionActive(ctx.db, input)),
})
