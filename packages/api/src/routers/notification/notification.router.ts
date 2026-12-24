import { MODULE_KEYS, ACTIONS, parseTenantHost } from "@workspace/utils"
import { z } from "zod"
import {
  createTRPCRouter,
  publicProcedure,
  protectedProcedure,
  rbacProcedure,
  rateLimitMiddleware,
} from "../../trpc"
import { db } from "@workspace/db/main"
import {
  listNotificationsSchema,
  markAsReadSchema,
  registerDeviceTokenSchema,
  unregisterDeviceTokenSchema,
} from "./notification.schema"
import {
  getUserNotifications,
  getUnreadNotificationCount,
  markNotificationsAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  registerDeviceToken,
  unregisterDeviceToken,
} from "./notification.service"
import { NotificationDispatcher } from "../../services/notification-dispatcher"

/**
 * Resolves the active tenantId from the request Host header when invoked from a
 * tenant subdomain/custom domain, verifying the user's membership. Returns `null`
 * when invoked from the platform/admin host so `apps/admin` continues working.
 */
async function resolveNotificationTenantId(
  headers: Headers,
  userId: string,
): Promise<string | null> {
  const host = headers.get("x-forwarded-host") || headers.get("host")
  const platformDomain =
    process.env["NEXT_PUBLIC_TENANT_URL"] ||
    process.env["NEXT_PUBLIC_APP_URL"] ||
    process.env["BETTER_AUTH_URL"]
  const { slug, customDomain } = parseTenantHost(host, platformDomain)

  if (!slug && !customDomain) {
    return null
  }

  const tenant = await db.tenant.findFirst({
    where: {
      OR: [
        ...(slug ? [{ slug }, { subdomain: slug }] : []),
        ...(customDomain ? [{ customDomain }] : []),
      ],
      isActive: true,
      isSuspended: false,
    },
    select: { id: true, createdById: true },
  })

  if (!tenant) {
    return null
  }

  if (tenant.createdById === userId) {
    return tenant.id
  }

  const membership = await db.tenantMember.findFirst({
    where: {
      userId,
      tenantId: tenant.id,
      isActive: true,
    },
    select: { id: true },
  })

  return membership ? tenant.id : null
}

export const notificationRouter = createTRPCRouter({
  /** List paginated notifications for current user (tenant-scoped on tenant hosts) */
  list: protectedProcedure
    .input(listNotificationsSchema)
    .query(async ({ ctx, input }) => {
      const tenantId = await resolveNotificationTenantId(ctx.headers, ctx.session.user.id)
      return getUserNotifications(db, ctx.session.user.id, input, tenantId)
    }),

  /** Get count of unread notifications for bell badge (tenant-scoped on tenant hosts) */
  unreadCount: protectedProcedure.query(async ({ ctx }) => {
    const tenantId = await resolveNotificationTenantId(ctx.headers, ctx.session.user.id)
    return getUnreadNotificationCount(db, ctx.session.user.id, tenantId)
  }),

  /** Mark one or more notifications as read */
  markAsRead: protectedProcedure
    .input(markAsReadSchema)
    .mutation(async ({ ctx, input }) => {
      const tenantId = await resolveNotificationTenantId(ctx.headers, ctx.session.user.id)
      return markNotificationsAsRead(db, ctx.session.user.id, input, tenantId)
    }),

  /** Mark all unread notifications as read */
  markAllAsRead: protectedProcedure.mutation(async ({ ctx }) => {
    const tenantId = await resolveNotificationTenantId(ctx.headers, ctx.session.user.id)
    return markAllNotificationsAsRead(db, ctx.session.user.id, tenantId)
  }),

  /** Delete a notification */
  delete: protectedProcedure
    .input(z.object({ id: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      const tenantId = await resolveNotificationTenantId(ctx.headers, ctx.session.user.id)
      return deleteNotification(db, ctx.session.user.id, input.id, tenantId)
    }),

  /** Register browser / device token for FCM Web Push (bound to active tenantId when present) */
  registerDeviceToken: protectedProcedure
    .input(registerDeviceTokenSchema)
    .mutation(async ({ ctx, input }) => {
      const tenantId = await resolveNotificationTenantId(ctx.headers, ctx.session.user.id)
      return registerDeviceToken(db, ctx.session.user.id, input, tenantId)
    }),

  /** Unregister device token on logout (public so expired/cleared sessions can cleanly unregister) */
  unregisterDeviceToken: publicProcedure
    .use(
      rateLimitMiddleware({
        scope: "notification:unregister-token",
        limit: 20,
        windowMs: 60_000,
        key: "ip",
      }),
    )
    .input(unregisterDeviceTokenSchema)
    .mutation(({ input }) =>
      unregisterDeviceToken(db, undefined, input)
    ),

  /** Admin: Send a test notification (useful for verifying real-time and push delivery) */
  sendTest: rbacProcedure(MODULE_KEYS.NOTIFICATION, ACTIONS.MANAGE)
    .input(
      z.object({
        userId: z.string().optional(),
        title: z.string().default("টেস্ট নোটিফিকেশন"),
        message: z.string().default("শিখনারী রিয়েল-টাইম এবং পুশ নোটিফিকেশন সফলভাবে কাজ করছে!"),
        actionUrl: z.string().optional().default("/"),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const targetUserId = input.userId || ctx.session.user.id
      return NotificationDispatcher.send({
        userId: targetUserId,
        title: input.title,
        titleBn: input.title,
        message: input.message,
        messageBn: input.message,
        category: "SYSTEM",
        priority: "HIGH",
        actionUrl: input.actionUrl,
      })
    }),
})
