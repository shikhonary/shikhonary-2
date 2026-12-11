import { bulkToggleActiveSchema } from "../../schemas/common"
import { z } from "zod"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createGrammarQuestionSchema,
  deleteGrammarQuestionSchema,
  getGrammarQuestionSchema,
  listGrammarQuestionSchema,
  updateGrammarQuestionSchema,
  bulkDeleteGrammarQuestionSchema,
  importGrammarQuestionSchema,
  grammarQuestionStatsSchema,
  toggleGrammarQuestionActiveSchema,
} from "./grammar-question.schema"
import {
  createGrammarQuestion,
  deleteGrammarQuestion,
  getGrammarQuestionById,
  listGrammarQuestion,
  updateGrammarQuestion,
  bulkDeleteGrammarQuestion,
  importGrammarQuestion,
  getGrammarQuestionStats,
  toggleGrammarQuestionActive,
  getBoardYears,
  bulkToggleGrammarQuestionActive,
} from "./grammar-question.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const grammarQuestionRouter = createTRPCRouter({
  list: qRbac.read
    .input(listGrammarQuestionSchema)
    .query(({ ctx, input }) => listGrammarQuestion(ctx.db, input)),

  stats: qRbac.read
    .input(grammarQuestionStatsSchema.optional())
    .query(({ ctx, input }) => getGrammarQuestionStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getGrammarQuestionSchema)
    .query(({ ctx, input }) => getGrammarQuestionById(ctx.db, input)),

  create: qRbac.create
    .input(createGrammarQuestionSchema)
    .mutation(({ ctx, input }) => createGrammarQuestion(ctx.db, input, ctx.session?.user?.id)),

  update: qRbac.update
    .input(updateGrammarQuestionSchema)
    .mutation(({ ctx, input }) => updateGrammarQuestion(ctx.db, input, ctx.session?.user?.id)),

  delete: qRbac.delete
    .input(deleteGrammarQuestionSchema)
    .mutation(({ ctx, input }) => deleteGrammarQuestion(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteGrammarQuestionSchema)
    .mutation(({ ctx, input }) => bulkDeleteGrammarQuestion(ctx.db, input)),

  toggleActive: qRbac.update
    .input(toggleGrammarQuestionActiveSchema)
    .mutation(({ ctx, input }) => toggleGrammarQuestionActive(ctx.db, input)),

  boardYears: qRbac.read
    .input(
      z.object({
        subjectId: z.string(),
        chapterId: z.string().optional(),
        academicChapterId: z.string().optional(),
      })
    )
    .query(({ ctx, input }) => getBoardYears(ctx.db, input)),

  import: qRbac.manage
    .input(importGrammarQuestionSchema)
    .mutation(({ ctx, input }) => importGrammarQuestion(ctx.db, input, ctx.session?.user?.id)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleGrammarQuestionActive(ctx.db, input)),
})
