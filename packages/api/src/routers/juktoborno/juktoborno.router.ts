import { bulkToggleActiveSchema } from "../../schemas/common"
import { z } from "zod"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createJuktobornoSchema,
  deleteJuktobornoSchema,
  getJuktobornoSchema,
  listJuktobornoSchema,
  updateJuktobornoSchema,
  bulkDeleteJuktobornoSchema,
  toggleJuktobornoActiveSchema,
  importJuktobornoSchema,
  juktobornoStatsSchema,
} from "./juktoborno.schema"
import {
  createJuktoborno,
  deleteJuktoborno,
  getJuktobornoById,
  listJuktoborno,
  updateJuktoborno,
  bulkDeleteJuktoborno,
  toggleJuktobornoActive,
  getBoardYears,
  importJuktoborno,
  getJuktobornoStats,
  bulkToggleJuktobornoActive,
} from "./juktoborno.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const juktobornoRouter = createTRPCRouter({
  list: qRbac.read
    .input(listJuktobornoSchema)
    .query(({ ctx, input }) => listJuktoborno(ctx.db, input)),

  stats: qRbac.read
    .input(juktobornoStatsSchema.optional())
    .query(({ ctx, input }) => getJuktobornoStats(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getJuktobornoSchema)
    .query(({ ctx, input }) => getJuktobornoById(ctx.db, input)),

  create: qRbac.create
    .input(createJuktobornoSchema)
    .mutation(({ ctx, input }) => createJuktoborno(ctx.db, input, ctx.session?.user?.id)),

  update: qRbac.update
    .input(updateJuktobornoSchema)
    .mutation(({ ctx, input }) => updateJuktoborno(ctx.db, input, ctx.session?.user?.id)),

  delete: qRbac.delete
    .input(deleteJuktobornoSchema)
    .mutation(({ ctx, input }) => deleteJuktoborno(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteJuktobornoSchema)
    .mutation(({ ctx, input }) => bulkDeleteJuktoborno(ctx.db, input)),

  toggleActive: qRbac.update
    .input(toggleJuktobornoActiveSchema)
    .mutation(({ ctx, input }) => toggleJuktobornoActive(ctx.db, input, ctx.session?.user?.id)),

  boardYears: qRbac.read
    .input(
      z.object({
        subjectId: z.string(),
        chapterId: z.string().optional(),
        academicChapterId: z.string().optional(),
      })
    )
    .query(({ ctx, input }) => getBoardYears(ctx.db, input)),

  import: qRbac.manage
    .input(importJuktobornoSchema)
    .mutation(({ ctx, input }) => importJuktoborno(ctx.db, input, ctx.session?.user?.id)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleJuktobornoActive(ctx.db, input)),
})
