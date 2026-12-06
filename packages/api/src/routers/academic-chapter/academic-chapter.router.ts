import { MODULE_KEYS, ACTIONS } from "@workspace/utils"
import { db } from "@workspace/db/main"
import { createTRPCRouter, protectedProcedure, rbacProcedure } from "../../trpc"
import {
  createAcademicChapterSchema,
  deleteAcademicChapterSchema,
  getAcademicChapterSchema,
  listAcademicChaptersSchema,
  updateAcademicChapterSchema,
  chapterStatsSchema,
  bulkDeleteAcademicChaptersSchema,
} from "./academic-chapter.schema"
import {
  createAcademicChapter,
  deleteAcademicChapter,
  getAcademicChapterById,
  listAcademicChapters,
  updateAcademicChapter,
  toggleAcademicChapterStatus,
  getAcademicChapterStats,
  bulkDeleteAcademicChapters,
} from "./academic-chapter.service"

export const academicChapterRouter = createTRPCRouter({
  list: protectedProcedure
    .input(listAcademicChaptersSchema)
    .query(({ input }) => listAcademicChapters(db, input)),

  stats: protectedProcedure
    .input(chapterStatsSchema)
    .query(({ input }) => getAcademicChapterStats(db, input)),

  byId: protectedProcedure
    .input(getAcademicChapterSchema)
    .query(({ input }) => getAcademicChapterById(db, input)),

  create: rbacProcedure(MODULE_KEYS.ACADEMIC_CHAPTER, ACTIONS.CREATE)
    .input(createAcademicChapterSchema)
    .mutation(({ ctx, input }) => createAcademicChapter(ctx.db, input)),

  update: rbacProcedure(MODULE_KEYS.ACADEMIC_CHAPTER, ACTIONS.UPDATE)
    .input(updateAcademicChapterSchema)
    .mutation(({ ctx, input }) => updateAcademicChapter(ctx.db, input)),

  toggleStatus: rbacProcedure(MODULE_KEYS.ACADEMIC_CHAPTER, ACTIONS.UPDATE)
    .input(getAcademicChapterSchema)
    .mutation(({ ctx, input }) => toggleAcademicChapterStatus(ctx.db, input)),

  delete: rbacProcedure(MODULE_KEYS.ACADEMIC_CHAPTER, ACTIONS.DELETE)
    .input(deleteAcademicChapterSchema)
    .mutation(({ ctx, input }) => deleteAcademicChapter(ctx.db, input)),

  bulkDelete: rbacProcedure(MODULE_KEYS.ACADEMIC_CHAPTER, ACTIONS.MANAGE)
    .input(bulkDeleteAcademicChaptersSchema)
    .mutation(({ ctx, input }) => bulkDeleteAcademicChapters(ctx.db, input)),
})
