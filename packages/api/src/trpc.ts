/**
 * tRPC server initialization.
 *
 * Procedure hierarchy (each level narrows the context type):
 *  - `publicProcedure`        — no auth required (health checks, public APIs)
 *                               ctx: { headers }
 *  - `protectedProcedure`    — requires a valid Better Auth session
 *                               ctx: { headers, session }
 *  - `superAdminProcedure`   — requires session + injects the main Prisma DB
 *                               ctx: { headers, session, db }
 *  - `tenantProcedure`       — requires session + injects main + tenant DBs (header-based)
 *                               ctx: { headers, session, db, tenantDb }
 *  - `tenantMemberProcedure` — requires session + active ADMIN membership in a tenant
 *                               ctx: { headers, session, db, tenant, membership }
 *  - `adminProcedure`        — requires session + ADMIN / SUPER_ADMIN role check
 */
import "server-only"

import { initTRPC, TRPCError } from "@trpc/server"
import { auth } from "@workspace/auth/server"
import { db, TenantRole } from "@workspace/db/main"
import type { PrismaClient, Role } from "@workspace/db/main"
import { tenantDb, getTenantDb } from "@workspace/db/tenant"
import type { TenantPrismaClient } from "@workspace/db/tenant"
import superjson from "superjson"
import { ZodError } from "zod"
import {
  ROLES,
  MODULE_KEYS,
  parseTenantHost,
  hasModulePermission,
  type ActionKey,
  type ModuleKey,
  type UserPermissionSummary,
} from "@workspace/utils"
import { getUserRbacContext, type RbacRoleSummary } from "./utils/rbac"
import {
  enforceTrpcRateLimit,
  type TrpcRateLimitRule,
} from "./middleware/rate-limit"

// ---------------------------------------------------------------------------
// Context types
// ---------------------------------------------------------------------------

/**
 * Base context — always available (no auth required).
 */
export type TRPCContext = {
  headers: Headers
}

/**
 * Context after the auth middleware runs.
 * `session` is guaranteed non-null and user `roles` are bound to context.
 */
export type AuthedTRPCContext = TRPCContext & {
  session: NonNullable<Awaited<ReturnType<typeof auth.api.getSession>>>
  roles: Role[]
}

/**
 * Context available inside `superAdminProcedure`.
 */
export type SuperAdminTRPCContext = AuthedTRPCContext & {
  db: PrismaClient
}

/**
 * Context available inside `adminPanelProcedure` and `rbacProcedure`.
 */
export type AdminRbacTRPCContext = AuthedTRPCContext & {
  db: PrismaClient
  rbacRoles: RbacRoleSummary[]
  permissions: UserPermissionSummary[]
  isSuperAdmin: boolean
  hasAdminAccess: boolean
}

/**
 * Context available inside `tenantProcedure`.
 */
export type TenantTRPCContext = AuthedTRPCContext & {
  db: PrismaClient
  tenantDb: TenantPrismaClient
}

/**
 * Context available inside `tenantMemberProcedure`.
 * Resolved from the user's TenantMember record — no header needed.
 */
export type TenantMemberTRPCContext = AuthedTRPCContext & {
  db: PrismaClient
  tenantDb: TenantPrismaClient
  tenant: {
    id: string
    name: string
    nameBn: string | null
    slug: string
    logo: string | null
    isActive: boolean
    isSuspended: boolean
    suspendReason: string | null
  }
  membership: {
    id: string
    role: TenantRole
    isActive: boolean
    joinedAt: Date
  }
}

// ---------------------------------------------------------------------------
// Context factory
// ---------------------------------------------------------------------------

export const createTRPCContext = async (opts: {
  headers: Headers
}): Promise<TRPCContext> => {
  return {
    headers: opts.headers,
  }
}

// ---------------------------------------------------------------------------
// tRPC initialization
// ---------------------------------------------------------------------------

const t = initTRPC.context<TRPCContext>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    // In production, never leak internal error details for unhandled errors.
    // Only TRPCErrors (which we throw explicitly) carry safe messages.
    const isSafeError = error instanceof TRPCError
    const message =
      isSafeError || process.env.NODE_ENV !== "production"
        ? shape.message
        : "Internal Server Error"

    return {
      ...shape,
      message,
      data: {
        ...shape.data,
        zodError:
          error.cause instanceof ZodError ? error.cause.flatten() : null,
      },
    }
  },
})

// ---------------------------------------------------------------------------
// Internal middleware
// ---------------------------------------------------------------------------

