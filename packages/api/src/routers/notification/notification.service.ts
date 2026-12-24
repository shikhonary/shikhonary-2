import type {
  PrismaClient,
  Notification,
  NotificationCategory,
  NotificationPriority,
  NotificationChannel,
} from "@workspace/db/main"
import type {
  ListNotificationsInput,
  MarkAsReadInput,
  RegisterDeviceTokenInput,
  UnregisterDeviceTokenInput,
} from "./notification.schema"

export interface UserNotificationsResult {
  items: Notification[]
  totalItems: number
  totalPages: number
  page: number
  limit: number
  unreadCount: number
}

function buildTenantNotificationFilter(tenantId?: string | null) {
  if (!tenantId) return {}
  return {
    OR: [{ tenantId }, { tenantId: null }],
  }
}

export async function getUserNotifications(
  db: PrismaClient,
  userId: string,
  input: ListNotificationsInput,
  tenantId?: string | null
): Promise<UserNotificationsResult> {
  const page = input.page || 1
  const limit = input.limit || 10
  const skip = (page - 1) * limit
  const tenantFilter = buildTenantNotificationFilter(tenantId)

  const where: any = {
    userId,
    ...tenantFilter,
  }

  if (input.isRead !== undefined) {
    where.isRead = input.isRead
  }

  if (input.category) {
    where.category = input.category
  }

  const [items, totalItems, unreadCount] = await Promise.all([
    db.notification.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    db.notification.count({ where }),
    db.notification.count({
      where: {
        userId,
        isRead: false,
        ...tenantFilter,
      },
    }),
  ])

  return {
    items,
    totalItems,
    totalPages: Math.ceil(totalItems / limit) || 1,
    page,
    limit,
    unreadCount,
  }
}

export async function getUnreadNotificationCount(
  db: PrismaClient,
  userId: string,
  tenantId?: string | null
) {
  const count = await db.notification.count({
    where: {
      userId,
      isRead: false,
      ...buildTenantNotificationFilter(tenantId),
    },
  })

  return { count }
}

export async function markNotificationsAsRead(
  db: PrismaClient,
  userId: string,
  input: MarkAsReadInput,
  tenantId?: string | null
) {
  const ids: string[] = []
  if (input.id) ids.push(input.id)
  if (input.ids && Array.isArray(input.ids)) ids.push(...input.ids)

  if (ids.length === 0) return { updatedCount: 0 }

  const result = await db.notification.updateMany({
    where: {
      id: { in: ids },
      userId,
      ...buildTenantNotificationFilter(tenantId),
    },
    data: {
      isRead: true,
      readAt: new Date(),
    },
  })

  return { updatedCount: result.count }
}

export async function markAllNotificationsAsRead(
  db: PrismaClient,
  userId: string,
  tenantId?: string | null
) {
  const result = await db.notification.updateMany({
    where: {
      userId,
      isRead: false,
      ...buildTenantNotificationFilter(tenantId),
    },
    data: {
      isRead: true,
      readAt: new Date(),
    },
  })

  return { updatedCount: result.count }
}

export async function deleteNotification(
  db: PrismaClient,
  userId: string,
  id: string,
  tenantId?: string | null
) {
  const result = await db.notification.deleteMany({
    where: {
      id,
      userId,
      ...buildTenantNotificationFilter(tenantId),
    },
  })

  return { deleted: result.count > 0 }
}

export async function registerDeviceToken(
  db: PrismaClient,
  userId: string,
  input: RegisterDeviceTokenInput,
  tenantId?: string | null
) {
  const existing = await db.deviceToken.findUnique({
    where: { token: input.token },
  })

  if (existing) {
    return db.deviceToken.update({
      where: { token: input.token },
      data: {
        userId,
        tenantId: tenantId || existing.tenantId,
        platform: input.platform || existing.platform,
        userAgent: input.userAgent || existing.userAgent,
        isActive: true,
        lastSeenAt: new Date(),
      },
    })
  }

  return db.deviceToken.create({
    data: {
      userId,
      tenantId: tenantId || null,
      token: input.token,
      platform: input.platform || "WEB",
      userAgent: input.userAgent || null,
      isActive: true,
      lastSeenAt: new Date(),
    },
  })
}

export async function unregisterDeviceToken(
  db: PrismaClient,
  userId: string | undefined,
  input: UnregisterDeviceTokenInput
) {
  if (!input?.token) return { success: false }

  const result = await db.deviceToken.updateMany({
    where: {
      token: input.token,
      ...(userId ? { userId } : {}),
    },
    data: {
      isActive: false,
    },
  })

  return { success: result.count > 0 }
}
