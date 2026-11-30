import { EventEmitter } from "events"

export interface NotificationLiveEvent {
  id: string
  userId: string
  tenantId?: string | null
  title: string
  titleBn?: string | null
  message: string
  messageBn?: string | null
  category: string
  priority: string
  actionUrl?: string | null
  metadata?: any
  createdAt: string
  isRead: boolean
}

class NotificationEventEmitter extends EventEmitter {
  constructor() {
    super()
    this.setMaxListeners(200)
  }

  emitNotification(event: NotificationLiveEvent) {
    this.emit("notification", event)
    if (event.userId) {
      this.emit(`notification:${event.userId}`, event)
    }
    if (event.tenantId) {
      this.emit(`notification:tenant:${event.tenantId}`, event)
    }
  }

  onUser(userId: string, listener: (event: NotificationLiveEvent) => void) {
    const channel = `notification:${userId}`
    this.on(channel, listener)
    return () => {
      this.off(channel, listener)
    }
  }
}

// Global singleton across hot-reloading in development
const globalForNotifications = globalThis as unknown as {
  notificationEmitter?: NotificationEventEmitter
}

export const notificationEmitter =
  globalForNotifications.notificationEmitter ?? new NotificationEventEmitter()

if (process.env.NODE_ENV !== "production") {
  globalForNotifications.notificationEmitter = notificationEmitter
}
