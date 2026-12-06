import {
  createTRPCRouter,
  tenantTeacherProcedure,
  rateLimitMiddleware,
} from "../../trpc"
import {
  checkQuickScanQuotaSchema,
  createOmrSessionSchema,
  deleteOmrSessionSchema,
  deleteScanRecordSchema,
  getOmrSessionSchema,
  listOmrSessionsSchema,
  overrideScanResultSchema,
  prepareScanBatchSchema,
  pruneScanPreviewsSchema,
  recordQuickVerifyBatchSchema,
  recordScanBatchSchema,
  updateOmrAnswerKeySchema,
} from "./omr.schema"
import {
  checkQuickScanQuota,
  createOmrSession,
  deleteOmrSession,
  deleteScanRecord,
  getOmrSessionById,
  listOmrSessions,
  listOmrSourceExams,
  listOmrSourcePapers,
  overrideScanResult,
  prepareScanBatch,
  pruneScanPreviews,
  recordQuickVerifyBatch,
  recordScanBatch,
  updateOmrAnswerKey,
} from "./omr.service"

export const omrRouter = createTRPCRouter({
  listSourcePapers: tenantTeacherProcedure.query(({ ctx }) =>
    listOmrSourcePapers(ctx.tenantDb),
  ),

  listSourceExams: tenantTeacherProcedure.query(({ ctx }) =>
    listOmrSourceExams(ctx.tenantDb),
  ),

  listSessions: tenantTeacherProcedure
    .input(listOmrSessionsSchema)
    .query(({ ctx, input }) => listOmrSessions(ctx.tenantDb, input)),

  getSessionById: tenantTeacherProcedure
    .input(getOmrSessionSchema)
    .query(({ ctx, input }) => getOmrSessionById(ctx.tenantDb, input)),

  createSession: tenantTeacherProcedure
    .input(createOmrSessionSchema)
    .mutation(({ ctx, input }) =>
      createOmrSession(ctx.tenantDb, ctx.db, ctx.session.user.id, input),
    ),

  updateAnswerKey: tenantTeacherProcedure
    .input(updateOmrAnswerKeySchema)
    .mutation(({ ctx, input }) => updateOmrAnswerKey(ctx.tenantDb, input)),

  prepareScanBatch: tenantTeacherProcedure
    .use(
      rateLimitMiddleware({
        scope: "omr:trpc:scan",
        limit: 20,
        windowMs: 60_000,
        key: "tenant-user",
      }),
    )
    .input(prepareScanBatchSchema)
    .mutation(({ ctx, input }) =>
      prepareScanBatch(ctx.db, ctx.tenantDb, ctx.tenant.id, input),
    ),

  checkQuickScanQuota: tenantTeacherProcedure
    .use(
      rateLimitMiddleware({
        scope: "omr:trpc:scan",
        limit: 20,
        windowMs: 60_000,
        key: "tenant-user",
      }),
    )
    .input(checkQuickScanQuotaSchema)
    .mutation(({ ctx, input }) =>
      checkQuickScanQuota(ctx.db, ctx.tenantDb, ctx.tenant.id, input),
    ),

  recordScanBatch: tenantTeacherProcedure
    .use(
      rateLimitMiddleware({
        scope: "omr:trpc:scan",
        limit: 20,
        windowMs: 60_000,
        key: "tenant-user",
      }),
    )
    .input(recordScanBatchSchema)
    .mutation(({ ctx, input }) =>
      recordScanBatch(ctx.db, ctx.tenantDb, ctx.tenant.id, ctx.session.user.id, input),
    ),

  recordQuickVerifyBatch: tenantTeacherProcedure
    .use(
      rateLimitMiddleware({
        scope: "omr:trpc:scan",
        limit: 20,
        windowMs: 60_000,
        key: "tenant-user",
      }),
    )
    .input(recordQuickVerifyBatchSchema)
    .mutation(({ ctx, input }) =>
      recordQuickVerifyBatch(
        ctx.db,
        ctx.tenantDb,
        ctx.tenant.id,
        ctx.session.user.id,
        input,
      ),
    ),

  overrideScanResult: tenantTeacherProcedure
    .input(overrideScanResultSchema)
    .mutation(({ ctx, input }) =>
      overrideScanResult(ctx.tenantDb, ctx.session.user.id, input),
    ),

  deleteScanRecord: tenantTeacherProcedure
    .input(deleteScanRecordSchema)
    .mutation(({ ctx, input }) => deleteScanRecord(ctx.tenantDb, input)),

  deleteSession: tenantTeacherProcedure
    .input(deleteOmrSessionSchema)
    .mutation(({ ctx, input }) => deleteOmrSession(ctx.tenantDb, input)),

  pruneScanPreviews: tenantTeacherProcedure
    .input(pruneScanPreviewsSchema)
    .mutation(({ ctx, input }) => pruneScanPreviews(ctx.tenantDb, input)),
})
