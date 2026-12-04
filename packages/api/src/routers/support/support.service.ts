import { TRPCError } from "@trpc/server"
import type { PrismaClient } from "@workspace/db/main"
import { NotificationDispatcher } from "../../services/notification-dispatcher"
import type {
  AdminListSupportConversationsInput,
  AdminSendSupportMessageInput,
  AdminUpdateSupportStatusInput,
  CreateSupportConversationInput,
  PublicCreateSupportConversationInput,
  PublicSendSupportMessageInput,
  SendTenantSupportMessageInput,
} from "./support.schema"

const TOPIC_LABELS_BN: Record<string, string> = {
  BILLING: "বিলিং ও ক্রেডিট",
  PRICING: "প্ল্যান ও মূল্যতালিকা",
  DEMO: "ডেমো ও পরিচিতি",
  ONBOARDING: "নতুন অ্যাকাউন্ট ও নিবন্ধন",
  QUESTION_PAPER: "প্রশ্নপত্র ও প্রিন্ট",
  OMR: "OMR ভেরিফায়ার",
  ONLINE_EXAM: "অনলাইন পরীক্ষা",
  TECHNICAL: "কারিগরি সহায়তা",
  CONTACT: "যোগাযোগ ফর্ম",
  GENERAL: "সাধারণ সহায়তা",
}

function buildPreview(text: string): string {
  const normalized = text.replace(/\s+/g, " ").trim()
  return normalized.length > 140 ? `${normalized.slice(0, 137)}...` : normalized
}

export async function listMySupportConversations(
  db: PrismaClient,
  tenantId: string,
  userId: string,
  input: { status?: string; limit?: number }
) {
  const where: any = { tenantId, userId }
  if (input.status) {
    where.status = input.status
  }

  const [items, unreadAggregate] = await Promise.all([
    db.supportConversation.findMany({
      where,
      orderBy: { lastMessageAt: "desc" },
      take: input.limit || 20,
    }),
    db.supportConversation.aggregate({
      where: { tenantId, userId },
      _sum: { unreadByTenant: true },
    }),
  ])

  return {
    items,
    totalUnread: unreadAggregate._sum.unreadByTenant ?? 0,
  }
}

export async function getMySupportUnreadCount(
  db: PrismaClient,
  tenantId: string,
  userId: string
) {
  const agg = await db.supportConversation.aggregate({
    where: { tenantId, userId },
    _sum: { unreadByTenant: true },
  })
  return { count: agg._sum.unreadByTenant ?? 0 }
}

export async function getMySupportConversationMessages(
  db: PrismaClient,
  tenantId: string,
  userId: string,
  conversationId: string
) {
  const conversation = await db.supportConversation.findFirst({
    where: { id: conversationId, tenantId, userId },
  })

  if (!conversation) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "সাপোর্ট কথোপকথনটি খুঁজে পাওয়া যায়নি।",
    })
  }

  if (conversation.unreadByTenant > 0) {
    await db.$transaction([
      db.supportConversation.update({
        where: { id: conversation.id },
        data: { unreadByTenant: 0 },
      }),
      db.supportMessage.updateMany({
        where: {
          conversationId: conversation.id,
          senderType: { in: ["ADMIN", "AI", "SYSTEM"] },
          isRead: false,
        },
        data: { isRead: true, readAt: new Date() },
      }),
    ])
  }

  const messages = await db.supportMessage.findMany({
    where: { conversationId: conversation.id },
    orderBy: { createdAt: "asc" },
  })

  return {
    conversation: {
      ...conversation,
      unreadByTenant: 0,
    },
    messages,
  }
}

export async function markMySupportConversationRead(
  db: PrismaClient,
  tenantId: string,
  userId: string,
  conversationId: string
) {
  const conversation = await db.supportConversation.findFirst({
    where: { id: conversationId, tenantId, userId },
    select: { id: true },
  })

  if (!conversation) {
    return { updated: false }
  }

  await db.$transaction([
    db.supportConversation.update({
      where: { id: conversation.id },
      data: { unreadByTenant: 0 },
    }),
    db.supportMessage.updateMany({
      where: {
        conversationId: conversation.id,
        senderType: { in: ["ADMIN", "AI", "SYSTEM"] },
        isRead: false,
      },
      data: { isRead: true, readAt: new Date() },
    }),
  ])

  return { updated: true }
}

