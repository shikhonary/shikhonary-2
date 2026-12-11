import { bulkToggleActiveSchema } from "../../schemas/common"
import { z } from "zod"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createMakeQuestionSchema,
  deleteMakeQuestionSchema,
  getMakeQuestionSchema,
  listMakeQuestionSchema,
  updateMakeQuestionSchema,
  bulkDeleteMakeQuestionSchema,
  toggleMakeQuestionActiveSchema,
  importMakeQuestionSchema,
  makeQuestionStatsSchema,
} from "./make-question.schema"
import {
  createMakeQuestion,
  deleteMakeQuestion,
  getMakeQuestionById,
  listMakeQuestion,
  updateMakeQuestion,
  bulkDeleteMakeQuestion,
  toggleMakeQuestionActive,
  getBoardYears,
  importMakeQuestion,
  getMakeQuestionStats,
  bulkToggleMakeQuestionActive,
} from "./make-question.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const makeQuestionRouter = createTRPCRouter({
  list: qRbac.read
    .input(listMakeQuestionSchema)
    .query(({ ctx, input }) => listMakeQuestion(ctx.db, input)),

  stats: qRbac.read
    .input(makeQuestionStatsSchema.optional())
    .query(({ ctx, input }) => getMakeQuestionStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getMakeQuestionSchema)
    .query(({ ctx, input }) => getMakeQuestionById(ctx.db, input)),

  create: qRbac.create
    .input(createMakeQuestionSchema)
    .mutation(({ ctx, input }) => createMakeQuestion(ctx.db, input, ctx.session?.user?.id)),

  update: qRbac.update
    .input(updateMakeQuestionSchema)
    .mutation(({ ctx, input }) => updateMakeQuestion(ctx.db, input, ctx.session?.user?.id)),

  delete: qRbac.delete
    .input(deleteMakeQuestionSchema)
    .mutation(({ ctx, input }) => deleteMakeQuestion(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteMakeQuestionSchema)
    .mutation(({ ctx, input }) => bulkDeleteMakeQuestion(ctx.db, input)),

  toggleActive: qRbac.update
    .input(toggleMakeQuestionActiveSchema)
    .mutation(({ ctx, input }) => toggleMakeQuestionActive(ctx.db, input, ctx.session?.user?.id)),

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
    .input(importMakeQuestionSchema)
    .mutation(({ ctx, input }) => importMakeQuestion(ctx.db, input, ctx.session?.user?.id)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleMakeQuestionActive(ctx.db, input)),
})
