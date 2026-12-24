import {
  createTRPCRouter,
  rateLimitMiddleware,
  tenantMemberProcedure,
  tenantTeacherProcedure,
} from "../../trpc"
import {
  browseMcqsSchema,
  createOnlineExamSchema,
  examIdInputSchema,
  getMcqFilterOptionsSchema,
  getOnlineExamByIdSchema,
  listOnlineExamsSchema,
  randomMcqIdsSchema,
  removeExamQuestionSchema,
  replaceExamMcqsSchema,
  updateOnlineExamSchema,
} from "./online-exam.schema"
import {
  browseMcqs,
  createOnlineExam,
  deleteOnlineExam,
  endOnlineExam,
  getExamMonitor,
  getExamResults,
  getMcqFilterOptions,
  getOnlineExamById,
  getOnlineExamStats,
  listEligibleMcqPapers,
  listOnlineExams,
  pickRandomMcqIds,
  publishOnlineExam,
  removeExamQuestion,
  replaceExamMcqs,
  updateOnlineExam,
} from "./online-exam.service"

export const onlineExamRouter = createTRPCRouter({
  stats: tenantMemberProcedure.query(async ({ ctx }) => {
    const stats = await getOnlineExamStats(ctx.tenantDb)
    return {
      ...stats,
      tenantSlug: ctx.tenant.slug,
    }
  }),

  list: tenantMemberProcedure
    .input(listOnlineExamsSchema)
    .query(({ ctx, input }) => listOnlineExams(ctx.tenantDb, input)),

  byId: tenantMemberProcedure
    .input(getOnlineExamByIdSchema)
    .query(({ ctx, input }) => getOnlineExamById(ctx.tenantDb, ctx.db, input.id)),

  eligibleMcqPapers: tenantMemberProcedure.query(({ ctx }) =>
    listEligibleMcqPapers(ctx.tenantDb),
  ),

  create: tenantTeacherProcedure
    .input(createOnlineExamSchema)
    .mutation(({ ctx, input }) =>
      createOnlineExam(
        ctx.tenantDb,
        ctx.db,
        ctx.tenant.id,
        ctx.session.user.id,
        input,
      ),
    ),

  update: tenantTeacherProcedure
    .input(updateOnlineExamSchema)
    .mutation(({ ctx, input }) =>
      updateOnlineExam(ctx.tenantDb, ctx.session.user.id, input),
    ),

  publish: tenantTeacherProcedure
    .input(examIdInputSchema)
    .mutation(({ ctx, input }) => publishOnlineExam(ctx.tenantDb, input.id)),

  endEarly: tenantTeacherProcedure
    .input(examIdInputSchema)
    .mutation(({ ctx, input }) => endOnlineExam(ctx.tenantDb, input.id)),

  delete: tenantTeacherProcedure
    .input(examIdInputSchema)
    .mutation(({ ctx, input }) => deleteOnlineExam(ctx.tenantDb, input.id)),

  monitor: tenantMemberProcedure
    .input(examIdInputSchema)
    .query(({ ctx, input }) => getExamMonitor(ctx.tenantDb, input.id)),

  results: tenantMemberProcedure
    .input(examIdInputSchema)
    .query(({ ctx, input }) => getExamResults(ctx.tenantDb, input.id)),

  browseMcqs: tenantMemberProcedure
    .use(
      rateLimitMiddleware([
        {
          scope: "online-exam:browse-mcqs:user",
          limit: 25,
          windowMs: 60_000,
          key: "tenant-user",
        },
        {
          scope: "online-exam:browse-mcqs:tenant",
          limit: 80,
          windowMs: 60_000,
          key: "tenant",
        },
      ]),
    )
    .input(browseMcqsSchema)
    .query(({ ctx, input }) =>
      browseMcqs(ctx.db, ctx.tenant.id, input, ctx.session.user.id),
    ),

  mcqFilterOptions: tenantMemberProcedure
    .input(getMcqFilterOptionsSchema)
    .query(({ ctx, input }) =>
      getMcqFilterOptions(ctx.db, ctx.tenant.id, input.subjectId),
    ),

  replaceExamMcqs: tenantTeacherProcedure
    .input(replaceExamMcqsSchema)
    .mutation(({ ctx, input }) =>
      replaceExamMcqs(
        ctx.tenantDb,
        ctx.db,
        ctx.tenant.id,
        ctx.session.user.id,
        input,
      ),
    ),

  randomMcqIds: tenantTeacherProcedure
    .use(
      rateLimitMiddleware({
        scope: "online-exam:random-mcq-ids",
        limit: 10,
        windowMs: 60_000,
        key: "tenant-user",
      }),
    )
    .input(randomMcqIdsSchema)
    .mutation(({ ctx, input }) =>
      pickRandomMcqIds(ctx.db, ctx.tenant.id, input),
    ),

  removeQuestion: tenantTeacherProcedure
    .input(removeExamQuestionSchema)
    .mutation(({ ctx, input }) =>
      removeExamQuestion(
        ctx.tenantDb,
        ctx.db,
        ctx.tenant.id,
        ctx.session.user.id,
        input,
      ),
    ),
})