export async function createMySupportConversation(
  db: PrismaClient,
  params: {
    tenantId: string
    tenantName: string
    userId: string
    userName: string
    input: CreateSupportConversationInput
  }
) {
  const { tenantId, tenantName, userId, userName, input } = params
  const topic = input.topic || "GENERAL"
  const subject = input.subject?.trim() || TOPIC_LABELS_BN[topic] || "সহায়তা অনুরোধ"
  const preview = buildPreview(input.message)
  const now = new Date()

  const conversation = await db.supportConversation.create({
    data: {
      tenantId,
      userId,
      topic,
      subject,
      status: "WAITING_ADMIN",
      handlingMode: "HUMAN",
      lastMessageAt: now,
      lastMessagePreview: preview,
      unreadByTenant: 0,
      unreadByAdmin: 1,
      metadata: {
        sourcePathname: input.pathname || null,
      },
      messages: {
        create: {
          senderType: "TENANT_USER",
          senderId: userId,
          senderName: userName,
          body: input.message.trim(),
          isRead: false,
        },
      },
    },
    include: {
      messages: true,
    },
  })

  try {
    await NotificationDispatcher.sendToSuperAdmins(
      {
        tenantId,
        title: `New support message from ${tenantName}`,
        titleBn: `${tenantName} থেকে নতুন সাপোর্ট বার্তা`,
        message: `${userName}: ${preview}`,
        messageBn: `${userName}: ${preview}`,
        category: "SUPPORT",
        priority: "HIGH",
        actionUrl: `/support?thread=${conversation.id}`,
        metadata: {
          type: "SUPPORT_MESSAGE",
          conversationId: conversation.id,
          tenantId,
        },
      },
      db
    )
  } catch (err) {
    console.warn("[SupportService] Failed to notify super admins:", err)
  }

  return conversation
}

export async function sendMySupportMessage(
  db: PrismaClient,
  params: {
    tenantId: string
    tenantName: string
    userId: string
    userName: string
    input: SendTenantSupportMessageInput
  }
) {
  const { tenantId, tenantName, userId, userName, input } = params

  const existing = await db.supportConversation.findFirst({
    where: {
      id: input.conversationId,
      tenantId,
      userId,
    },
  })

  if (!existing) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "সাপোর্ট কথোপকথনটি খুঁজে পাওয়া যায়নি।",
    })
  }

  const trimmed = input.body.trim()
  const preview = buildPreview(trimmed)
  const now = new Date()

  const [message] = await db.$transaction([
    db.supportMessage.create({
      data: {
        conversationId: existing.id,
        senderType: "TENANT_USER",
        senderId: userId,
        senderName: userName,
        body: trimmed,
        isRead: false,
      },
    }),
    db.supportConversation.update({
      where: { id: existing.id },
      data: {
        status: "WAITING_ADMIN",
        lastMessageAt: now,
        lastMessagePreview: preview,
        unreadByAdmin: { increment: 1 },
        unreadByTenant: 0,
      },
    }),
  ])

  try {
    await NotificationDispatcher.sendToSuperAdmins(
      {
        tenantId,
        title: `Support reply from ${tenantName}`,
        titleBn: `${tenantName} থেকে নতুন সাপোর্ট বার্তা`,
        message: `${userName}: ${preview}`,
        messageBn: `${userName}: ${preview}`,
        category: "SUPPORT",
        priority: "HIGH",
        actionUrl: `/support?thread=${existing.id}`,
        metadata: {
          type: "SUPPORT_MESSAGE",
          conversationId: existing.id,
          tenantId,
        },
      },
      db
    )
  } catch (err) {
    console.warn("[SupportService] Failed to notify super admins:", err)
  }

  return message
}

// ── Public Home Support Operations ───────────────────────────────────────