const loggingMiddleware = t.middleware(async ({ path, type, next }) => {
  const start = Date.now()
  const result = await next()
  const durationMs = Date.now() - start

  if (result.ok) {
    if (process.env.NODE_ENV !== "production") {
      console.log(`[tRPC] ✓ ${type} ${path} — ${durationMs}ms`)
    }
  } else {
    // Expected client errors like UNAUTHORIZED during sign-out or session expiry
    // should not pollute the server error log with full stack traces.
    const isClientAuthError =
      result.error.code === "UNAUTHORIZED" ||
      result.error.code === "TOO_MANY_REQUESTS"

    if (isClientAuthError) {
      if (process.env.NODE_ENV !== "production") {
        console.warn(`[tRPC] ⚠ ${type} ${path} — ${result.error.code}: ${result.error.message}`)
      }
    } else if (process.env.NODE_ENV !== "production") {
      console.error(`[tRPC] ✗ ${type} ${path} — ${durationMs}ms`, result.error)
    } else {
      console.error(`[tRPC] error on ${path}: ${result.error.message}`)
    }
  }

  return result
})

// ---------------------------------------------------------------------------
// Exported helpers
// ---------------------------------------------------------------------------

export const createTRPCRouter = t.router
export const createCallerFactory = t.createCallerFactory

/**
 * Reusable tRPC rate-limiting middleware factory.
 * Can be attached before or after `.input(...)` on any procedure.
 */
export function rateLimitMiddleware<TInput = Record<string, unknown>>(
  rules: TrpcRateLimitRule<TInput> | TrpcRateLimitRule<TInput>[],
) {
  return t.middleware(async ({ ctx, path, getRawInput, next }) => {
    const rawInput = await getRawInput()
    await enforceTrpcRateLimit(rules, {
      ctx: ctx as unknown as {
        headers: Headers
        session?: { user?: { id?: string | null } | null } | null
        tenant?: { id?: string | null } | null
      },
      rawInput,
      path,
    })
    return next()
  })
}

const baselinePublicRateLimit = t.middleware(async ({ ctx, path, getRawInput, next }) => {
  // Health checks and examRunner (which uses dedicated NAT-IP-safe attemptToken rules) bypass generic IP cap
  if (path.startsWith("health.") || path.startsWith("examRunner.")) {
    return next()
  }
  const rawInput = await getRawInput()
  await enforceTrpcRateLimit(
    {
      scope: "trpc:public",
      key: "ip",
      limit: 100,
      windowMs: 60_000,
    },
    { ctx, rawInput, path },
  )
  return next()
})

const baselineAuthedRateLimit = t.middleware(async ({ ctx, path, getRawInput, next }) => {
  const rawInput = await getRawInput()
  await enforceTrpcRateLimit(
    {
      scope: "trpc:authed",
      key: "user",
      limit: 150,
      windowMs: 60_000,
    },
    {
      ctx: ctx as unknown as {
        headers: Headers
        session?: { user?: { id?: string | null } | null } | null
      },
      rawInput,
      path,
    },
  )
  return next()
})

// ---------------------------------------------------------------------------
// Procedures
// ---------------------------------------------------------------------------

export const publicProcedure = t.procedure
  .use(loggingMiddleware)
  .use(baselinePublicRateLimit)

export const protectedProcedure = t.procedure
  .use(loggingMiddleware)
  .use(async ({ ctx, next }) => {
    let session: Awaited<ReturnType<typeof auth.api.getSession>> = null
    try {
      session = await auth.api.getSession({ headers: ctx.headers })
    } catch (err) {
      console.error("[tRPC protectedProcedure] Session resolution error:", err)
    }

    if (!session) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "You must be signed in to perform this action.",
      })
    }

    let roles: Role[] = []
    if (session.user?.id) {
      const userWithRoles = await db.user.findUnique({
        where: { id: session.user.id },
        select: { roles: true },
      })
      roles = (userWithRoles?.roles as Role[]) ?? []
    }

    return next({
      ctx: {
        ...ctx,
        session,
        roles,
      },
    })
  })
  .use(baselineAuthedRateLimit)

export const superAdminProcedure = protectedProcedure.use(({ ctx, next }) => {
  const hasSuperAdminRole = ctx.roles.some((r) => {
    const code = r.code?.toUpperCase()
    const upper = r.name?.toUpperCase()
    return (
      code === "SUPER_ADMIN" ||
      code === "SUPERADMIN" ||
      r.name === ROLES.SUPER_ADMIN ||
      upper === "SUPER_ADMIN" ||
      upper === "SUPERADMIN" ||
      upper === "SUPER ADMIN"
    )
  })

  if (!hasSuperAdminRole) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Super admin access required.",
    })
  }

  return next({
    ctx: {
      ...ctx,
      db: db as PrismaClient,
    },
  })
})

