import { db } from "@workspace/db/main"
import type { PrismaClient } from "@workspace/db/main"
import { sendMulticastPush } from "./firebase-admin"
import { notificationEmitter } from "./notification-events"

export interface DispatchNotificationInput {
  tenantId?: string | null
  userId?: string
  userIds?: string[]
  title: string
  titleBn?: string
  message: string
  messageBn?: string
  category?: "SYSTEM" | "ONBOARDING" | "ACADEMIC" | "ATTENDANCE" | "FEE_PAYMENT" | "EXAM_RESULT" | "ADMISSION" | "SECURITY" | "SUPPORT"
  priority?: "LOW" | "NORMAL" | "HIGH" | "URGENT"
  channel?: "IN_APP" | "PUSH" | "ALL"
  actionUrl?: string
  metadata?: Record<string, any>
}

export class NotificationDispatcher {
  /**
   * Dispatch a notification to one or multiple users.
   * Persists in Neon Postgres, emits real-time in-app event, and sends FCM push.
   */
  static async send(
    input: DispatchNotificationInput,
    customDb?: PrismaClient
  ): Promise<{ sentCount: number; pushSuccessCount: number }> {
    const database = customDb || db

    const targetUserIds: string[] = []
    if (input.userId) targetUserIds.push(input.userId)
    if (input.userIds && Array.isArray(input.userIds)) {
      targetUserIds.push(...input.userIds)
    }

    // Deduplicate user IDs
    const uniqueUserIds = Array.from(new Set(targetUserIds.filter(Boolean)))
    if (uniqueUserIds.length === 0) {
      return { sentCount: 0, pushSuccessCount: 0 }
    }

    const category = input.category || "SYSTEM"
    const priority = input.priority || "NORMAL"
    const channel = input.channel || "ALL"
    const metadata = input.metadata || {}

    // 0. Load per-user NotificationPreference records for this category
    const preferences = await database.notificationPreference.findMany({
      where: {
        userId: { in: uniqueUserIds },
        category,
        ...(input.tenantId
          ? { OR: [{ tenantId: input.tenantId }, { tenantId: null }] }
          : { tenantId: null }),
      },
      select: {
        userId: true,
        tenantId: true,
        inAppEnabled: true,
        pushEnabled: true,
      },
    })

    // Prefer tenant-specific preference over global (tenantId: null) preference
    const prefByUser = new Map<string, { inAppEnabled: boolean; pushEnabled: boolean }>()
    for (const pref of preferences) {
      const existing = prefByUser.get(pref.userId)
      if (!existing || pref.tenantId !== null) {
        prefByUser.set(pref.userId, {
          inAppEnabled: pref.inAppEnabled,
          pushEnabled: pref.pushEnabled,
        })
      }
    }

    const inAppUserIds = uniqueUserIds.filter(
      (uid) => prefByUser.get(uid)?.inAppEnabled !== false
    )
    const pushUserIds = uniqueUserIds.filter(
      (uid) => prefByUser.get(uid)?.pushEnabled !== false
    )

    // 1. Create DB records for users with in-app enabled (or push-only audit trail)
    const targetRecordUserIds =
      channel === "PUSH" ? pushUserIds : inAppUserIds

    const createdNotifications = await Promise.all(
      targetRecordUserIds.map((userId) =>
        database.notification.create({
          data: {
            userId,
            tenantId: input.tenantId || null,
            title: input.title,
            titleBn: input.titleBn || null,
            message: input.message,
            messageBn: input.messageBn || null,
            category,
            priority,
            channel,
            actionUrl: input.actionUrl || null,
            metadata,
          },
        })
      )
    )

    // 2. Broadcast in-memory real-time event for connected active streams
    if (channel === "IN_APP" || channel === "ALL") {
      for (const notification of createdNotifications) {
        notificationEmitter.emitNotification({
          id: notification.id,
          userId: notification.userId,
          tenantId: notification.tenantId,
          title: notification.title,
          titleBn: notification.titleBn,
          message: notification.message,
          messageBn: notification.messageBn,
          category: notification.category,
          priority: notification.priority,
          actionUrl: notification.actionUrl,
          metadata: notification.metadata,
          createdAt: notification.createdAt.toISOString(),
          isRead: notification.isRead,
        })
      }
    }

    // 3. Send Web Push via Firebase Cloud Messaging (respecting pushEnabled & tenant scope)
    let pushSuccessCount = 0
    if ((channel === "PUSH" || channel === "ALL") && pushUserIds.length > 0) {
      try {
        const deviceTokens = await database.deviceToken.findMany({
          where: {
            userId: { in: pushUserIds },
            isActive: true,
            ...(input.tenantId
              ? { OR: [{ tenantId: input.tenantId }, { tenantId: null }] }
              : {}),
          },
          select: { id: true, token: true, userId: true },
        })

        if (deviceTokens.length > 0) {
          const rawTokens = deviceTokens.map((t) => t.token)
          const pushTitle = input.titleBn || input.title
          const pushBody = input.messageBn || input.message

          console.log(`[NotificationDispatcher] Dispatching FCM push to ${deviceTokens.length} active device token(s) for user(s):`, uniqueUserIds)

          const pushResult = await sendMulticastPush(rawTokens, {
            title: pushTitle,
            body: pushBody,
            actionUrl: input.actionUrl || "/",
            data: {
              category,
              priority,
              actionUrl: input.actionUrl || "/",
            },
          })

          pushSuccessCount = pushResult.successCount
          console.log(`[NotificationDispatcher] FCM push result: ${pushResult.successCount} succeeded, ${pushResult.failureCount} failed.`)

          // Clean up invalid or unregistered tokens
          if (pushResult.invalidTokens.length > 0) {
            console.log(`[NotificationDispatcher] Deactivating ${pushResult.invalidTokens.length} stale/invalid token(s).`)
            await database.deviceToken.updateMany({
              where: {
                token: { in: pushResult.invalidTokens },
              },
              data: {
                isActive: false,
              },
            })
          }
        } else {
          console.log(`[NotificationDispatcher] No active device tokens found for target user(s): ${uniqueUserIds.join(", ")} (push skipped).`)
        }
      } catch (pushErr) {
        console.error("[NotificationDispatcher] Error dispatching push notifications:", pushErr)
      }
    }

    return {
      sentCount: createdNotifications.length,
      pushSuccessCount,
    }
  }