export async function listPublicSupportConversations(
  db: PrismaClient,
  visitorToken: string,
  limit = 15
) {
  const [items, unreadAggregate] = await Promise.all([
    db.supportConversation.findMany({
      where: {
        source: "HOME",
        visitorToken,
      },
      orderBy: { lastMessageAt: "desc" },
      take: limit,
    }),
    db.supportConversation.aggregate({
      where: {
        source: "HOME",
        visitorToken,
      },
      _sum: { unreadByTenant: true },
    }),
  ])

  return {
    items,
    totalUnread: unreadAggregate._sum.unreadByTenant ?? 0,
  }
}

export async function getPublicSupportConversationMessages(
  db: PrismaClient,
  conversationId: string,
  visitorToken: string
) {
  const conversation = await db.supportConversation.findFirst({
    where: {
      id: conversationId,
      source: "HOME",
      visitorToken,
    },
  })

  if (!conversation) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "সাপোর্ট কথোপকথনটি খুঁজে পাওয়া যায়নি।",
    })
  }

  if (conversation.unreadByTenant > 0) {
    await db.$transaction([
      db.supportConversation.update({
        where: { id: conversation.id },
        data: { unreadByTenant: 0 },
      }),
      db.supportMessage.updateMany({
        where: {
          conversationId: conversation.id,
          senderType: { in: ["ADMIN", "AI", "SYSTEM"] },
          isRead: false,
        },
        data: { isRead: true, readAt: new Date() },
      }),
    ])
  }

  const messages = await db.supportMessage.findMany({
    where: { conversationId: conversation.id },
    orderBy: { createdAt: "asc" },
  })

  return {
    conversation: {
      ...conversation,
      unreadByTenant: 0,
    },
    messages,
  }
}

export async function createPublicSupportConversation(
  db: PrismaClient,
  params: {
    userId?: string | null
    input: PublicCreateSupportConversationInput
  }
) {
  const { userId, input } = params
  const topic = input.topic || "GENERAL"
  const subject = input.subject?.trim() || TOPIC_LABELS_BN[topic] || "হোম সহায়তা অনুরোধ"
  const preview = buildPreview(input.message)
  const now = new Date()

  const conversation = await db.supportConversation.create({
    data: {
      source: "HOME",
      tenantId: null,
      userId: userId || null,
      visitorToken: input.visitorToken,
      guestName: input.guestName.trim(),
      guestPhone: input.guestPhone.trim(),
      guestEmail: input.guestEmail?.trim() || null,
      guestInstitution: input.guestInstitution?.trim() || null,
      topic,
      subject,
      status: "WAITING_ADMIN",
      handlingMode: "HUMAN",
      lastMessageAt: now,
      lastMessagePreview: preview,
      unreadByTenant: 0,
      unreadByAdmin: 1,
      metadata: {
        sourcePathname: input.pathname || null,
      },
      messages: {
        create: {
          senderType: "GUEST",
          senderId: userId || null,
          senderName: input.guestName.trim(),
          body: input.message.trim(),
          isRead: false,
        },
      },
    },
    include: {
      messages: true,
    },
  })

  try {
    await NotificationDispatcher.sendToSuperAdmins(
      {
        title: `New home visitor message from ${input.guestName.trim()}`,
        titleBn: `হোম পোর্টাল থেকে নতুন বার্তা (${input.guestName.trim()})`,
        message: `${input.guestPhone.trim()}: ${preview}`,
        messageBn: `${input.guestPhone.trim()}: ${preview}`,
        category: "SUPPORT",
        priority: "HIGH",
        actionUrl: `/support?thread=${conversation.id}`,
        metadata: {
          type: "SUPPORT_MESSAGE",
          conversationId: conversation.id,
          source: "HOME",
        },
      },
      db
    )
  } catch (err) {
    console.warn("[SupportService] Failed to notify super admins for home lead:", err)
  }

  return conversation
}

