import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import { z } from "zod"
import {
  createMathQuestionSchema,
  deleteMathQuestionSchema,
  getMathQuestionSchema,
  listMathQuestionSchema,
  updateMathQuestionSchema,
  bulkDeleteMathQuestionSchema,
  importMathQuestionSchema,
  mathQuestionStatsSchema,
  toggleMathQuestionActiveSchema,
} from "./math-question.schema"
import {
  createMathQuestion,
  deleteMathQuestion,
  getMathQuestionById,
  listMathQuestion,
  updateMathQuestion,
  bulkDeleteMathQuestion,
  importMathQuestion,
  getMathQuestionStats,
  getBoardYears,
  toggleMathQuestionActive,
  bulkToggleMathQuestionActive,
} from "./math-question.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_MATH)

export const mathQuestionRouter = createTRPCRouter({
  list: qRbac.read
    .input(listMathQuestionSchema)
    .query(({ ctx, input }) => listMathQuestion(ctx.db, input)),

  stats: qRbac.read
    .input(mathQuestionStatsSchema.optional())
    .query(({ ctx, input }) => getMathQuestionStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getMathQuestionSchema)
    .query(({ ctx, input }) => getMathQuestionById(ctx.db, input)),

  boardYears: qRbac.read
    .input(
      z.object({
        subjectId: z.string(),
        chapterId: z.string().optional(),
        academicChapterId: z.string().optional(),
      })
    )
    .query(({ ctx, input }) => getBoardYears(ctx.db, input)),

  create: qRbac.create
    .input(createMathQuestionSchema)
    .mutation(({ ctx, input }) => createMathQuestion(ctx.db, input, ctx.session?.user?.id)),

  update: qRbac.update
    .input(updateMathQuestionSchema)
    .mutation(({ ctx, input }) => updateMathQuestion(ctx.db, input, ctx.session?.user?.id)),

  toggleActive: qRbac.update
    .input(toggleMathQuestionActiveSchema)
    .mutation(({ ctx, input }) => toggleMathQuestionActive(ctx.db, input)),

  delete: qRbac.delete
    .input(deleteMathQuestionSchema)
    .mutation(({ ctx, input }) => deleteMathQuestion(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteMathQuestionSchema)
    .mutation(({ ctx, input }) => bulkDeleteMathQuestion(ctx.db, input)),

  import: qRbac.manage
    .input(importMathQuestionSchema)
    .mutation(({ ctx, input }) => importMathQuestion(ctx.db, input, ctx.session?.user?.id)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleMathQuestionActive(ctx.db, input)),
})
