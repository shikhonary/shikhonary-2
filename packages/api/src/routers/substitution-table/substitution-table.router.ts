import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createSubstitutionTableSchema,
  deleteSubstitutionTableSchema,
  getSubstitutionTableSchema,
  listSubstitutionTablesSchema,
  updateSubstitutionTableSchema,
  bulkDeleteSubstitutionTablesSchema,
  importSubstitutionTablesSchema,
  substitutionTableStatsSchema,
} from "./substitution-table.schema"
import {
  createSubstitutionTable,
  deleteSubstitutionTable,
  getSubstitutionTableById,
  listSubstitutionTables,
  updateSubstitutionTable,
  bulkDeleteSubstitutionTables,
  importSubstitutionTables,
  getSubstitutionTableStats,
  bulkToggleSubstitutionTableActive,
} from "./substitution-table.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const substitutionTableRouter = createTRPCRouter({
  list: qRbac.read
    .input(listSubstitutionTablesSchema)
    .query(({ ctx, input }) => listSubstitutionTables(ctx.db, input)),

  stats: qRbac.read
    .input(substitutionTableStatsSchema.optional())
    .query(({ ctx, input }) => getSubstitutionTableStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getSubstitutionTableSchema)
    .query(({ ctx, input }) => getSubstitutionTableById(ctx.db, input)),

  create: qRbac.create
    .input(createSubstitutionTableSchema)
    .mutation(({ ctx, input }) => createSubstitutionTable(ctx.db, input)),

  update: qRbac.update
    .input(updateSubstitutionTableSchema)
    .mutation(({ ctx, input }) => updateSubstitutionTable(ctx.db, input)),

  delete: qRbac.delete
    .input(deleteSubstitutionTableSchema)
    .mutation(({ ctx, input }) => deleteSubstitutionTable(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteSubstitutionTablesSchema)
    .mutation(({ ctx, input }) => bulkDeleteSubstitutionTables(ctx.db, input)),

  import: qRbac.manage
    .input(importSubstitutionTablesSchema)
    .mutation(({ ctx, input }) => importSubstitutionTables(ctx.db, input)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleSubstitutionTableActive(ctx.db, input)),
})
