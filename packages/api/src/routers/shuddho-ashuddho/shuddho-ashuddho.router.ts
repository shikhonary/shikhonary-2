import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createShuddhoAshuddhoSchema,
  deleteShuddhoAshuddhoSchema,
  getShuddhoAshuddhoSchema,
  listShuddhoAshuddhoSchema,
  updateShuddhoAshuddhoSchema,
  bulkDeleteShuddhoAshuddhoSchema,
  importShuddhoAshuddhoSchema,
  shuddhoAshuddhoStatsSchema,
} from "./shuddho-ashuddho.schema"
import {
  createShuddhoAshuddho,
  deleteShuddhoAshuddho,
  getShuddhoAshuddhoById,
  listShuddhoAshuddho,
  updateShuddhoAshuddho,
  bulkDeleteShuddhoAshuddho,
  importShuddhoAshuddho,
  getShuddhoAshuddhoStats,
  bulkToggleShuddhoAshuddhoActive,
} from "./shuddho-ashuddho.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const shuddhoAshuddhoRouter = createTRPCRouter({
  list: qRbac.read
    .input(listShuddhoAshuddhoSchema)
    .query(({ ctx, input }) => listShuddhoAshuddho(ctx.db, input)),

  stats: qRbac.read
    .input(shuddhoAshuddhoStatsSchema.optional())
    .query(({ ctx, input }) => getShuddhoAshuddhoStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getShuddhoAshuddhoSchema)
    .query(({ ctx, input }) => getShuddhoAshuddhoById(ctx.db, input)),

  create: qRbac.create
    .input(createShuddhoAshuddhoSchema)
    .mutation(({ ctx, input }) => createShuddhoAshuddho(ctx.db, input, ctx.session?.user?.id)),

  update: qRbac.update
    .input(updateShuddhoAshuddhoSchema)
    .mutation(({ ctx, input }) => updateShuddhoAshuddho(ctx.db, input, ctx.session?.user?.id)),

  delete: qRbac.delete
    .input(deleteShuddhoAshuddhoSchema)
    .mutation(({ ctx, input }) => deleteShuddhoAshuddho(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteShuddhoAshuddhoSchema)
    .mutation(({ ctx, input }) => bulkDeleteShuddhoAshuddho(ctx.db, input)),

  import: qRbac.manage
    .input(importShuddhoAshuddhoSchema)
    .mutation(({ ctx, input }) => importShuddhoAshuddho(ctx.db, input, ctx.session?.user?.id)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleShuddhoAshuddhoActive(ctx.db, input)),
})
