import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createSuffixPrefixSchema,
  deleteSuffixPrefixSchema,
  getSuffixPrefixSchema,
  listSuffixPrefixesSchema,
  updateSuffixPrefixSchema,
  bulkDeleteSuffixPrefixesSchema,
  importSuffixPrefixesSchema,
  suffixPrefixesStatsSchema,
} from "./suffix-prefix.schema"
import {
  createSuffixPrefix,
  deleteSuffixPrefix,
  getSuffixPrefixById,
  listSuffixPrefixes,
  updateSuffixPrefix,
  bulkDeleteSuffixPrefixes,
  importSuffixPrefixes,
  getSuffixPrefixesStats,
  bulkToggleSuffixPrefixActive,
} from "./suffix-prefix.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const suffixPrefixRouter = createTRPCRouter({
  list: qRbac.read
    .input(listSuffixPrefixesSchema)
    .query(({ ctx, input }) => listSuffixPrefixes(ctx.db, input)),

  stats: qRbac.read
    .input(suffixPrefixesStatsSchema.optional())
    .query(({ ctx, input }) => getSuffixPrefixesStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getSuffixPrefixSchema)
    .query(({ ctx, input }) => getSuffixPrefixById(ctx.db, input)),

  create: qRbac.create
    .input(createSuffixPrefixSchema)
    .mutation(({ ctx, input }) => createSuffixPrefix(ctx.db, input)),

  update: qRbac.update
    .input(updateSuffixPrefixSchema)
    .mutation(({ ctx, input }) => updateSuffixPrefix(ctx.db, input)),

  delete: qRbac.delete
    .input(deleteSuffixPrefixSchema)
    .mutation(({ ctx, input }) => deleteSuffixPrefix(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteSuffixPrefixesSchema)
    .mutation(({ ctx, input }) => bulkDeleteSuffixPrefixes(ctx.db, input)),

  import: qRbac.manage
    .input(importSuffixPrefixesSchema)
    .mutation(({ ctx, input }) => importSuffixPrefixes(ctx.db, input)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleSuffixPrefixActive(ctx.db, input)),
})
