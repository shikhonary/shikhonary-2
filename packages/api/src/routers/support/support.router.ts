import { createTRPCRouter, tenantMemberProcedure, adminProcedure } from "../../trpc"
import {
  adminListSupportConversationsSchema,
  adminSendSupportMessageSchema,
  adminUpdateSupportStatusSchema,
  conversationIdSchema,
  createSupportConversationSchema,
  listMyConversationsSchema,
  sendTenantSupportMessageSchema,
} from "./support.schema"
import {
  adminGetSupportConversationMessages,
  adminGetSupportUnreadCount,
  adminListSupportConversations,
  adminSendSupportMessage,
  adminUpdateSupportConversationStatus,
  createMySupportConversation,
  getMySupportConversationMessages,
  getMySupportUnreadCount,
  listMySupportConversations,
  markMySupportConversationRead,
  sendMySupportMessage,
} from "./support.service"

export const supportRouter = createTRPCRouter({
  // ── Tenant Procedures ───────────────────────────────────────────────────

  myConversations: tenantMemberProcedure
    .input(listMyConversationsSchema)
    .query(({ ctx, input }) =>
      listMySupportConversations(ctx.db, ctx.tenant.id, ctx.session.user.id, input)
    ),

  myUnreadCount: tenantMemberProcedure.query(({ ctx }) =>
    getMySupportUnreadCount(ctx.db, ctx.tenant.id, ctx.session.user.id)
  ),

  myMessages: tenantMemberProcedure
    .input(conversationIdSchema)
    .query(({ ctx, input }) =>
      getMySupportConversationMessages(
        ctx.db,
        ctx.tenant.id,
        ctx.session.user.id,
        input.conversationId
      )
    ),

  markRead: tenantMemberProcedure
    .input(conversationIdSchema)
    .mutation(({ ctx, input }) =>
      markMySupportConversationRead(
        ctx.db,
        ctx.tenant.id,
        ctx.session.user.id,
        input.conversationId
      )
    ),

  createConversation: tenantMemberProcedure
    .input(createSupportConversationSchema)
    .mutation(({ ctx, input }) =>
      createMySupportConversation(ctx.db, {
        tenantId: ctx.tenant.id,
        tenantName: ctx.tenant.nameBn || ctx.tenant.name,
        userId: ctx.session.user.id,
        userName: ctx.session.user.name || ctx.session.user.email || "User",
        input,
      })
    ),

  sendMessage: tenantMemberProcedure
    .input(sendTenantSupportMessageSchema)
    .mutation(({ ctx, input }) =>
      sendMySupportMessage(ctx.db, {
        tenantId: ctx.tenant.id,
        tenantName: ctx.tenant.nameBn || ctx.tenant.name,
        userId: ctx.session.user.id,
        userName: ctx.session.user.name || ctx.session.user.email || "User",
        input,
      })
    ),

  // ── Admin Procedures ────────────────────────────────────────────────────

  adminList: adminProcedure
    .input(adminListSupportConversationsSchema)
    .query(({ ctx, input }) => adminListSupportConversations(ctx.db, input)),

  adminUnreadCount: adminProcedure.query(({ ctx }) =>
    adminGetSupportUnreadCount(ctx.db)
  ),

  adminMessages: adminProcedure
    .input(conversationIdSchema)
    .query(({ ctx, input }) =>
      adminGetSupportConversationMessages(ctx.db, input.conversationId)
    ),

  adminSendMessage: adminProcedure
    .input(adminSendSupportMessageSchema)
    .mutation(({ ctx, input }) =>
      adminSendSupportMessage(ctx.db, {
        adminId: ctx.session.user.id,
        adminName: ctx.session.user.name || ctx.session.user.email || "Shikhonary Support",
        input,
      })
    ),

  adminUpdateStatus: adminProcedure
    .input(adminUpdateSupportStatusSchema)
    .mutation(({ ctx, input }) =>
      adminUpdateSupportConversationStatus(
        ctx.db,
        ctx.session.user.id,
        ctx.session.user.name || ctx.session.user.email || "Shikhonary Support",
        input
      )
    ),
})
