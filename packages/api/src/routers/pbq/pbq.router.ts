import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import { z } from "zod"
import {
  createPbqSchema,
  deletePbqSchema,
  getPbqSchema,
  listPbqsSchema,
  updatePbqSchema,
  bulkDeletePbqsSchema,
  togglePbqActiveSchema,
  importPbqsSchema,
  pbqStatsSchema,
} from "./pbq.schema"
import {
  createPbq,
  deletePbq,
  getPbqById,
  listPbqs,
  updatePbq,
  bulkDeletePbqs,
  togglePbqActive,
  importPbqs,
  getPbqStats,
  getBoardYears,
  bulkTogglePbqActive,
} from "./pbq.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_CORE)

export const pbqRouter = createTRPCRouter({
  list: qRbac.read
    .input(listPbqsSchema)
    .query(({ ctx, input }) => listPbqs(ctx.db, input, ctx)),

  stats: qRbac.read
    .input(pbqStatsSchema.optional())
    .query(({ ctx, input }) => getPbqStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getPbqSchema)
    .query(({ ctx, input }) => getPbqById(ctx.db, input)),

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
    .input(createPbqSchema)
    .mutation(({ ctx, input }) => createPbq(ctx.db, input, ctx)),

  update: qRbac.update
    .input(updatePbqSchema)
    .mutation(({ ctx, input }) => updatePbq(ctx.db, input, ctx)),

  delete: qRbac.delete
    .input(deletePbqSchema)
    .mutation(({ ctx, input }) => deletePbq(ctx.db, input, ctx)),

  bulkDelete: qRbac.manage
    .input(bulkDeletePbqsSchema)
    .mutation(({ ctx, input }) => bulkDeletePbqs(ctx.db, input, ctx)),

  toggleActive: qRbac.update
    .input(togglePbqActiveSchema)
    .mutation(({ ctx, input }) => togglePbqActive(ctx.db, input, ctx)),

  import: qRbac.manage
    .input(importPbqsSchema)
    .mutation(({ ctx, input }) => importPbqs(ctx.db, input, ctx)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkTogglePbqActive(ctx.db, input)),
})
