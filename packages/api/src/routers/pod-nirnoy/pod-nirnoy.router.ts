import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createPodNirnoySchema,
  deletePodNirnoySchema,
  getPodNirnoySchema,
  listPodNirnoySchema,
  updatePodNirnoySchema,
  bulkDeletePodNirnoySchema,
  importPodNirnoySchema,
  podNirnoyStatsSchema,
} from "./pod-nirnoy.schema"
import {
  createPodNirnoy,
  deletePodNirnoy,
  getPodNirnoyById,
  listPodNirnoy,
  updatePodNirnoy,
  bulkDeletePodNirnoy,
  importPodNirnoy,
  getPodNirnoyStats,
  bulkTogglePodNirnoyActive,
} from "./pod-nirnoy.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const podNirnoyRouter = createTRPCRouter({
  list: qRbac.read
    .input(listPodNirnoySchema)
    .query(({ ctx, input }) => listPodNirnoy(ctx.db, input)),

  stats: qRbac.read
    .input(podNirnoyStatsSchema.optional())
    .query(({ ctx, input }) => getPodNirnoyStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getPodNirnoySchema)
    .query(({ ctx, input }) => getPodNirnoyById(ctx.db, input)),

  create: qRbac.create
    .input(createPodNirnoySchema)
    .mutation(({ ctx, input }) => createPodNirnoy(ctx.db, input, ctx.session?.user?.id)),

  update: qRbac.update
    .input(updatePodNirnoySchema)
    .mutation(({ ctx, input }) => updatePodNirnoy(ctx.db, input, ctx.session?.user?.id)),

  delete: qRbac.delete
    .input(deletePodNirnoySchema)
    .mutation(({ ctx, input }) => deletePodNirnoy(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeletePodNirnoySchema)
    .mutation(({ ctx, input }) => bulkDeletePodNirnoy(ctx.db, input)),

  import: qRbac.manage
    .input(importPodNirnoySchema)
    .mutation(({ ctx, input }) => importPodNirnoy(ctx.db, input, ctx.session?.user?.id)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkTogglePodNirnoyActive(ctx.db, input)),
})