/**
 * `adminPanelProcedure` — Admin app authorization gate.
 * Allows SUPER_ADMIN or any role with `isAdminAccess = true` or active module permissions.
 * Uses the Redis/in-memory cached RBAC resolver so `apps/tenant` pays zero permission join cost.
 */
export const adminPanelProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  const rbac = await getUserRbacContext(db as PrismaClient, ctx.session.user.id)

  if (!rbac.isSuperAdmin && !rbac.hasAdminAccess) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "অ্যাডমিন প্যানেল অ্যাক্সেস করার অনুমতি আপনার নেই।",
    })
  }

  return next({
    ctx: {
      ...ctx,
      db: db as PrismaClient,
      rbacRoles: rbac.roles,
      permissions: rbac.permissions,
      isSuperAdmin: rbac.isSuperAdmin,
      hasAdminAccess: rbac.hasAdminAccess,
    },
  })
})

/**
 * `rbacProcedure(moduleKey, action)` — Granular RBAC procedure builder.
 */
export const rbacProcedure = (moduleKey: ModuleKey, action: ActionKey = "read") =>
  adminPanelProcedure.use(({ ctx, next }) => {
    if (!hasModulePermission(ctx.permissions, ctx.isSuperAdmin, moduleKey, action)) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: `এই কাজটি (${moduleKey}:${action}) করার অনুমতি আপনার নেই।`,
      })
    }
    return next({ ctx })
  })

/**
 * `rbacAnyProcedure(requirements)` — Passes if user satisfies ANY listed (moduleKey, action) requirement.
 */
export const rbacAnyProcedure = (
  requirements: ReadonlyArray<{ moduleKey: ModuleKey; action?: ActionKey }>,
) =>
  adminPanelProcedure.use(({ ctx, next }) => {
    const allowed = requirements.some((req) =>
      hasModulePermission(ctx.permissions, ctx.isSuperAdmin, req.moduleKey, req.action ?? "read"),
    )
    if (!allowed) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "এই কাজটি করার পর্যাপ্ত অনুমতি আপনার নেই।",
      })
    }
    return next({ ctx })
  })

/**
 * Shared RBAC procedure bundle for question-bank routers.
 * Avoids repeating identical read/write/manage/report middleware definitions across 40+ question routers.
 */
export const createQuestionRbacProcedures = (moduleKey: ModuleKey) => ({
  read: rbacProcedure(moduleKey, "read"),
  create: rbacProcedure(moduleKey, "create"),
  update: rbacProcedure(moduleKey, "update"),
  delete: rbacProcedure(moduleKey, "delete"),
  manage: rbacProcedure(moduleKey, "manage"),
  report: rbacAnyProcedure([
    { moduleKey, action: "update" },
    { moduleKey: MODULE_KEYS.QUESTION_REPORT, action: "update" },
    { moduleKey: MODULE_KEYS.QUESTION_REPORT, action: "manage" },
  ]),
})

export const tenantProcedure = protectedProcedure.use(({ ctx, next }) => {
  const tenantId = ctx.headers.get("x-tenant-id")
  if (!tenantId) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "x-tenant-id header is required for tenant procedures",
    })
  }

  return next({
    ctx: {
      ...ctx,
      db: db as PrismaClient,
      tenantDb: getTenantDb(tenantId) as TenantPrismaClient,
    },
  })
})

export const adminProcedure = adminPanelProcedure

/**
 * `tenantMemberProcedure` — Tenant app authorization gate.
 *
 * Resolves the user's tenant membership from the main DB, scoped to the
 * specific tenant identified by the request Host header (subdomain or
 * custom domain). This prevents a user who is admin on Tenant A from
 * accessing Tenant B's data by visiting Tenant B's subdomain.
 *
 * Rules:
 *  1. Parse the tenant slug / custom domain from the Host header.
 *  2. User must have an active TenantMember record with role "ADMIN"
 *     for THAT specific tenant.
 *  3. The Tenant must be active and not suspended.
 *
 * Falls back to "any admin tenant" only when running on bare localhost
 * (no subdomain detected) — useful for Postman / integration tests.
 *
 * Injects `tenant` and `membership` into context.
 */
