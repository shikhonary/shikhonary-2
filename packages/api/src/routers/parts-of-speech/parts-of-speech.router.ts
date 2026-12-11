import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createPartsOfSpeechSchema,
  deletePartsOfSpeechSchema,
  getPartsOfSpeechSchema,
  listPartsOfSpeechSchema,
  updatePartsOfSpeechSchema,
  bulkDeletePartsOfSpeechSchema,
  importPartsOfSpeechSchema,
  partsOfSpeechStatsSchema,
} from "./parts-of-speech.schema"
import {
  createPartsOfSpeech,
  deletePartsOfSpeech,
  getPartsOfSpeechById,
  listPartsOfSpeech,
  updatePartsOfSpeech,
  bulkDeletePartsOfSpeech,
  importPartsOfSpeech,
  getPartsOfSpeechStats,
  bulkTogglePartsOfSpeechActive,
} from "./parts-of-speech.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const partsOfSpeechRouter = createTRPCRouter({
  list: qRbac.read
    .input(listPartsOfSpeechSchema)
    .query(({ ctx, input }) => listPartsOfSpeech(ctx.db, input)),

  stats: qRbac.read
    .input(partsOfSpeechStatsSchema.optional())
    .query(({ ctx, input }) => getPartsOfSpeechStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getPartsOfSpeechSchema)
    .query(({ ctx, input }) => getPartsOfSpeechById(ctx.db, input)),

  create: qRbac.create
    .input(createPartsOfSpeechSchema)
    .mutation(({ ctx, input }) => createPartsOfSpeech(ctx.db, input)),

  update: qRbac.update
    .input(updatePartsOfSpeechSchema)
    .mutation(({ ctx, input }) => updatePartsOfSpeech(ctx.db, input)),

  delete: qRbac.delete
    .input(deletePartsOfSpeechSchema)
    .mutation(({ ctx, input }) => deletePartsOfSpeech(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeletePartsOfSpeechSchema)
    .mutation(({ ctx, input }) => bulkDeletePartsOfSpeech(ctx.db, input)),

  import: qRbac.manage
    .input(importPartsOfSpeechSchema)
    .mutation(({ ctx, input }) => importPartsOfSpeech(ctx.db, input)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkTogglePartsOfSpeechActive(ctx.db, input)),
})
