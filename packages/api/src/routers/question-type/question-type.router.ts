import { MODULE_KEYS, ACTIONS } from "@workspace/utils"
import { db } from "@workspace/db/main"
import { createTRPCRouter, protectedProcedure, rbacProcedure } from "../../trpc"
import {
  createQuestionTypeSchema,
  deleteQuestionTypeSchema,
  getQuestionTypeSchema,
  listQuestionTypesSchema,
  updateQuestionTypeSchema,
  batchUpdateCreditCostsSchema,
} from "./question-type.schema"
import {
  createQuestionType,
  deleteQuestionType,
  getQuestionTypeById,
  listQuestionTypes,
  updateQuestionType,
  toggleQuestionTypeStatus,
  batchUpdateCreditCosts,
} from "./question-type.service"

export const questionTypeRouter = createTRPCRouter({
  list: protectedProcedure
    .input(listQuestionTypesSchema)
    .query(({ input }) => listQuestionTypes(db, input)),

  byId: protectedProcedure
    .input(getQuestionTypeSchema)
    .query(({ input }) => getQuestionTypeById(db, input)),

  create: rbacProcedure(MODULE_KEYS.QUESTION_TYPE, ACTIONS.CREATE)
    .input(createQuestionTypeSchema)
    .mutation(({ ctx, input }) => createQuestionType(ctx.db, input)),

  update: rbacProcedure(MODULE_KEYS.QUESTION_TYPE, ACTIONS.UPDATE)
    .input(updateQuestionTypeSchema)
    .mutation(({ ctx, input }) => updateQuestionType(ctx.db, input)),

  batchUpdateCreditCosts: rbacProcedure(MODULE_KEYS.QUESTION_TYPE, ACTIONS.MANAGE)
    .input(batchUpdateCreditCostsSchema)
    .mutation(({ ctx, input }) => batchUpdateCreditCosts(ctx.db, input)),

  toggleStatus: rbacProcedure(MODULE_KEYS.QUESTION_TYPE, ACTIONS.UPDATE)
    .input(getQuestionTypeSchema)
    .mutation(({ ctx, input }) => toggleQuestionTypeStatus(ctx.db, input)),

  delete: rbacProcedure(MODULE_KEYS.QUESTION_TYPE, ACTIONS.DELETE)
    .input(deleteQuestionTypeSchema)
    .mutation(({ ctx, input }) => deleteQuestionType(ctx.db, input)),
})
