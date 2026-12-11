import { bulkToggleActiveSchema } from "../../schemas/common"
import { z } from "zod"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createRearrangeSchema,
  deleteRearrangeSchema,
  getRearrangeSchema,
  listRearrangeSchema,
  updateRearrangeSchema,
  bulkDeleteRearrangeSchema,
  importRearrangeSchema,
  rearrangeStatsSchema,
  rearrangeBoardYearsSchema,
} from "./rearrange.schema"
import {
  createRearrange,
  deleteRearrange,
  getRearrangeById,
  listRearrange,
  updateRearrange,
  bulkDeleteRearrange,
  importRearrange,
  getRearrangeStats,
  getRearrangeBoardYears,
  bulkToggleRearrangeActive,
} from "./rearrange.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const rearrangeRouter = createTRPCRouter({
  list: qRbac.read
    .input(listRearrangeSchema)
    .query(({ ctx, input }) => listRearrange(ctx.db, input)),

  stats: qRbac.read
    .input(rearrangeStatsSchema.optional())
    .query(({ ctx, input }) => getRearrangeStats(ctx.db, input ?? {})),

  boardYears: qRbac.read
    .input(rearrangeBoardYearsSchema.optional())
    .query(({ ctx, input }) => getRearrangeBoardYears(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getRearrangeSchema)
    .query(({ ctx, input }) => getRearrangeById(ctx.db, input)),

  create: qRbac.create
    .input(createRearrangeSchema)
    .mutation(({ ctx, input }) => createRearrange(ctx.db, input, ctx.session?.user?.id)),

  update: qRbac.update
    .input(updateRearrangeSchema)
    .mutation(({ ctx, input }) => updateRearrange(ctx.db, input, ctx.session?.user?.id)),

  delete: qRbac.delete
    .input(deleteRearrangeSchema)
    .mutation(({ ctx, input }) => deleteRearrange(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteRearrangeSchema)
    .mutation(({ ctx, input }) => bulkDeleteRearrange(ctx.db, input)),

  import: qRbac.manage
    .input(importRearrangeSchema)
    .mutation(({ ctx, input }) => importRearrange(ctx.db, input, ctx.session?.user?.id)),

  toggleActive: qRbac.update
    .input(z.object({ id: z.string(), isActive: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.rearrange.update({
        where: { id: input.id },
        data: { isActive: input.isActive },
      })
    }),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleRearrangeActive(ctx.db, input)),
})
