import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createDanBamMilkoronSchema,
  deleteDanBamMilkoronSchema,
  getDanBamMilkoronSchema,
  listDanBamMilkoronSchema,
  updateDanBamMilkoronSchema,
  bulkDeleteDanBamMilkoronSchema,
  importDanBamMilkoronSchema,
  danBamMilkoronStatsSchema,
} from "./dan-bam-milkoron.schema"
import {
  createDanBamMilkoron,
  deleteDanBamMilkoron,
  getDanBamMilkoronById,
  listDanBamMilkoron,
  updateDanBamMilkoron,
  bulkDeleteDanBamMilkoron,
  importDanBamMilkoron,
  getDanBamMilkoronStats,
  bulkToggleDanBamMilkoronActive,
} from "./dan-bam-milkoron.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const danBamMilkoronRouter = createTRPCRouter({
  list: qRbac.read
    .input(listDanBamMilkoronSchema)
    .query(({ ctx, input }) => listDanBamMilkoron(ctx.db, input)),

  stats: qRbac.read
    .input(danBamMilkoronStatsSchema.optional())
    .query(({ ctx, input }) => getDanBamMilkoronStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getDanBamMilkoronSchema)
    .query(({ ctx, input }) => getDanBamMilkoronById(ctx.db, input)),

  create: qRbac.create
    .input(createDanBamMilkoronSchema)
    .mutation(({ ctx, input }) => createDanBamMilkoron(ctx.db, input, ctx.session?.user?.id)),

  update: qRbac.update
    .input(updateDanBamMilkoronSchema)
    .mutation(({ ctx, input }) => updateDanBamMilkoron(ctx.db, input, ctx.session?.user?.id)),

  delete: qRbac.delete
    .input(deleteDanBamMilkoronSchema)
    .mutation(({ ctx, input }) => deleteDanBamMilkoron(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteDanBamMilkoronSchema)
    .mutation(({ ctx, input }) => bulkDeleteDanBamMilkoron(ctx.db, input)),

  import: qRbac.manage
    .input(importDanBamMilkoronSchema)
    .mutation(({ ctx, input }) => importDanBamMilkoron(ctx.db, input, ctx.session?.user?.id)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleDanBamMilkoronActive(ctx.db, input)),
})
