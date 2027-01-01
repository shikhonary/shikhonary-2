import { db } from "@workspace/db"
import {
  createTRPCRouter,
  publicProcedure,
  tenantMemberProcedure,
  tenantTeacherProcedure,
} from "../../trpc"
import {
  createGateSchema,
  createStudentSchema,
  createTeacherSchema,
  deleteMemberSchema,
  getGatePublicInfoSchema,
  listAttendanceLogsSchema,
  submitScanBatchSchema,
  toggleGateSchema,
} from "./attendance.schema"
import {
  createAttendanceGate,
  createAttendanceStudent,
  createAttendanceTeacher,
  deleteAttendanceStudent,
  deleteAttendanceTeacher,
  getAttendanceOverview,
  getGatePublicInfo,
  listAttendanceGates,
  listAttendanceMembers,
  submitScanBatch,
  toggleAttendanceGate,
} from "./attendance.service"

export const attendanceRouter = createTRPCRouter({
  overview: tenantMemberProcedure
    .input(listAttendanceLogsSchema.default({}))
    .query(({ ctx, input }) => getAttendanceOverview(ctx.tenantDb, input)),

  listMembers: tenantMemberProcedure.query(({ ctx }) =>
    listAttendanceMembers(ctx.tenantDb)
  ),

  createStudent: tenantTeacherProcedure
    .input(createStudentSchema)
    .mutation(({ ctx, input }) => createAttendanceStudent(ctx.tenantDb, input)),

  createTeacher: tenantTeacherProcedure
    .input(createTeacherSchema)
    .mutation(({ ctx, input }) => createAttendanceTeacher(ctx.tenantDb, input)),

  deleteStudent: tenantTeacherProcedure
    .input(deleteMemberSchema)
    .mutation(({ ctx, input }) => deleteAttendanceStudent(ctx.tenantDb, input.id)),

  deleteTeacher: tenantTeacherProcedure
    .input(deleteMemberSchema)
    .mutation(({ ctx, input }) => deleteAttendanceTeacher(ctx.tenantDb, input.id)),

  listGates: tenantMemberProcedure.query(({ ctx }) =>
    listAttendanceGates(ctx.tenantDb)
  ),

  createGate: tenantTeacherProcedure
    .input(createGateSchema)
    .mutation(({ ctx, input }) => createAttendanceGate(ctx.tenantDb, input)),

  toggleGate: tenantTeacherProcedure
    .input(toggleGateSchema)
    .mutation(({ ctx, input }) =>
      toggleAttendanceGate(ctx.tenantDb, input.id, input.isActive)
    ),

  // Public gate scanner endpoints (protected by active gateToken)
  getGatePublicInfo: publicProcedure
    .input(getGatePublicInfoSchema)
    .query(({ input }) => getGatePublicInfo(db, input)),

  submitScanBatch: publicProcedure
    .input(submitScanBatchSchema)
    .mutation(({ input }) => submitScanBatch(db, input)),
})
