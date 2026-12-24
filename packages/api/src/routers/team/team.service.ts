import type { PrismaClient } from "@workspace/db/main"
import { TenantRole } from "@workspace/db/main"
import { sendInvitationEmail } from "@workspace/email"
import { TRPCError } from "@trpc/server"
import type {
  InviteMemberInput,
  UpdateMemberRoleInput,
  RemoveMemberInput,
  RevokeInvitationInput,
  ResendInvitationInput,
} from "./team.schema"

export async function listTeamMembers(db: PrismaClient, tenantId: string) {
  const members = await db.tenantMember.findMany({
    where: {
      tenantId,
      isActive: true,
    },
    include: {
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
    orderBy: [{ joinedAt: "asc" }],
  })

  // Sort so OWNER is first, then ADMIN, TEACHER, OPERATOR
  const rolePriority: Record<string, number> = {
    OWNER: 1,
    ADMIN: 2,
    TEACHER: 3,
    OPERATOR: 4,
  }

  return members.sort((a, b) => {
    const prioA = rolePriority[a.role] || 99
    const prioB = rolePriority[b.role] || 99
    if (prioA !== prioB) return prioA - prioB
    return a.joinedAt.getTime() - b.joinedAt.getTime()
  })
}

export async function listTeamInvitations(db: PrismaClient, tenantId: string) {
  return db.tenantInvitation.findMany({
    where: {
      tenantId,
      status: "PENDING",
    },
    orderBy: { createdAt: "desc" },
  })
}

export async function inviteTeamMember(
  db: PrismaClient,
  tenant: { id: string; name: string; nameBn?: string | null },
  inviter: { name?: string | null; email?: string | null },
  input: InviteMemberInput
) {
  const email = input.email.toLowerCase().trim()

  // 1. Check if user is already an active member
  const existingUser = await db.user.findFirst({
    where: { email },
    select: { id: true },
  })

  if (existingUser) {
    const existingMember = await db.tenantMember.findFirst({
      where: {
        userId: existingUser.id,
        tenantId: tenant.id,
        isActive: true,
      },
    })
    if (existingMember) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "এই ব্যবহারকারী ইতিমধ্যে আপনার প্রতিষ্ঠানের সক্রিয় সদস্য।",
      })
    }
  }

  // 1b. Enforce subscription plan teacher/member seat limit
  const [subscription, activeMemberCount, pendingInviteCount, existingPendingForEmail] =
    await Promise.all([
      db.subscription.findUnique({
        where: { tenantId: tenant.id },
        select: {
          customTeacherLimit: true,
          plan: { select: { defaultTeacherLimit: true } },
        },
      }),
      db.tenantMember.count({
        where: { tenantId: tenant.id, isActive: true },
      }),
      db.tenantInvitation.count({
        where: {
          tenantId: tenant.id,
          status: "PENDING",
          expiresAt: { gt: new Date() },
        },
      }),
      db.tenantInvitation.findFirst({
        where: {
          tenantId: tenant.id,
          email,
          status: "PENDING",
          expiresAt: { gt: new Date() },
        },
        select: { id: true },
      }),
    ])

  const teacherLimit =
    subscription?.customTeacherLimit ??
    subscription?.plan?.defaultTeacherLimit ??
    10

  const effectiveSeatUsage =
    activeMemberCount + pendingInviteCount - (existingPendingForEmail ? 1 : 0)

  if (teacherLimit > 0 && effectiveSeatUsage >= teacherLimit) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: `আপনার বর্তমান প্ল্যানের সর্বোচ্চ টিম সদস্য সীমা (${teacherLimit} জন) পূর্ণ হয়ে গেছে। নতুন সদস্য আমন্ত্রণ জানাতে প্ল্যান আপগ্রেড করুন।`,
    })
  }

  // 2. Generate token & expiration (7 days)
  const crypto = await import("crypto")
  const token = crypto.randomBytes(32).toString("hex")
  const expiresAt = new Date()
  expiresAt.setDate(expiresAt.getDate() + 7)

  // 3. Upsert invitation
  const invitation = await db.tenantInvitation.upsert({
    where: {
      email_tenantId: {
        email,
        tenantId: tenant.id,
      },
    },
    create: {
      tenantId: tenant.id,
      email,
      name: input.name,
      role: input.role as TenantRole,
      message: input.message,
      token,
      expiresAt,
      invitedBy: inviter.name || inviter.email || "প্রতিষ্ঠানের প্রশাসক",
      status: "PENDING",
    },
    update: {
      name: input.name,
      role: input.role as TenantRole,
      message: input.message,
      token,
      expiresAt,
      status: "PENDING",
    },
  })

  // 4. Dispatch Email
  const baseUrl =
    process.env.NEXT_PUBLIC_TENANT_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3001"
  const invitationLink = `${baseUrl.replace(/\/$/, "")}/accept-invitation?token=${token}`

  try {
    await sendInvitationEmail({
      to: email,
      tenantName: tenant.nameBn || tenant.name,
      inviterName: inviter.name || "অধ্যক্ষ / অ্যাডমিন",
      invitationLink,
      recipientName: input.name || undefined,
      message: input.message || undefined,
    })
  } catch (err) {
    console.error(`[Team Invite Email Error] Failed to send email to ${email}:`, err)
  }

  return invitation
}

