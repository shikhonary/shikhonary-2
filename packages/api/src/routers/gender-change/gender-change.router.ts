import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createGenderChangeSchema,
  deleteGenderChangeSchema,
  getGenderChangeSchema,
  listGenderChangeSchema,
  updateGenderChangeSchema,
  bulkDeleteGenderChangeSchema,
  importGenderChangeSchema,
  genderChangeStatsSchema,
} from "./gender-change.schema"
import {
  createGenderChange,
  deleteGenderChange,
  getGenderChangeById,
  listGenderChange,
  updateGenderChange,
  bulkDeleteGenderChange,
  importGenderChange,
  getGenderChangeStats,
  bulkToggleGenderChangeActive,
} from "./gender-change.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const genderChangeRouter = createTRPCRouter({
  list: qRbac.read
    .input(listGenderChangeSchema)
    .query(({ ctx, input }) => listGenderChange(ctx.db, input)),

  stats: qRbac.read
    .input(genderChangeStatsSchema.optional())
    .query(({ ctx, input }) => getGenderChangeStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getGenderChangeSchema)
    .query(({ ctx, input }) => getGenderChangeById(ctx.db, input)),

  create: qRbac.create
    .input(createGenderChangeSchema)
    .mutation(({ ctx, input }) => createGenderChange(ctx.db, input)),

  update: qRbac.update
    .input(updateGenderChangeSchema)
    .mutation(({ ctx, input }) => updateGenderChange(ctx.db, input)),

  delete: qRbac.delete
    .input(deleteGenderChangeSchema)
    .mutation(({ ctx, input }) => deleteGenderChange(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteGenderChangeSchema)
    .mutation(({ ctx, input }) => bulkDeleteGenderChange(ctx.db, input)),

  import: qRbac.manage
    .input(importGenderChangeSchema)
    .mutation(({ ctx, input }) => importGenderChange(ctx.db, input)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleGenderChangeActive(ctx.db, input)),
})
