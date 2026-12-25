import { auth } from "@workspace/auth/server"
import { checkAndConsumeResourceQuota } from "../subscription/quota-enforcer.helper"
import {
  createTRPCRouter,
  tenantMemberProcedure,
  tenantTeacherProcedure,
  publicTenantProcedure,
  rateLimitMiddleware,
} from "../../trpc"
import {
  listQuestionPapersSchema,
  getQuestionPaperSchema,
  createQuestionPaperSchema,
  createQuestionPaperFullSchema,
  updateQuestionPaperSchema,
  deleteQuestionPaperSchema,
  duplicateQuestionPaperSchema,
  saveAsTemplateSchema,
  createFromTemplateSchema,
  listTemplatesSchema,
  generateAnswerPaperSchema,
  addQuestionPaperQuestionSchema,
  removeQuestionPaperQuestionSchema,
  reorderQuestionPaperQuestionsSchema,
  reorderSectionSlotsSchema,
  upsertQuestionPaperSectionSchema,
  deleteQuestionPaperSectionSchema,
  upsertQuestionPaperSubSectionSchema,
  deleteQuestionPaperSubSectionSchema,
  upsertQuestionPaperSubjectSchema,
  deleteQuestionPaperSubjectSchema,
  upsertQuestionPaperDistributionSchema,
  deleteQuestionPaperDistributionSchema,
  updateDistributionLabelSchema,
  getDistributionStatusesSchema,
  getAvailableQuestionsSchema,
  getRandomAvailableQuestionsSchema,
  getAvailableBoardYearsSchema,
  getAvailableSourcesSchema,
  bulkAssignQuestionsSchema,
  bulkRemoveQuestionsSchema,
  updateQuestionPaperSettingsSchema,
  patchQuestionPaperSettingsSchema,
  generatePaperSetsSchema,
  addAlternativeQuestionSchema,
  removeAlternativeQuestionSchema,
  swapAlternativeQuestionSchema,
  updateAlternativeQuestionSchema,
  autoFillDistributionSchema,
  replaceQuestionSchema,
  updateQuestionPaperQuestionSchema,
  quickCreateQuestionSchema,
  getQuestionPaperCostBreakdownSchema,
} from "./question-paper.schema"
import {
  listQuestionPapers,
  getQuestionPaperStats,
  getPublicQuestionPaperSummaryById,
  getQuestionPaperById,
  createQuestionPaper,
  createQuestionPaperFull,
  updateQuestionPaper,
  deleteQuestionPaper,
  duplicateQuestionPaper,
  saveAsTemplate,
  createFromTemplate,
  listTemplates,
  generateAnswerQuestionPaper,
  addQuestionPaperQuestion,
  updateQuestionPaperQuestion,
  removeQuestionPaperQuestion,
  reorderQuestionPaperQuestions,
  reorderSectionSlots,
  upsertQuestionPaperSection,
  deleteQuestionPaperSection,
  upsertQuestionPaperSubSection,
  deleteQuestionPaperSubSection,
  upsertQuestionPaperSubject,
  deleteQuestionPaperSubject,
  upsertQuestionPaperDistribution,
  deleteQuestionPaperDistribution,
  updateDistributionLabel,
  getQuestionPaperHistory,
  getQuestionPaperDistributionStatuses,
  getAvailableQuestions,
  getRandomAvailableQuestions,
  getAvailableBoardYears,
  getAvailableSources,
  bulkAssignQuestions,
  bulkRemoveQuestions,
  updateQuestionPaperSettings,
  patchQuestionPaperSettings,
  generatePaperSets,
  addAlternativeQuestion,
  removeAlternativeQuestion,
  swapAlternativeQuestion,
  updateAlternativeQuestion,
  autoFillDistribution,
  replaceQuestion,
  quickCreateQuestion,
  getQuestionPaperCostBreakdown,
} from "./question-paper.service"

