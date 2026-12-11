import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createSadhuToCholitoSchema,
  deleteSadhuToCholitoSchema,
  getSadhuToCholitoSchema,
  listSadhuToCholitoSchema,
  updateSadhuToCholitoSchema,
  bulkDeleteSadhuToCholitoSchema,
  importSadhuToCholitoSchema,
  sadhuToCholitoStatsSchema,
} from "./sadhu-to-cholito.schema"
import {
  createSadhuToCholito,
  deleteSadhuToCholito,
  getSadhuToCholitoById,
  listSadhuToCholito,
  updateSadhuToCholito,
  bulkDeleteSadhuToCholito,
  importSadhuToCholito,
  getSadhuToCholitoStats,
  bulkToggleSadhuToCholitoActive,
} from "./sadhu-to-cholito.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const sadhuToCholitoRouter = createTRPCRouter({
  list: qRbac.read
    .input(listSadhuToCholitoSchema)
    .query(({ ctx, input }) => listSadhuToCholito(ctx.db, input)),

  stats: qRbac.read
    .input(sadhuToCholitoStatsSchema.optional())
    .query(({ ctx, input }) => getSadhuToCholitoStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getSadhuToCholitoSchema)
    .query(({ ctx, input }) => getSadhuToCholitoById(ctx.db, input)),

  create: qRbac.create
    .input(createSadhuToCholitoSchema)
    .mutation(({ ctx, input }) => createSadhuToCholito(ctx.db, input, ctx.session?.user?.id)),

  update: qRbac.update
    .input(updateSadhuToCholitoSchema)
    .mutation(({ ctx, input }) => updateSadhuToCholito(ctx.db, input, ctx.session?.user?.id)),

  delete: qRbac.delete
    .input(deleteSadhuToCholitoSchema)
    .mutation(({ ctx, input }) => deleteSadhuToCholito(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteSadhuToCholitoSchema)
    .mutation(({ ctx, input }) => bulkDeleteSadhuToCholito(ctx.db, input)),

  import: qRbac.manage
    .input(importSadhuToCholitoSchema)
    .mutation(({ ctx, input }) => importSadhuToCholito(ctx.db, input, ctx.session?.user?.id)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleSadhuToCholitoActive(ctx.db, input)),
})
