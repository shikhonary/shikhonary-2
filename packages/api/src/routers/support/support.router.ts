import { MODULE_KEYS, ACTIONS } from "@workspace/utils"
import {
  createTRPCRouter,
  publicProcedure,
  tenantMemberProcedure,
  rbacProcedure,
  rbacAnyProcedure,
  rateLimitMiddleware,
} from "../../trpc"
import { db } from "@workspace/db/main"
import {
  adminListSupportConversationsSchema,
  adminSendSupportMessageSchema,
  adminUpdateSupportStatusSchema,
  conversationIdSchema,
  createSupportConversationSchema,
  listMyConversationsSchema,
  publicCreateSupportConversationSchema,
  publicListSupportConversationsSchema,
  publicSendSupportMessageSchema,
  publicSupportMessagesSchema,
  sendTenantSupportMessageSchema,
} from "./support.schema"
import {
  adminGetSupportConversationMessages,
  adminGetSupportUnreadCount,
  adminListSupportConversations,
  adminSendSupportMessage,
  adminUpdateSupportConversationStatus,
  createMySupportConversation,
  createPublicSupportConversation,
  getMySupportConversationMessages,
  getMySupportUnreadCount,
  getPublicSupportConversationMessages,
  listMySupportConversations,
  listPublicSupportConversations,
  markMySupportConversationRead,
  sendMySupportMessage,
  sendPublicSupportMessage,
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
    .use(
      rateLimitMiddleware({
        scope: "support:tenant:create",
        limit: 10,
        windowMs: 600_000,
        key: "user",
      }),
    )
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
    .use(
      rateLimitMiddleware({
        scope: "support:tenant:send",
        limit: 25,
        windowMs: 60_000,
        key: "user",
      }),
    )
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

  // ── Public Home Visitor Procedures ──────────────────────────────────────

  publicConversations: publicProcedure
    .use(
      rateLimitMiddleware({
        scope: "support:public:read",
        limit: 60,
        windowMs: 60_000,
        key: "ip",
      }),
    )
    .input(publicListSupportConversationsSchema)
    .query(({ input }) =>
      listPublicSupportConversations(db, input.visitorToken, input.limit)
    ),

  publicMessages: publicProcedure
    .use(
      rateLimitMiddleware({
        scope: "support:public:read",
        limit: 60,
        windowMs: 60_000,
        key: "ip",
      }),
    )
    .input(publicSupportMessagesSchema)
    .query(({ input }) =>
      getPublicSupportConversationMessages(db, input.conversationId, input.visitorToken)
    ),

  publicCreateConversation: publicProcedure
    .use(
      rateLimitMiddleware({
        scope: "support:public:create",
        limit: 3,
        windowMs: 900_000,
        key: "ip",
        message: "অনেকগুলো সাপোর্ট কথোপকথন তৈরি করা হয়েছে। অনুগ্রহ করে ১৫ মিনিট পর আবার চেষ্টা করুন।",
      }),
    )
    .input(publicCreateSupportConversationSchema)
    .mutation(({ input }) =>
      createPublicSupportConversation(db, { input })
    ),

  publicSendMessage: publicProcedure
    .input(publicSendSupportMessageSchema)
    .use(
      rateLimitMiddleware<{ visitorToken?: string }>({
        scope: "support:public:send",
        limit: 15,
        windowMs: 60_000,
        key: ({ ip, input }) => `${ip}:${input.visitorToken ?? ""}`,
      }),
    )
    .mutation(({ input }) =>
      sendPublicSupportMessage(db, { input })
    ),

  // ── Admin Procedures ────────────────────────────────────────────────────

  adminList: rbacProcedure(MODULE_KEYS.SUPPORT, ACTIONS.READ)
    .input(adminListSupportConversationsSchema)
    .query(({ ctx, input }) => adminListSupportConversations(ctx.db, input)),

  adminUnreadCount: rbacProcedure(MODULE_KEYS.SUPPORT, ACTIONS.READ).query(({ ctx }) =>
    adminGetSupportUnreadCount(ctx.db)
  ),

  adminMessages: rbacProcedure(MODULE_KEYS.SUPPORT, ACTIONS.READ)
    .input(conversationIdSchema)
    .query(({ ctx, input }) =>
      adminGetSupportConversationMessages(ctx.db, input.conversationId)
    ),

  adminSendMessage: rbacAnyProcedure([
    { moduleKey: MODULE_KEYS.SUPPORT, action: ACTIONS.UPDATE },
    { moduleKey: MODULE_KEYS.SUPPORT, action: ACTIONS.CREATE },
    { moduleKey: MODULE_KEYS.SUPPORT, action: ACTIONS.MANAGE },
  ])
    .input(adminSendSupportMessageSchema)
    .mutation(({ ctx, input }) =>
      adminSendSupportMessage(ctx.db, {
        adminId: ctx.session.user.id,
        adminName: ctx.session.user.name || ctx.session.user.email || "Shikhonary Support",
        input,
      })
    ),

  adminUpdateStatus: rbacAnyProcedure([
    { moduleKey: MODULE_KEYS.SUPPORT, action: ACTIONS.UPDATE },
    { moduleKey: MODULE_KEYS.SUPPORT, action: ACTIONS.MANAGE },
  ])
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
