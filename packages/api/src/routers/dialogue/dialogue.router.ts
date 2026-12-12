import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createDialogueSchema,
  deleteDialogueSchema,
  getDialogueSchema,
  listDialoguesSchema,
  updateDialogueSchema,
  bulkDeleteDialoguesSchema,
  importDialoguesSchema,
  dialoguesStatsSchema,
} from "./dialogue.schema"
import {
  createDialogue,
  deleteDialogue,
  getDialogueById,
  listDialogues,
  updateDialogue,
  bulkDeleteDialogues,
  importDialogues,
  getDialoguesStats,
  bulkToggleDialogueActive,
} from "./dialogue.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const dialogueRouter = createTRPCRouter({
  list: qRbac.read
    .input(listDialoguesSchema)
    .query(({ ctx, input }) => listDialogues(ctx.db, input)),

  stats: qRbac.read
    .input(dialoguesStatsSchema.optional())
    .query(({ ctx, input }) => getDialoguesStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getDialogueSchema)
    .query(({ ctx, input }) => getDialogueById(ctx.db, input)),

  create: qRbac.create
    .input(createDialogueSchema)
    .mutation(({ ctx, input }) => createDialogue(ctx.db, input)),

  update: qRbac.update
    .input(updateDialogueSchema)
    .mutation(({ ctx, input }) => updateDialogue(ctx.db, input)),

  delete: qRbac.delete
    .input(deleteDialogueSchema)
    .mutation(({ ctx, input }) => deleteDialogue(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteDialoguesSchema)
    .mutation(({ ctx, input }) => bulkDeleteDialogues(ctx.db, input)),

  import: qRbac.manage
    .input(importDialoguesSchema)
    .mutation(({ ctx, input }) => importDialogues(ctx.db, input)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleDialogueActive(ctx.db, input)),
})