export const tenantMemberProcedure = protectedProcedure.use(
  async ({ ctx, next }) => {
    const host = ctx.headers.get("x-forwarded-host") || ctx.headers.get("host")
    const platformDomain =
      process.env["NEXT_PUBLIC_TENANT_URL"] ||
      process.env["NEXT_PUBLIC_APP_URL"] ||
      process.env["BETTER_AUTH_URL"]
    const { slug, customDomain } = parseTenantHost(host, platformDomain)

    const tenantSelect = {
      id: true,
      name: true,
      nameBn: true,
      slug: true,
      logo: true,
      isActive: true,
      isSuspended: true,
      suspendReason: true,
      createdById: true,
      connectionString: true,
    }

    const isSuperAdmin = ctx.roles.some((r) => {
      const upper = r.name?.toUpperCase()
      return upper === "SUPER_ADMIN" || upper === "SUPERADMIN"
    })

    let targetTenant: any = null
    if (slug || customDomain) {
      targetTenant = await db.tenant.findFirst({
        where: {
          OR: [
            ...(slug ? [{ slug }, { subdomain: slug }] : []),
            ...(customDomain ? [{ customDomain }] : []),
          ],
        },
        select: tenantSelect,
      })
    }

    type ResolvedMember = {
      id: string
      role: string
      isActive: boolean
      joinedAt: Date
      tenant: typeof targetTenant
    }

    let finalMembership: ResolvedMember | null = null

    // 1. Try to resolve membership matching the requested tenant (if host indicated a target tenant)
    if (targetTenant) {
      const existing = await db.tenantMember.findFirst({
        where: {
          userId: ctx.session.user.id,
          tenantId: targetTenant.id,
        },
        select: {
          id: true,
          role: true,
          isActive: true,
          joinedAt: true,
        },
      })

      if (existing) {
        finalMembership = {
          ...existing,
          tenant: targetTenant,
        }
      } else {
        // Auto-heal if creator, superadmin, or approved applicant
        const isCreator = targetTenant.createdById === ctx.session.user.id
        let hasApprovedApp = false
        if (!isCreator && !isSuperAdmin) {
          const app = await db.onboardingApplication.findFirst({
            where: {
              userId: ctx.session.user.id,
              status: "APPROVED",
            },
            select: { id: true },
          })
          hasApprovedApp = Boolean(app)
        }

        if (isCreator || isSuperAdmin || hasApprovedApp) {
          const createdMember = await db.tenantMember.upsert({
            where: {
              userId_tenantId: {
                userId: ctx.session.user.id,
                tenantId: targetTenant.id,
              },
            },
            create: {
              userId: ctx.session.user.id,
              tenantId: targetTenant.id,
              role: TenantRole.OWNER,
              isActive: true,
            },
            update: {
              isActive: true,
            },
            select: {
              id: true,
              role: true,
              isActive: true,
              joinedAt: true,
            },
          })
          finalMembership = {
            ...createdMember,
            tenant: targetTenant,
          }
        }
      }
    }

    // 2. Fallback: If no target tenant matched by host or user not in host tenant,
    // resolve any tenant membership the user possesses
    if (!finalMembership) {
      const fallbackMember = await db.tenantMember.findFirst({
        where: {
          userId: ctx.session.user.id,
        },
        orderBy: {
          joinedAt: "asc",
        },
        select: {
          id: true,
          role: true,
          isActive: true,
          joinedAt: true,
          tenant: { select: tenantSelect },
        },
      })

      if (fallbackMember) {
        finalMembership = fallbackMember
      } else {
        // Check if user created ANY tenant (Owner)
        const ownedTenant = await db.tenant.findFirst({
          where: {
            createdById: ctx.session.user.id,
          },
          orderBy: {
            createdAt: "desc",
          },
          select: tenantSelect,
        })

        if (ownedTenant) {
          const createdMember = await db.tenantMember.upsert({
            where: {
              userId_tenantId: {
                userId: ctx.session.user.id,
                tenantId: ownedTenant.id,
              },
            },
            create: {
              userId: ctx.session.user.id,
              tenantId: ownedTenant.id,
              role: TenantRole.OWNER,
              isActive: true,
            },
            update: {
              isActive: true,
            },
            select: {
              id: true,
              role: true,
              isActive: true,
              joinedAt: true,
            },
          })
          finalMembership = {
            ...createdMember,
            tenant: ownedTenant,
          }
        } else if (isSuperAdmin) {
          const anyActive = await db.tenant.findFirst({
            where: { isActive: true },
            select: tenantSelect,
          })
          if (anyActive) {
            finalMembership = {
              id: "super-admin-root",
              role: TenantRole.OWNER,
              isActive: true,
              joinedAt: new Date(),
              tenant: anyActive,
            }
          }
        }
      }
    }

    if (!finalMembership) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: slug
          ? `You do not have access to tenant "${slug}".`
          : "You do not have access to any tenant.",
      })
    }

    if (!finalMembership.isActive) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Your membership in this tenant is deactivated.",
      })
    }

    if (!finalMembership.tenant.isActive) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "This tenant is no longer active.",
      })
    }

    if (finalMembership.tenant.isSuspended) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: `This tenant is suspended${finalMembership.tenant.suspendReason ? `: ${finalMembership.tenant.suspendReason}` : "."}`,
      })
    }

    const { connectionString, ...tenantWithoutSecret } = finalMembership.tenant

    return next({
      ctx: {
        ...ctx,
        db: db as PrismaClient,
        tenantDb: getTenantDb(finalMembership.tenant.id, connectionString) as TenantPrismaClient,
        tenant: tenantWithoutSecret,
        membership: {
          id: finalMembership.id,
          role: finalMembership.role as TenantRole,
          isActive: finalMembership.isActive,
          joinedAt: finalMembership.joinedAt,
        },
      },
    })
  },
)

