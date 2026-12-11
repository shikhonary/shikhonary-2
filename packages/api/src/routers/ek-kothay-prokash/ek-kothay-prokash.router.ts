import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createEkKothayProkashSchema,
  deleteEkKothayProkashSchema,
  getEkKothayProkashSchema,
  listEkKothayProkashSchema,
  updateEkKothayProkashSchema,
  bulkDeleteEkKothayProkashSchema,
  importEkKothayProkashSchema,
  ekKothayProkashStatsSchema,
} from "./ek-kothay-prokash.schema"
import {
  createEkKothayProkash,
  deleteEkKothayProkash,
  getEkKothayProkashById,
  listEkKothayProkash,
  updateEkKothayProkash,
  bulkDeleteEkKothayProkash,
  importEkKothayProkash,
  getEkKothayProkashStats,
  bulkToggleEkKothayProkashActive,
} from "./ek-kothay-prokash.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const ekKothayProkashRouter = createTRPCRouter({
  list: qRbac.read
    .input(listEkKothayProkashSchema)
    .query(({ ctx, input }) => listEkKothayProkash(ctx.db, input)),

  stats: qRbac.read
    .input(ekKothayProkashStatsSchema.optional())
    .query(({ ctx, input }) => getEkKothayProkashStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getEkKothayProkashSchema)
    .query(({ ctx, input }) => getEkKothayProkashById(ctx.db, input)),

  create: qRbac.create
    .input(createEkKothayProkashSchema)
    .mutation(({ ctx, input }) => createEkKothayProkash(ctx.db, input, ctx.session?.user?.id)),

  update: qRbac.update
    .input(updateEkKothayProkashSchema)
    .mutation(({ ctx, input }) => updateEkKothayProkash(ctx.db, input, ctx.session?.user?.id)),

  delete: qRbac.delete
    .input(deleteEkKothayProkashSchema)
    .mutation(({ ctx, input }) => deleteEkKothayProkash(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteEkKothayProkashSchema)
    .mutation(({ ctx, input }) => bulkDeleteEkKothayProkash(ctx.db, input)),

  import: qRbac.manage
    .input(importEkKothayProkashSchema)
    .mutation(({ ctx, input }) => importEkKothayProkash(ctx.db, input, ctx.session?.user?.id)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleEkKothayProkashActive(ctx.db, input)),
})
