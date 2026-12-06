import { MODULE_KEYS, ACTIONS } from "@workspace/utils"
import { db } from "@workspace/db/main"
import { createTRPCRouter, protectedProcedure, rbacProcedure } from "../../trpc"
import {
  createAcademicSubjectSchema,
  deleteAcademicSubjectSchema,
  getAcademicSubjectSchema,
  listAcademicSubjectsSchema,
  updateAcademicSubjectSchema,
  saveSubjectQuestionTypesSchema,
  subjectStatsSchema,
} from "./academic-subject.schema"
import {
  createAcademicSubject,
  deleteAcademicSubject,
  getAcademicSubjectById,
  listAcademicSubjects,
  updateAcademicSubject,
  toggleAcademicSubjectStatus,
  saveSubjectQuestionTypes,
  getAcademicSubjectStats,
} from "./academic-subject.service"

export const academicSubjectRouter = createTRPCRouter({
  list: protectedProcedure
    .input(listAcademicSubjectsSchema)
    .query(({ input }) => listAcademicSubjects(db, input)),

  stats: protectedProcedure
    .input(subjectStatsSchema.optional())
    .query(({ input }) => getAcademicSubjectStats(db, input)),

  byId: protectedProcedure
    .input(getAcademicSubjectSchema)
    .query(({ input }) => getAcademicSubjectById(db, input)),

  create: rbacProcedure(MODULE_KEYS.ACADEMIC_SUBJECT, ACTIONS.CREATE)
    .input(createAcademicSubjectSchema)
    .mutation(({ ctx, input }) => createAcademicSubject(ctx.db, input)),

  update: rbacProcedure(MODULE_KEYS.ACADEMIC_SUBJECT, ACTIONS.UPDATE)
    .input(updateAcademicSubjectSchema)
    .mutation(({ ctx, input }) => updateAcademicSubject(ctx.db, input)),

  toggleStatus: rbacProcedure(MODULE_KEYS.ACADEMIC_SUBJECT, ACTIONS.UPDATE)
    .input(getAcademicSubjectSchema)
    .mutation(({ ctx, input }) => toggleAcademicSubjectStatus(ctx.db, input)),

  delete: rbacProcedure(MODULE_KEYS.ACADEMIC_SUBJECT, ACTIONS.DELETE)
    .input(deleteAcademicSubjectSchema)
    .mutation(({ ctx, input }) => deleteAcademicSubject(ctx.db, input)),

  saveQuestionTypes: rbacProcedure(MODULE_KEYS.ACADEMIC_SUBJECT, ACTIONS.MANAGE)
    .input(saveSubjectQuestionTypesSchema)
    .mutation(({ ctx, input }) => saveSubjectQuestionTypes(ctx.db, input)),
})
