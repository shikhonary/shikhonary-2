import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createSynonymSchema,
  deleteSynonymSchema,
  getSynonymSchema,
  listSynonymSchema,
  updateSynonymSchema,
  bulkDeleteSynonymSchema,
  importSynonymSchema,
  synonymStatsSchema,
} from "./synonym.schema"
import {
  createSynonym,
  deleteSynonym,
  getSynonymById,
  listSynonym,
  updateSynonym,
  bulkDeleteSynonym,
  importSynonym,
  getSynonymStats,
  bulkToggleSynonymActive,
} from "./synonym.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const synonymRouter = createTRPCRouter({
  list: qRbac.read
    .input(listSynonymSchema)
    .query(({ ctx, input }) => listSynonym(ctx.db, input)),

  stats: qRbac.read
    .input(synonymStatsSchema.optional())
    .query(({ ctx, input }) => getSynonymStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getSynonymSchema)
    .query(({ ctx, input }) => getSynonymById(ctx.db, input)),

  create: qRbac.create
    .input(createSynonymSchema)
    .mutation(({ ctx, input }) => createSynonym(ctx.db, input)),

  update: qRbac.update
    .input(updateSynonymSchema)
    .mutation(({ ctx, input }) => updateSynonym(ctx.db, input)),

  delete: qRbac.delete
    .input(deleteSynonymSchema)
    .mutation(({ ctx, input }) => deleteSynonym(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteSynonymSchema)
    .mutation(({ ctx, input }) => bulkDeleteSynonym(ctx.db, input)),

  import: qRbac.manage
    .input(importSynonymSchema)
    .mutation(({ ctx, input }) => importSynonym(ctx.db, input)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleSynonymActive(ctx.db, input)),
})
