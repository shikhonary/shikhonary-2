import { bulkToggleActiveSchema } from "../../schemas/common"
import { z } from "zod"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createOppositeWordSchema,
  deleteOppositeWordSchema,
  getOppositeWordSchema,
  listOppositeWordSchema,
  updateOppositeWordSchema,
  bulkDeleteOppositeWordSchema,
  toggleOppositeWordActiveSchema,
  importOppositeWordSchema,
  oppositeWordStatsSchema,
} from "./opposite-word.schema"
import {
  createOppositeWord,
  deleteOppositeWord,
  getOppositeWordById,
  listOppositeWord,
  updateOppositeWord,
  bulkDeleteOppositeWord,
  toggleOppositeWordActive,
  getBoardYears,
  importOppositeWord,
  getOppositeWordStats,
  bulkToggleOppositeWordActive,
} from "./opposite-word.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const oppositeWordRouter = createTRPCRouter({
  list: qRbac.read
    .input(listOppositeWordSchema)
    .query(({ ctx, input }) => listOppositeWord(ctx.db, input)),

  stats: qRbac.read
    .input(oppositeWordStatsSchema.optional())
    .query(({ ctx, input }) => getOppositeWordStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getOppositeWordSchema)
    .query(({ ctx, input }) => getOppositeWordById(ctx.db, input)),

  create: qRbac.create
    .input(createOppositeWordSchema)
    .mutation(({ ctx, input }) => createOppositeWord(ctx.db, input, ctx.session?.user?.id)),

  update: qRbac.update
    .input(updateOppositeWordSchema)
    .mutation(({ ctx, input }) => updateOppositeWord(ctx.db, input, ctx.session?.user?.id)),

  delete: qRbac.delete
    .input(deleteOppositeWordSchema)
    .mutation(({ ctx, input }) => deleteOppositeWord(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteOppositeWordSchema)
    .mutation(({ ctx, input }) => bulkDeleteOppositeWord(ctx.db, input)),

  toggleActive: qRbac.update
    .input(toggleOppositeWordActiveSchema)
    .mutation(({ ctx, input }) => toggleOppositeWordActive(ctx.db, input, ctx.session?.user?.id)),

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
    .input(importOppositeWordSchema)
    .mutation(({ ctx, input }) => importOppositeWord(ctx.db, input, ctx.session?.user?.id)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleOppositeWordActive(ctx.db, input)),
})
