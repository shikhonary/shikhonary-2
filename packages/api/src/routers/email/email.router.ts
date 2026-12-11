import { bulkToggleActiveSchema } from "../../schemas/common"
import { MODULE_KEYS } from "@workspace/utils"
import { createTRPCRouter, createQuestionRbacProcedures } from "../../trpc"
import {
  createEmailSchema,
  deleteEmailSchema,
  getEmailSchema,
  listEmailsSchema,
  updateEmailSchema,
  bulkDeleteEmailsSchema,
  importEmailsSchema,
  emailStatsSchema,
  emailBoardYearsSchema,
  toggleEmailActiveSchema,
} from "./email.schema"
import {
  createEmail,
  deleteEmail,
  getEmailById,
  listEmails,
  updateEmail,
  bulkDeleteEmails,
  importEmails,
  getEmailStats,
  getBoardYears,
  toggleEmailActive,
  bulkToggleEmailActive,
} from "./email.service"

const qRbac = createQuestionRbacProcedures(MODULE_KEYS.QUESTION_LANGUAGE)

export const emailRouter = createTRPCRouter({
  list: qRbac.read
    .input(listEmailsSchema)
    .query(({ ctx, input }) => listEmails(ctx.db, input)),

  stats: qRbac.read
    .input(emailStatsSchema.optional())
    .query(({ ctx, input }) => getEmailStats(ctx.db, input ?? {})),

  boardYears: qRbac.read
    .input(emailBoardYearsSchema.optional())
    .query(({ ctx, input }) => getBoardYears(ctx.db, input ?? {})),

  byId: qRbac.read
    .input(getEmailSchema)
    .query(({ ctx, input }) => getEmailById(ctx.db, input)),

  create: qRbac.create
    .input(createEmailSchema)
    .mutation(({ ctx, input }) => createEmail(ctx.db, input)),

  update: qRbac.update
    .input(updateEmailSchema)
    .mutation(({ ctx, input }) => updateEmail(ctx.db, input)),

  delete: qRbac.delete
    .input(deleteEmailSchema)
    .mutation(({ ctx, input }) => deleteEmail(ctx.db, input)),

  bulkDelete: qRbac.manage
    .input(bulkDeleteEmailsSchema)
    .mutation(({ ctx, input }) => bulkDeleteEmails(ctx.db, input)),

  toggleActive: qRbac.update
    .input(toggleEmailActiveSchema)
    .mutation(({ ctx, input }) => toggleEmailActive(ctx.db, input)),

  import: qRbac.manage
    .input(importEmailsSchema)
    .mutation(({ ctx, input }) => importEmails(ctx.db, input)),

  bulkToggleActive: qRbac.update
    .input(bulkToggleActiveSchema)
    .mutation(({ ctx, input }) => bulkToggleEmailActive(ctx.db, input)),
})
