import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createShortQuestionSchema,
  deleteShortQuestionSchema,
  getShortQuestionSchema,
  listShortQuestionsSchema,
  updateShortQuestionSchema,
  bulkDeleteShortQuestionsSchema,
  importShortQuestionsSchema,
  shortQuestionStatsSchema,
  toggleShortQuestionActiveSchema,
} from "./short-question.schema"
import {
  createShortQuestion,
  deleteShortQuestion,
  getShortQuestionById,
  listShortQuestions,
  updateShortQuestion,
  bulkDeleteShortQuestions,
  importShortQuestions,
  getShortQuestionStats,
  toggleShortQuestionActive,
  bulkToggleShortQuestionActive,
} from "./short-question.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_CORE)

export const shortQuestionRouter = createTRPCRouter({
  list: qRbac.read
    .input(listShortQuestionsSchema)
    .query(({ ctx, input }) => listShortQuestions(ctx.db, input)),

  stats: qRbac.read
    .input(shortQuestionStatsSchema.optional())
    .query(({ ctx, input }) => getShortQuestionStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getShortQuestionSchema)
    .query(({ ctx, input }) => getShortQuestionById(ctx.db, input)),

  create: qRbac.create
    .input(createShortQuestionSchema)
    .mutation(({ ctx, input }) => createShortQuestion(ctx.db, input)),

  update: qRbac.update
    .input(updateShortQuestionSchema)
    .mutation(({ ctx, input }) => updateShortQuestion(ctx.db, input)),

  toggleActive: qRbac.update
    .input(toggleShortQuestionActiveSchema)
    .mutation(({ ctx, input }) => toggleShortQuestionActive(ctx.db, input)),

  delete: qRbac.delete
    .input(deleteShortQuestionSchema)
    .mutation(({ ctx, input }) => deleteShortQuestion(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteShortQuestionsSchema)
    .mutation(({ ctx, input }) => bulkDeleteShortQuestions(ctx.db, input)),

  import: qRbac.manage
    .input(importShortQuestionsSchema)
    .mutation(({ ctx, input }) => importShortQuestions(ctx.db, input)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleShortQuestionActive(ctx.db, input)),
})