  /**
   * Helper to dispatch notification to all Super Admins
   */
  static async sendToSuperAdmins(
    input: Omit<DispatchNotificationInput, "userId" | "userIds">,
    customDb?: PrismaClient
  ) {
    const database = customDb || db

    const superAdminUsers = await database.user.findMany({
      where: {
        roles: {
          some: {
            name: { in: ["SUPER_ADMIN", "ADMIN"] },
          },
        },
      },
      select: { id: true },
    })

    const userIds = superAdminUsers.map((u) => u.id)
    if (userIds.length === 0) return { sentCount: 0, pushSuccessCount: 0 }

    return this.send(
      {
        ...input,
        userIds,
      },
      database
    )
  }

  /**
   * Helper to dispatch notification to all Admins of a specific Tenant
   */
  static async sendToTenantAdmins(
    tenantId: string,
    input: Omit<DispatchNotificationInput, "tenantId" | "userId" | "userIds">,
    customDb?: PrismaClient
  ) {
    const database = customDb || db

    const members = await database.tenantMember.findMany({
      where: {
        tenantId,
        role: { in: ["OWNER", "ADMIN"] },
        isActive: true,
      },
      select: { userId: true },
    })

    const userIds = members.map((m) => m.userId)
    if (userIds.length === 0) return { sentCount: 0, pushSuccessCount: 0 }

    return this.send(
      {
        ...input,
        tenantId,
        userIds,
      },
      database
    )
  }
}
