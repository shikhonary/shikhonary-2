import { MODULE_KEYS, ACTIONS } from "@workspace/utils"
import { db } from "@workspace/db/main"
import { createTRPCRouter, protectedProcedure, rbacProcedure } from "../../trpc"
import {
  createAcademicClassSchema,
  deleteAcademicClassSchema,
  getAcademicClassSchema,
  listAcademicClassesSchema,
  updateAcademicClassSchema,
  classStatsSchema,
} from "./academic-class.schema"
import {
  createAcademicClass,
  deleteAcademicClass,
  getAcademicClassById,
  listAcademicClasses,
  updateAcademicClass,
  toggleAcademicClassStatus,
  getAcademicClassStats,
} from "./academic-class.service"

export const academicClassRouter = createTRPCRouter({
  list: protectedProcedure
    .input(listAcademicClassesSchema)
    .query(({ input }) => listAcademicClasses(db, input)),

  stats: protectedProcedure
    .input(classStatsSchema.optional())
    .query(({ input }) => getAcademicClassStats(db, input)),

  byId: protectedProcedure
    .input(getAcademicClassSchema)
    .query(({ input }) => getAcademicClassById(db, input)),

  create: rbacProcedure(MODULE_KEYS.ACADEMIC_CLASS, ACTIONS.CREATE)
    .input(createAcademicClassSchema)
    .mutation(({ ctx, input }) => createAcademicClass(ctx.db, input)),

  update: rbacProcedure(MODULE_KEYS.ACADEMIC_CLASS, ACTIONS.UPDATE)
    .input(updateAcademicClassSchema)
    .mutation(({ ctx, input }) => updateAcademicClass(ctx.db, input)),

  toggleStatus: rbacProcedure(MODULE_KEYS.ACADEMIC_CLASS, ACTIONS.UPDATE)
    .input(getAcademicClassSchema)
    .mutation(({ ctx, input }) => toggleAcademicClassStatus(ctx.db, input)),

  delete: rbacProcedure(MODULE_KEYS.ACADEMIC_CLASS, ACTIONS.DELETE)
    .input(deleteAcademicClassSchema)
    .mutation(({ ctx, input }) => deleteAcademicClass(ctx.db, input)),
})
