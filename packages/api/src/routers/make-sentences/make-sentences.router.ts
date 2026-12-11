import { bulkToggleActiveSchema } from "../../schemas/common"
import { z } from "zod"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createMakeSentencesSchema,
  deleteMakeSentencesSchema,
  getMakeSentencesSchema,
  listMakeSentencesSchema,
  updateMakeSentencesSchema,
  bulkDeleteMakeSentencesSchema,
  toggleMakeSentencesActiveSchema,
  importMakeSentencesSchema,
  makeSentencesStatsSchema,
} from "./make-sentences.schema"
import {
  createMakeSentences,
  deleteMakeSentences,
  getMakeSentencesById,
  listMakeSentences,
  updateMakeSentences,
  bulkDeleteMakeSentences,
  toggleMakeSentencesActive,
  getBoardYears,
  importMakeSentences,
  getMakeSentencesStats,
  bulkToggleMakeSentencesActive,
} from "./make-sentences.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const makeSentencesRouter = createTRPCRouter({
  list: qRbac.read
    .input(listMakeSentencesSchema)
    .query(({ ctx, input }) => listMakeSentences(ctx.db, input)),

  stats: qRbac.read
    .input(makeSentencesStatsSchema.optional())
    .query(({ ctx, input }) => getMakeSentencesStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getMakeSentencesSchema)
    .query(({ ctx, input }) => getMakeSentencesById(ctx.db, input)),

  create: qRbac.create
    .input(createMakeSentencesSchema)
    .mutation(({ ctx, input }) => createMakeSentences(ctx.db, input, ctx.session?.user?.id)),

  update: qRbac.update
    .input(updateMakeSentencesSchema)
    .mutation(({ ctx, input }) => updateMakeSentences(ctx.db, input, ctx.session?.user?.id)),

  delete: qRbac.delete
    .input(deleteMakeSentencesSchema)
    .mutation(({ ctx, input }) => deleteMakeSentences(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteMakeSentencesSchema)
    .mutation(({ ctx, input }) => bulkDeleteMakeSentences(ctx.db, input)),

  toggleActive: qRbac.update
    .input(toggleMakeSentencesActiveSchema)
    .mutation(({ ctx, input }) => toggleMakeSentencesActive(ctx.db, input, ctx.session?.user?.id)),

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
    .input(importMakeSentencesSchema)
    .mutation(({ ctx, input }) => importMakeSentences(ctx.db, input, ctx.session?.user?.id)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleMakeSentencesActive(ctx.db, input)),
})
