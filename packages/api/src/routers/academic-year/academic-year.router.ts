import { MODULE_KEYS, ACTIONS } from "@workspace/utils"
import { createTRPCRouter, rbacProcedure } from "../../trpc"
import {
  createAcademicYearSchema,
  deleteAcademicYearSchema,
  getAcademicYearSchema,
  listAcademicYearsSchema,
  updateAcademicYearSchema,
  yearStatsSchema,
} from "./academic-year.schema"
import {
  createAcademicYear,
  deleteAcademicYear,
  getAcademicYearById,
  getAcademicYearStats,
  listAcademicYears,
  updateAcademicYear,
  toggleAcademicYearStatus,
} from "./academic-year.service"

export const academicYearRouter = createTRPCRouter({
  list: rbacProcedure(MODULE_KEYS.ACADEMIC_YEAR, ACTIONS.READ)
    .input(listAcademicYearsSchema)
    .query(({ ctx, input }) => listAcademicYears(ctx.db, input)),

  stats: rbacProcedure(MODULE_KEYS.ACADEMIC_YEAR, ACTIONS.READ)
    .input(yearStatsSchema)
    .query(({ ctx, input }) => getAcademicYearStats(ctx.db, input)),

  byId: rbacProcedure(MODULE_KEYS.ACADEMIC_YEAR, ACTIONS.READ)
    .input(getAcademicYearSchema)
    .query(({ ctx, input }) => getAcademicYearById(ctx.db, input)),

  create: rbacProcedure(MODULE_KEYS.ACADEMIC_YEAR, ACTIONS.CREATE)
    .input(createAcademicYearSchema)
    .mutation(({ ctx, input }) => createAcademicYear(ctx.db, input)),

  update: rbacProcedure(MODULE_KEYS.ACADEMIC_YEAR, ACTIONS.UPDATE)
    .input(updateAcademicYearSchema)
    .mutation(({ ctx, input }) => updateAcademicYear(ctx.db, input)),

  toggleStatus: rbacProcedure(MODULE_KEYS.ACADEMIC_YEAR, ACTIONS.UPDATE)
    .input(getAcademicYearSchema)
    .mutation(({ ctx, input }) => toggleAcademicYearStatus(ctx.db, input)),

  delete: rbacProcedure(MODULE_KEYS.ACADEMIC_YEAR, ACTIONS.DELETE)
    .input(deleteAcademicYearSchema)
    .mutation(({ ctx, input }) => deleteAcademicYear(ctx.db, input)),
})