export async function sendPublicSupportMessage(
  db: PrismaClient,
  params: {
    userId?: string | null
    input: PublicSendSupportMessageInput
  }
) {
  const { userId, input } = params

  const existing = await db.supportConversation.findFirst({
    where: {
      id: input.conversationId,
      source: "HOME",
      visitorToken: input.visitorToken,
    },
  })

  if (!existing) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "সাপোর্ট কথোপকথনটি খুঁজে পাওয়া যায়নি।",
    })
  }

  const trimmed = input.body.trim()
  const preview = buildPreview(trimmed)
  const senderLabel = existing.guestName || "অতিথি ব্যবহারকারী"

  const [message] = await db.$transaction([
    db.supportMessage.create({
      data: {
        conversationId: existing.id,
        senderType: "GUEST",
        senderId: userId || existing.userId || null,
        senderName: senderLabel,
        body: trimmed,
        isRead: false,
      },
    }),
    db.supportConversation.update({
      where: { id: existing.id },
      data: {
        status: "WAITING_ADMIN",
        lastMessageAt: new Date(),
        lastMessagePreview: preview,
        unreadByAdmin: { increment: 1 },
        unreadByTenant: 0,
      },
    }),
  ])

  try {
    await NotificationDispatcher.sendToSuperAdmins(
      {
        title: `Home visitor reply from ${senderLabel}`,
        titleBn: `হোম ভিজিটর থেকে নতুন বার্তা (${senderLabel})`,
        message: preview,
        messageBn: preview,
        category: "SUPPORT",
        priority: "HIGH",
        actionUrl: `/support?thread=${existing.id}`,
        metadata: {
          type: "SUPPORT_MESSAGE",
          conversationId: existing.id,
          source: "HOME",
        },
      },
      db
    )
  } catch (err) {
    console.warn("[SupportService] Failed to notify super admins for home reply:", err)
  }

  return message
}

// ── Admin Support Operations ─────────────────────────────────────────────

export async function adminListSupportConversations(
  db: PrismaClient,
  input: AdminListSupportConversationsInput
) {
  const page = input.page || 1
  const limit = input.limit || 25
  const skip = (page - 1) * limit

  const where: any = {}
  if (input.source) {
    where.source = input.source
  }
  if (input.status) {
    where.status = input.status
  }
  if (input.search) {
    where.OR = [
      { subject: { contains: input.search, mode: "insensitive" } },
      { lastMessagePreview: { contains: input.search, mode: "insensitive" } },
      { guestName: { contains: input.search, mode: "insensitive" } },
      { guestPhone: { contains: input.search, mode: "insensitive" } },
      { guestEmail: { contains: input.search, mode: "insensitive" } },
      { guestInstitution: { contains: input.search, mode: "insensitive" } },
      { tenant: { name: { contains: input.search, mode: "insensitive" } } },
      { tenant: { nameBn: { contains: input.search, mode: "insensitive" } } },
      { user: { name: { contains: input.search, mode: "insensitive" } } },
      { user: { email: { contains: input.search, mode: "insensitive" } } },
    ]
  }

  const [items, totalItems, unreadAggregate] = await Promise.all([
    db.supportConversation.findMany({
      where,
      orderBy: [{ unreadByAdmin: "desc" }, { lastMessageAt: "desc" }],
      skip,
      take: limit,
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
            nameBn: true,
            slug: true,
            logo: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            phoneNumber: true,
          },
        },
      },
    }),
    db.supportConversation.count({ where }),
    db.supportConversation.aggregate({
      _sum: { unreadByAdmin: true },
    }),
  ])

  return {
    items,
    totalItems,
    totalPages: Math.ceil(totalItems / limit) || 1,
    page,
    limit,
    totalUnread: unreadAggregate._sum.unreadByAdmin ?? 0,
  }
}

export async function adminGetSupportUnreadCount(db: PrismaClient) {
  const agg = await db.supportConversation.aggregate({
    _sum: { unreadByAdmin: true },
  })
  return { count: agg._sum.unreadByAdmin ?? 0 }
}

