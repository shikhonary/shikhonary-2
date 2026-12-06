import { MODULE_KEYS, ACTIONS } from "@workspace/utils"
import { z } from "zod"
import { createTRPCRouter, publicProcedure, protectedProcedure, rbacProcedure } from "../../trpc"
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

export const notificationRouter = createTRPCRouter({
  /** List paginated notifications for current user */
  list: protectedProcedure
    .input(listNotificationsSchema)
    .query(({ ctx, input }) => getUserNotifications(db, ctx.session.user.id, input)),

  /** Get count of unread notifications for bell badge */
  unreadCount: protectedProcedure.query(({ ctx }) =>
    getUnreadNotificationCount(db, ctx.session.user.id)
  ),

  /** Mark one or more notifications as read */
  markAsRead: protectedProcedure
    .input(markAsReadSchema)
    .mutation(({ ctx, input }) =>
      markNotificationsAsRead(db, ctx.session.user.id, input)
    ),

  /** Mark all unread notifications as read */
  markAllAsRead: protectedProcedure.mutation(({ ctx }) =>
    markAllNotificationsAsRead(db, ctx.session.user.id)
  ),

  /** Delete a notification */
  delete: protectedProcedure
    .input(z.object({ id: z.string().min(1) }))
    .mutation(({ ctx, input }) =>
      deleteNotification(db, ctx.session.user.id, input.id)
    ),

  /** Register browser / device token for FCM Web Push */
  registerDeviceToken: protectedProcedure
    .input(registerDeviceTokenSchema)
    .mutation(({ ctx, input }) =>
      registerDeviceToken(db, ctx.session.user.id, input)
    ),

  /** Unregister device token on logout (public so expired/cleared sessions can cleanly unregister) */
  unregisterDeviceToken: publicProcedure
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
