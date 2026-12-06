import { MODULE_KEYS, ACTIONS } from "@workspace/utils"
import { createTRPCRouter, rbacAnyProcedure } from "../../trpc"
import {
  getGlobalSummarySchema,
  getSubjectPipelineSchema,
  getMissingAttachmentsSchema,
  updateAttachmentUrlSchema,
  toggleQuestionActiveSchema,
  getQualityQueueSchema,
  resolveReportSchema,
  applySpellingSuggestionSchema,
} from "./content-tracker.schema"
import {
  getGlobalSummary,
  getSubjectPipeline,
  getMissingAttachments,
  updateAttachmentUrl,
  toggleQuestionActive,
  getQualityQueue,
  resolveReport,
  applySpellingSuggestion,
} from "./content-tracker.service"

export const contentTrackerRouter = createTRPCRouter({
  getGlobalSummary: rbacAnyProcedure([
    { moduleKey: MODULE_KEYS.CONTENT_TRACKER, action: ACTIONS.READ },
    { moduleKey: MODULE_KEYS.QUESTION_REPORT, action: ACTIONS.READ },
  ])
    .input(getGlobalSummarySchema.optional())
    .query(({ ctx, input }) => getGlobalSummary(ctx.db, input ?? {})),

  getSubjectPipeline: rbacAnyProcedure([
    { moduleKey: MODULE_KEYS.CONTENT_TRACKER, action: ACTIONS.READ },
    { moduleKey: MODULE_KEYS.QUESTION_REPORT, action: ACTIONS.READ },
  ])
    .input(getSubjectPipelineSchema)
    .query(({ ctx, input }) => getSubjectPipeline(ctx.db, input)),

  getMissingAttachments: rbacAnyProcedure([
    { moduleKey: MODULE_KEYS.CONTENT_TRACKER, action: ACTIONS.READ },
    { moduleKey: MODULE_KEYS.QUESTION_REPORT, action: ACTIONS.READ },
  ])
    .input(getMissingAttachmentsSchema)
    .query(({ ctx, input }) => getMissingAttachments(ctx.db, input)),

  updateAttachmentUrl: rbacAnyProcedure([
    { moduleKey: MODULE_KEYS.CONTENT_TRACKER, action: ACTIONS.UPDATE },
    { moduleKey: MODULE_KEYS.QUESTION_REPORT, action: ACTIONS.UPDATE },
  ])
    .input(updateAttachmentUrlSchema)
    .mutation(({ ctx, input }) => updateAttachmentUrl(ctx.db, input)),

  toggleQuestionActive: rbacAnyProcedure([
    { moduleKey: MODULE_KEYS.CONTENT_TRACKER, action: ACTIONS.UPDATE },
    { moduleKey: MODULE_KEYS.QUESTION_REPORT, action: ACTIONS.UPDATE },
  ])
    .input(toggleQuestionActiveSchema)
    .mutation(({ ctx, input }) =>
      toggleQuestionActive(ctx.db, input, ctx.session?.user?.id),
    ),

  getQualityQueue: rbacAnyProcedure([
    { moduleKey: MODULE_KEYS.QUESTION_REPORT, action: ACTIONS.READ },
    { moduleKey: MODULE_KEYS.CONTENT_TRACKER, action: ACTIONS.READ },
  ])
    .input(getQualityQueueSchema)
    .query(({ ctx, input }) => getQualityQueue(ctx.db, input)),

  resolveReport: rbacAnyProcedure([
    { moduleKey: MODULE_KEYS.QUESTION_REPORT, action: ACTIONS.UPDATE },
    { moduleKey: MODULE_KEYS.QUESTION_REPORT, action: ACTIONS.MANAGE },
    { moduleKey: MODULE_KEYS.CONTENT_TRACKER, action: ACTIONS.UPDATE },
  ])
    .input(resolveReportSchema)
    .mutation(({ ctx, input }) =>
      resolveReport(ctx.db, input, ctx.session?.user?.id),
    ),

  applySpellingSuggestion: rbacAnyProcedure([
    { moduleKey: MODULE_KEYS.QUESTION_REPORT, action: ACTIONS.UPDATE },
    { moduleKey: MODULE_KEYS.QUESTION_REPORT, action: ACTIONS.MANAGE },
    { moduleKey: MODULE_KEYS.CONTENT_TRACKER, action: ACTIONS.UPDATE },
  ])
    .input(applySpellingSuggestionSchema)
    .mutation(({ ctx, input }) =>
      applySpellingSuggestion(ctx.db, input, ctx.session?.user?.id),
    ),
})