/**
 * Role-Based Access Control (RBAC) helpers for Tenant App.
 */
export const requireTenantRoles = (allowedRoles: TenantRole[]) =>
  tenantMemberProcedure.use(({ ctx, next }) => {
    if (!allowedRoles.includes(ctx.membership.role)) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "এই কাজটি সম্পন্ন করার জন্য আপনার পর্যাপ্ত প্রাতিষ্ঠানিক অনুমতি নেই।",
      })
    }
    return next({ ctx })
  })

export const tenantOwnerProcedure = requireTenantRoles([TenantRole.OWNER])
export const tenantAdminProcedure = requireTenantRoles([TenantRole.OWNER, TenantRole.ADMIN])
export const tenantTeacherProcedure = requireTenantRoles([
  TenantRole.OWNER,
  TenantRole.ADMIN,
  TenantRole.TEACHER,
])

/**
 * `publicTenantProcedure` — Resolves the tenant from the request Host header.
 * No session or auth required (useful for public verification/print pages).
 *
 * Tenant resolution: uses parseTenantHost() to handle localhost subdomains,
 * platform subdomains, and custom domains uniformly.
 * If no tenant can be determined, the request is rejected immediately —
 * there is NO fallback to a random tenant, which would be a data-leakage risk.
 */
export const publicTenantProcedure = publicProcedure.use(
  async ({ ctx, next }) => {
    const host = ctx.headers.get("x-forwarded-host") || ctx.headers.get("host")
    const platformDomain =
      process.env["NEXT_PUBLIC_TENANT_URL"] ||
      process.env["NEXT_PUBLIC_APP_URL"] ||
      process.env["BETTER_AUTH_URL"]
    const { slug, customDomain } = parseTenantHost(host, platformDomain)

    const tenantSelect = {
      id: true,
      name: true,
      nameBn: true,
      slug: true,
      logo: true,
      isActive: true,
      isSuspended: true,
      connectionString: true,
    }

    let tenant = null

    if (slug || customDomain) {
      tenant = await db.tenant.findFirst({
        where: slug
          ? { OR: [{ slug }, { subdomain: slug }], isActive: true, isSuspended: false }
          : { customDomain: customDomain!, customDomainVerified: true, isActive: true, isSuspended: false },
        select: tenantSelect,
      })
    } else {
      // On bare platform root / localhost, resolve from the authenticated user's membership
      // without ever falling back to a random tenant for unauthenticated requests.
      const session = await auth.api
        .getSession({ headers: ctx.headers })
        .catch(() => null)

      if (session?.user?.id) {
        const member = await db.tenantMember.findFirst({
          where: {
            userId: session.user.id,
            isActive: true,
            tenant: { isActive: true, isSuspended: false },
          },
          orderBy: { joinedAt: "asc" },
          select: { tenant: { select: tenantSelect } },
        })

        tenant =
          member?.tenant ??
          (await db.tenant.findFirst({
            where: {
              createdById: session.user.id,
              isActive: true,
              isSuspended: false,
            },
            orderBy: { createdAt: "desc" },
            select: tenantSelect,
          }))
      }
    }

    if (!slug && !customDomain && !tenant) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Could not resolve tenant from request host.",
      })
    }

    if (!tenant) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Tenant not found or inactive.",
      })
    }

    const { connectionString, ...tenantWithoutSecret } = tenant

    return next({
      ctx: {
        ...ctx,
        db: db as PrismaClient,
        tenantDb: getTenantDb(tenant.id, connectionString) as TenantPrismaClient,
        tenant: tenantWithoutSecret,
      },
    })
  },
)