export async function updateTeamMemberRole(
  db: PrismaClient,
  tenantId: string,
  currentMember: { id: string; role: TenantRole },
  input: UpdateMemberRoleInput
) {
  const target = await db.tenantMember.findUnique({
    where: { id: input.memberId },
  })

  if (!target || target.tenantId !== tenantId) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "সদস্য রেকর্ডটি পাওয়া যায়নি।",
    })
  }

  // Safety rule 1: Target is OWNER
  if (target.role === TenantRole.OWNER) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "প্রতিষ্ঠানের প্রধান বা স্বত্বাধিকারীর (Owner) ভূমিকা পরিবর্তন করা সম্ভব নয়।",
    })
  }

  // Safety rule 2: ADMIN cannot promote to OWNER or change an ADMIN if not OWNER
  if (currentMember.role === TenantRole.ADMIN) {
    if (target.role === TenantRole.ADMIN) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "শুধুমাত্র প্রধান বা স্বত্বাধিকারী (Owner) অপর কোনো প্রশাসকের ভূমিকা পরিবর্তন করতে পারেন।",
      })
    }
  }

  return db.tenantMember.update({
    where: { id: input.memberId },
    data: { role: input.role as TenantRole },
  })
}

export async function removeTeamMember(
  db: PrismaClient,
  tenantId: string,
  currentMember: { id: string; role: TenantRole },
  input: RemoveMemberInput
) {
  const target = await db.tenantMember.findUnique({
    where: { id: input.memberId },
  })

  if (!target || target.tenantId !== tenantId) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "সদস্য রেকর্ডটি পাওয়া যায়নি।",
    })
  }

  // Safety rule 1: Cannot remove yourself
  if (target.id === currentMember.id) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "আপনি নিজেকে প্রতিষ্ঠান থেকে অপসারণ করতে পারবেন না।",
    })
  }

  // Safety rule 2: Cannot remove OWNER
  if (target.role === TenantRole.OWNER) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "প্রতিষ্ঠানের স্বত্বাধিকারীকে (Owner) অপসারণ করা সম্ভব নয়।",
    })
  }

  // Safety rule 3: ADMIN cannot remove another ADMIN
  if (currentMember.role === TenantRole.ADMIN && target.role === TenantRole.ADMIN) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "শুধুমাত্র স্বত্বাধিকারী (Owner) অন্য কোনো প্রশাসককে অপসারণ করতে পারেন।",
    })
  }

  return db.tenantMember.delete({
    where: { id: input.memberId },
  })
}

export async function revokeTeamInvitation(
  db: PrismaClient,
  tenantId: string,
  input: RevokeInvitationInput
) {
  const inv = await db.tenantInvitation.findUnique({
    where: { id: input.invitationId },
  })

  if (!inv || inv.tenantId !== tenantId) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "আমন্ত্রণপত্রটি পাওয়া যায়নি।",
    })
  }

  return db.tenantInvitation.delete({
    where: { id: input.invitationId },
  })
}

export async function resendTeamInvitation(
  db: PrismaClient,
  tenant: { id: string; name: string; nameBn?: string | null },
  inviter: { name?: string | null; email?: string | null },
  input: ResendInvitationInput
) {
  const inv = await db.tenantInvitation.findUnique({
    where: { id: input.invitationId },
  })

  if (!inv || inv.tenantId !== tenant.id) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "আমন্ত্রণপত্রটি পাওয়া যায়নি।",
    })
  }

  const crypto = await import("crypto")
  const token = crypto.randomBytes(32).toString("hex")
  const expiresAt = new Date()
  expiresAt.setDate(expiresAt.getDate() + 7)

  const updated = await db.tenantInvitation.update({
    where: { id: input.invitationId },
    data: {
      token,
      expiresAt,
      status: "PENDING",
    },
  })

  const baseUrl =
    process.env.NEXT_PUBLIC_TENANT_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3001"
  const invitationLink = `${baseUrl.replace(/\/$/, "")}/accept-invitation?token=${token}`

  try {
    await sendInvitationEmail({
      to: inv.email,
      tenantName: tenant.nameBn || tenant.name,
      inviterName: inviter.name || "অধ্যক্ষ / অ্যাডমিন",
      invitationLink,
      recipientName: inv.name || undefined,
      message: inv.message || undefined,
    })
  } catch (err) {
    console.error(`[Team Resend Email Error] Failed to send email to ${inv.email}:`, err)
  }

  return updated
}
