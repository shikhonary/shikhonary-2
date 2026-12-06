import { db } from "@workspace/db/main"
import {
  createTRPCRouter,
  publicProcedure,
  rateLimitMiddleware,
  tenantMemberProcedure,
} from "../../trpc"
import {
  listQuestionBankSchema,
  getQuestionDetailsSchema,
  getQuestionBankStatsSchema,
  getFilterOptionsSchema,
  getClassDetailsSchema,
  getSubjectDetailsSchema,
} from "./question-bank.schema"
import {
  listQuestions,
  getQuestionStats,
  getQuestionDetails,
  getFilterOptions,
  getClassesWithStats,
  getClassDetails,
  getSubjectDetails,
  getPublicQuestionBankSummary,
  getPublicRecentQuestionActivity,
} from "./question-bank.service"

export const questionBankRouter = createTRPCRouter({
  publicSummary: publicProcedure
    .use(
      rateLimitMiddleware({
        scope: "question-bank:public-summary",
        limit: 30,
        windowMs: 60_000,
        key: "ip",
      }),
    )
    .query(() => getPublicQuestionBankSummary(db)),

  publicRecentActivity: publicProcedure
    .use(
      rateLimitMiddleware({
        scope: "question-bank:public-activity",
        limit: 30,
        windowMs: 60_000,
        key: "ip",
      }),
    )
    .query(() => getPublicRecentQuestionActivity(db)),

  getClasses: tenantMemberProcedure.query(({ ctx }) =>
    getClassesWithStats(ctx.db)
  ),

  classDetails: tenantMemberProcedure
    .input(getClassDetailsSchema)
    .query(({ ctx, input }) => getClassDetails(ctx.db, input)),

  subjectDetails: tenantMemberProcedure
    .input(getSubjectDetailsSchema)
    .query(({ ctx, input }) => getSubjectDetails(ctx.db, input)),

  list: tenantMemberProcedure
    .use(
      rateLimitMiddleware([
        {
          scope: "question-bank:list:user",
          limit: 25,
          windowMs: 60_000,
          key: "tenant-user",
        },
        {
          scope: "question-bank:list:tenant",
          limit: 80,
          windowMs: 60_000,
          key: "tenant",
        },
      ]),
    )
    .input(listQuestionBankSchema)
    .query(({ ctx, input }) =>
      listQuestions(ctx.db, input, {
        tenantId: ctx.tenant.id,
        userId: ctx.session.user.id,
      }),
    ),

  stats: tenantMemberProcedure
    .input(getQuestionBankStatsSchema.optional())
    .query(({ ctx, input }) => getQuestionStats(ctx.db, input ?? {})),

  byId: tenantMemberProcedure
    .use(
      rateLimitMiddleware({
        scope: "question-bank:by-id:user",
        limit: 30,
        windowMs: 60_000,
        key: "tenant-user",
      }),
    )
    .input(getQuestionDetailsSchema)
    .query(({ ctx, input }) =>
      getQuestionDetails(ctx.db, input, {
        tenantId: ctx.tenant.id,
        userId: ctx.session.user.id,
      }),
    ),

  filterOptions: tenantMemberProcedure
    .input(getFilterOptionsSchema.optional())
    .query(({ ctx, input }) => getFilterOptions(ctx.db, input ?? {})),
})