export async function adminGetSupportConversationMessages(
  db: PrismaClient,
  conversationId: string
) {
  const conversation = await db.supportConversation.findUnique({
    where: { id: conversationId },
    include: {
      tenant: {
        select: {
          id: true,
          name: true,
          nameBn: true,
          slug: true,
          logo: true,
        },
      },
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
          phoneNumber: true,
        },
      },
    },
  })

  if (!conversation) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Support conversation not found.",
    })
  }

  if (conversation.unreadByAdmin > 0) {
    await db.$transaction([
      db.supportConversation.update({
        where: { id: conversation.id },
        data: { unreadByAdmin: 0 },
      }),
      db.supportMessage.updateMany({
        where: {
          conversationId: conversation.id,
          senderType: { in: ["TENANT_USER", "GUEST"] },
          isRead: false,
        },
        data: { isRead: true, readAt: new Date() },
      }),
    ])
  }

  const messages = await db.supportMessage.findMany({
    where: { conversationId: conversation.id },
    orderBy: { createdAt: "asc" },
  })

  return {
    conversation: {
      ...conversation,
      unreadByAdmin: 0,
    },
    messages,
  }
}

export async function adminSendSupportMessage(
  db: PrismaClient,
  params: {
    adminId: string
    adminName: string
    input: AdminSendSupportMessageInput
  }
) {
  const { adminId, adminName, input } = params

  const existing = await db.supportConversation.findUnique({
    where: { id: input.conversationId },
  })

  if (!existing) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Support conversation not found.",
    })
  }

  const trimmed = input.body.trim()
  const preview = buildPreview(trimmed)
  const now = new Date()

  const [message] = await db.$transaction([
    db.supportMessage.create({
      data: {
        conversationId: existing.id,
        senderType: "ADMIN",
        senderId: adminId,
        senderName: adminName,
        body: trimmed,
        isRead: false,
      },
    }),
    db.supportConversation.update({
      where: { id: existing.id },
      data: {
        status: "WAITING_USER",
        assignedAdminId: existing.assignedAdminId ?? adminId,
        lastMessageAt: now,
        lastMessagePreview: preview,
        unreadByTenant: { increment: 1 },
        unreadByAdmin: 0,
      },
    }),
  ])

  if (existing.userId) {
    try {
      await NotificationDispatcher.send(
        {
          tenantId: existing.tenantId,
          userId: existing.userId,
          title: "New reply from Shikhonary Support",
          titleBn: "শিখনারী সাপোর্ট টিম থেকে উত্তর এসেছে",
          message: preview,
          messageBn: preview,
          category: "SUPPORT",
          priority: "HIGH",
          actionUrl: `/?support=open&thread=${existing.id}`,
          metadata: {
            type: "SUPPORT_MESSAGE",
            conversationId: existing.id,
            senderName: adminName,
          },
        },
        db
      )
    } catch (err) {
      console.warn("[SupportService] Failed to dispatch tenant push notification:", err)
    }
  }

  return message
}

export async function adminUpdateSupportConversationStatus(
  db: PrismaClient,
  adminId: string,
  adminName: string,
  input: AdminUpdateSupportStatusInput
) {
  const existing = await db.supportConversation.findUnique({
    where: { id: input.conversationId },
  })

  if (!existing) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Support conversation not found.",
    })
  }

  const statusNote =
    input.status === "RESOLVED"
      ? "সাপোর্ট টিম এই টিকেটটি সমাধান হিসেবে চিহ্নিত করেছে।"
      : input.status === "CLOSED"
      ? "এই সাপোর্ট কথোপকথনটি বন্ধ করা হয়েছে।"
      : input.status === "OPEN"
      ? "সাপোর্ট কথোপকথনটি পুনরায় চালু করা হয়েছে।"
      : null

  const updated = await db.$transaction(async (tx) => {
    const conv = await tx.supportConversation.update({
      where: { id: existing.id },
      data: {
        status: input.status,
        assignedAdminId: existing.assignedAdminId ?? adminId,
        ...(statusNote ? { lastMessageAt: new Date(), lastMessagePreview: statusNote } : {}),
      },
    })

    if (statusNote) {
      await tx.supportMessage.create({
        data: {
          conversationId: existing.id,
          senderType: "SYSTEM",
          senderId: adminId,
          senderName: adminName,
          body: statusNote,
          isRead: true,
        },
      })
    }

    return conv
  })

  return updated
}