export const questionPaperRouter = createTRPCRouter({
  // Queries
  stats: tenantMemberProcedure
    .query(({ ctx }) => getQuestionPaperStats(ctx.tenantDb)),

  list: tenantMemberProcedure
    .input(listQuestionPapersSchema)
    .query(({ ctx, input }) => listQuestionPapers(ctx.tenantDb, input)),

  byId: publicTenantProcedure
    .use(
      rateLimitMiddleware({
        scope: "question-paper:public-by-id",
        limit: 30,
        windowMs: 60_000,
        key: "user-or-ip",
      }),
    )
    .input(getQuestionPaperSchema)
    .query(async ({ ctx, input }) => {
      const session = await auth.api
        .getSession({ headers: ctx.headers })
        .catch(() => null)

      if (session?.user?.id) {
        const membership = await ctx.db.tenantMember.findFirst({
          where: {
            userId: session.user.id,
            tenantId: ctx.tenant.id,
            isActive: true,
          },
          select: { id: true },
        })
        if (membership) {
          return getQuestionPaperById(ctx.db, ctx.tenantDb, input, {
            tenantId: ctx.tenant.id,
            userId: session.user.id,
          })
        }
      }

      return getPublicQuestionPaperSummaryById(ctx.tenantDb, input)
    }),

  getCostBreakdown: tenantMemberProcedure
    .input(getQuestionPaperCostBreakdownSchema)
    .query(({ ctx, input }) =>
      getQuestionPaperCostBreakdown(
        ctx.db,
        ctx.tenantDb,
        input,
        ctx.tenant?.id
      )
    ),

  history: tenantMemberProcedure
    .input(getQuestionPaperSchema)
    .query(({ ctx, input }) => getQuestionPaperHistory(ctx.tenantDb, input)),

  getDistributionStatuses: tenantMemberProcedure
    .input(getDistributionStatusesSchema)
    .query(({ ctx, input }) =>
      getQuestionPaperDistributionStatuses(ctx.db, ctx.tenantDb, input)
    ),

  getAvailableQuestions: tenantMemberProcedure
    .use(
      rateLimitMiddleware([
        {
          scope: "question-paper:available:user",
          limit: 25,
          windowMs: 60_000,
          key: "tenant-user",
        },
        {
          scope: "question-paper:available:tenant",
          limit: 80,
          windowMs: 60_000,
          key: "tenant",
        },
      ]),
    )
    .input(getAvailableQuestionsSchema)
    .query(({ ctx, input }) =>
      getAvailableQuestions(ctx.db, ctx.tenantDb, input, ctx.session?.user?.id, ctx.tenant?.id)
    ),

  getRandomAvailableQuestions: tenantMemberProcedure
    .use(
      rateLimitMiddleware([
        {
          scope: "question-paper:random:user",
          limit: 25,
          windowMs: 60_000,
          key: "tenant-user",
        },
        {
          scope: "question-paper:available:tenant",
          limit: 80,
          windowMs: 60_000,
          key: "tenant",
        },
      ]),
    )
    .input(getRandomAvailableQuestionsSchema)
    .mutation(({ ctx, input }) =>
      getRandomAvailableQuestions(ctx.db, ctx.tenantDb, input, ctx.session?.user?.id, ctx.tenant?.id)
    ),

  getAvailableBoardYears: tenantMemberProcedure
    .use(
      rateLimitMiddleware({
        scope: "question-paper:facets",
        limit: 30,
        windowMs: 60_000,
        key: "tenant-user",
      }),
    )
    .input(getAvailableBoardYearsSchema)
    .query(({ ctx, input }) =>
      getAvailableBoardYears(ctx.db, input, ctx.session?.user?.id, ctx.tenant?.id)
    ),

  getAvailableSources: tenantMemberProcedure
    .use(
      rateLimitMiddleware({
        scope: "question-paper:facets",
        limit: 30,
        windowMs: 60_000,
        key: "tenant-user",
      }),
    )
    .input(getAvailableSourcesSchema)
    .query(({ ctx, input }) =>
      getAvailableSources(ctx.db, input, ctx.session?.user?.id, ctx.tenant?.id)
    ),

  // Mutations (restricted to OWNER, ADMIN, TEACHER)
  create: tenantTeacherProcedure
    .input(createQuestionPaperSchema)
    .mutation(async ({ ctx, input }) => {
      await checkAndConsumeResourceQuota({
        mainDb: ctx.db,
        tenantDb: ctx.tenantDb,
        tenantId: ctx.tenant.id,
        resourceType: "PAPER",
        count: 1,
        description: `ওভারেজ চার্জ: অতিরিক্ত ১টি প্রশ্নপত্র (${input.title})`,
        metadata: { source: "question_paper_create" },
      })
      return createQuestionPaper(ctx.tenantDb, input, ctx.session.user.id)
    }),

  createFull: tenantTeacherProcedure
    .use(
      rateLimitMiddleware({
        scope: "question-paper:heavy",
        limit: 15,
        windowMs: 60_000,
        key: "tenant-user",
      }),
    )
    .input(createQuestionPaperFullSchema)
    .mutation(async ({ ctx, input }) => {
      await checkAndConsumeResourceQuota({
        mainDb: ctx.db,
        tenantDb: ctx.tenantDb,
        tenantId: ctx.tenant.id,
        resourceType: "PAPER",
        count: 1,
        description: `ওভারেজ চার্জ: অতিরিক্ত ১টি প্রশ্নপত্র (${input.title || "নতুন প্রশ্নপত্র"})`,
        metadata: { source: "question_paper_create_full" },
      })
      return createQuestionPaperFull(ctx.db, ctx.tenantDb, input, ctx.session.user.id)
    }),

  update: tenantTeacherProcedure
    .input(updateQuestionPaperSchema)
    .mutation(({ ctx, input }) =>
      updateQuestionPaper(ctx.db, ctx.tenantDb, input, ctx.session.user.id)
    ),

  updateSettings: tenantTeacherProcedure
    .input(updateQuestionPaperSettingsSchema)
    .mutation(({ ctx, input }) =>
      updateQuestionPaperSettings(ctx.db, ctx.tenantDb, input, ctx.tenant.id, ctx.session.user.id)
    ),

  patchSettings: tenantTeacherProcedure
    .input(patchQuestionPaperSettingsSchema)
    .mutation(({ ctx, input }) =>
      patchQuestionPaperSettings(ctx.db, ctx.tenantDb, input, ctx.tenant.id, ctx.session.user.id)
    ),

  delete: tenantTeacherProcedure
    .input(deleteQuestionPaperSchema)
    .mutation(({ ctx, input }) =>
      deleteQuestionPaper(ctx.tenantDb, input, ctx.session.user.id)
    ),


  saveAsTemplate: tenantTeacherProcedure
    .input(saveAsTemplateSchema)
    .mutation(({ ctx, input }) =>
      saveAsTemplate(ctx.db, ctx.tenantDb, input, ctx.session.user.id)
    ),

  createFromTemplate: tenantTeacherProcedure
    .input(createFromTemplateSchema)
    .mutation(({ ctx, input }) =>
      createFromTemplate(ctx.db, ctx.tenantDb, input, ctx.session.user.id)
    ),

  listTemplates: tenantMemberProcedure
    .input(listTemplatesSchema.optional())
    .query(({ ctx, input }) =>
      listTemplates(ctx.tenantDb, input ?? {})
    ),

  duplicate: tenantTeacherProcedure
    .use(
      rateLimitMiddleware({
        scope: "question-paper:heavy",
        limit: 15,
        windowMs: 60_000,
        key: "tenant-user",
      }),
    )
    .input(duplicateQuestionPaperSchema)
    .mutation(({ ctx, input }) =>
      duplicateQuestionPaper(ctx.db, ctx.tenantDb, input, ctx.session.user.id)
    ),

  generateAnswer: tenantTeacherProcedure
    .use(
      rateLimitMiddleware({
        scope: "question-paper:heavy",
        limit: 15,
        windowMs: 60_000,
        key: "tenant-user",
      }),
    )
    .input(generateAnswerPaperSchema)
    .mutation(({ ctx, input }) =>
      generateAnswerQuestionPaper(ctx.db, ctx.tenantDb, input, ctx.session.user.id)
    ),

  generateSets: tenantTeacherProcedure
    .use(
      rateLimitMiddleware({
        scope: "question-paper:heavy",
        limit: 15,
        windowMs: 60_000,
        key: "tenant-user",
      }),
    )
    .input(generatePaperSetsSchema)
    .mutation(({ ctx, input }) =>
      generatePaperSets(ctx.db, ctx.tenantDb, input, ctx.session.user.id)
    ),

   addQuestion: tenantMemberProcedure
    .input(addQuestionPaperQuestionSchema)
    .mutation(({ ctx, input }) =>
      addQuestionPaperQuestion(ctx.db, ctx.tenantDb, input, ctx.session.user.id, ctx.tenant.id)
    ),

  updateQuestion: tenantMemberProcedure
    .input(updateQuestionPaperQuestionSchema)
    .mutation(({ ctx, input }) =>
      updateQuestionPaperQuestion(ctx.tenantDb, input, ctx.session.user.id)
    ),

  removeQuestion: tenantMemberProcedure
    .input(removeQuestionPaperQuestionSchema)
    .mutation(({ ctx, input }) =>
      removeQuestionPaperQuestion(ctx.db, ctx.tenantDb, input, ctx.session.user.id, ctx.tenant.id)
    ),

  bulkAssignQuestions: tenantMemberProcedure
    .input(bulkAssignQuestionsSchema)
    .mutation(({ ctx, input }) =>
      bulkAssignQuestions(ctx.db, ctx.tenantDb, input, ctx.session.user.id, ctx.tenant.id)
    ),

  bulkRemoveQuestions: tenantMemberProcedure
    .input(bulkRemoveQuestionsSchema)
    .mutation(({ ctx, input }) =>
      bulkRemoveQuestions(ctx.db, ctx.tenantDb, input, ctx.session.user.id, ctx.tenant.id)
    ),

  reorderQuestions: tenantMemberProcedure
    .input(reorderQuestionPaperQuestionsSchema)
    .mutation(({ ctx, input }) =>
      reorderQuestionPaperQuestions(ctx.tenantDb, input, ctx.session.user.id)
    ),

  addAlternative: tenantMemberProcedure
    .input(addAlternativeQuestionSchema)
    .mutation(({ ctx, input }) =>
      addAlternativeQuestion(ctx.db, ctx.tenantDb, input, ctx.session.user.id, ctx.tenant.id)
    ),

  removeAlternative: tenantMemberProcedure
    .input(removeAlternativeQuestionSchema)
    .mutation(({ ctx, input }) =>
      removeAlternativeQuestion(ctx.db, ctx.tenantDb, input, ctx.session.user.id, ctx.tenant.id)
    ),

  swapAlternative: tenantMemberProcedure
    .input(swapAlternativeQuestionSchema)
    .mutation(({ ctx, input }) =>
      swapAlternativeQuestion(ctx.tenantDb, input, ctx.session.user.id)
    ),

  updateAlternative: tenantMemberProcedure
    .input(updateAlternativeQuestionSchema)
    .mutation(({ ctx, input }) =>
      updateAlternativeQuestion(ctx.tenantDb, input, ctx.session.user.id)
    ),

  upsertSection: tenantMemberProcedure
    .input(upsertQuestionPaperSectionSchema)
    .mutation(({ ctx, input }) =>
      upsertQuestionPaperSection(ctx.tenantDb, input, ctx.session.user.id)
    ),

  reorderSectionSlots: tenantMemberProcedure
    .input(reorderSectionSlotsSchema)
    .mutation(({ ctx, input }) =>
      reorderSectionSlots(ctx.tenantDb, input, ctx.session.user.id)
    ),

  deleteSection: tenantMemberProcedure
    .input(deleteQuestionPaperSectionSchema)
    .mutation(({ ctx, input }) =>
      deleteQuestionPaperSection(ctx.tenantDb, input, ctx.session.user.id)
    ),

  upsertSubSection: tenantMemberProcedure
    .input(upsertQuestionPaperSubSectionSchema)
    .mutation(({ ctx, input }) =>
      upsertQuestionPaperSubSection(ctx.tenantDb, input)
    ),

  deleteSubSection: tenantMemberProcedure
    .input(deleteQuestionPaperSubSectionSchema)
    .mutation(({ ctx, input }) =>
      deleteQuestionPaperSubSection(ctx.tenantDb, input)
    ),

  upsertSubject: tenantMemberProcedure
    .input(upsertQuestionPaperSubjectSchema)
    .mutation(({ ctx, input }) =>
      upsertQuestionPaperSubject(ctx.db, ctx.tenantDb, input, ctx.session.user.id)
    ),

  deleteSubject: tenantMemberProcedure
    .input(deleteQuestionPaperSubjectSchema)
    .mutation(({ ctx, input }) =>
      deleteQuestionPaperSubject(ctx.tenantDb, input, ctx.session.user.id)
    ),

  upsertDistribution: tenantMemberProcedure
    .input(upsertQuestionPaperDistributionSchema)
    .mutation(({ ctx, input }) =>
      upsertQuestionPaperDistribution(ctx.db, ctx.tenantDb, input, ctx.session.user.id)
    ),

  deleteDistribution: tenantMemberProcedure
    .input(deleteQuestionPaperDistributionSchema)
    .mutation(({ ctx, input }) =>
      deleteQuestionPaperDistribution(ctx.tenantDb, input, ctx.session.user.id)
    ),

  updateDistributionLabel: tenantMemberProcedure
    .input(updateDistributionLabelSchema)
    .mutation(({ ctx, input }) =>
      updateDistributionLabel(ctx.tenantDb, input, ctx.session.user.id)
    ),

  autoFillDistribution: tenantMemberProcedure
    .use(
      rateLimitMiddleware({
        scope: "question-paper:heavy",
        limit: 15,
        windowMs: 60_000,
        key: "tenant-user",
      }),
    )
    .input(autoFillDistributionSchema)
    .mutation(({ ctx, input }) =>
      autoFillDistribution(ctx.db, ctx.tenantDb, input, ctx.session.user.id, ctx.tenant.id)
    ),

  replaceQuestion: tenantMemberProcedure
    .input(replaceQuestionSchema)
    .mutation(({ ctx, input }) =>
      replaceQuestion(ctx.db, ctx.tenantDb, input, ctx.session.user.id, ctx.tenant.id)
    ),

  quickCreateQuestion: tenantMemberProcedure
    .input(quickCreateQuestionSchema)
    .mutation(({ ctx, input }) =>
      quickCreateQuestion(
        ctx.db,
        ctx.tenantDb,
        input,
        ctx.session.user.id,
        ctx.tenant.id
      )
    ),
})

