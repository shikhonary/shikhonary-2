import "server-only"

import type { PrismaClient } from "@workspace/db/main"
import {
  getRateLimitStateJson,
  setRateLimitStateJson,
} from "@workspace/utils/rate-limit"
import type { UserPermissionSummary } from "@workspace/utils"
import { badRequest } from "./errors"

const RBAC_VERSION_KEY = "rbac:version"
const RBAC_CACHE_TTL_SEC = 60

export interface RbacRoleSummary {
  id: string
  name: string
  code: string
  description: string | null
  isSystem: boolean
  isAdminAccess: boolean
}

export interface UserRbacContext {
  roles: RbacRoleSummary[]
  permissions: UserPermissionSummary[]
  isSuperAdmin: boolean
  hasAdminAccess: boolean
}

function isRoleSuperAdmin(role: { code?: string | null; name?: string | null }): boolean {
  const code = role.code?.toUpperCase()
  const name = role.name?.toUpperCase()
  return (
    code === "SUPER_ADMIN" ||
    code === "SUPERADMIN" ||
    name === "SUPER_ADMIN" ||
    name === "SUPERADMIN" ||
    name === "SUPER ADMIN"
  )
}

function isRoleLegacyAdmin(role: { code?: string | null; name?: string | null }): boolean {
  const code = role.code?.toUpperCase()
  const name = role.name?.toUpperCase()
  return code === "ADMIN" || name === "ADMIN"
}

async function getCurrentRbacVersion(): Promise<string> {
  const state = await getRateLimitStateJson<{ v?: string }>(RBAC_VERSION_KEY)
  return state?.v ?? "1"
}

/**
 * Globally invalidates all cached RBAC resolution payloads across Upstash & in-memory stores.
 * Call after any mutation to roles, role permissions, active modules, or user role assignments.
 */
export async function invalidateRbacCache(): Promise<void> {
  await setRateLimitStateJson(RBAC_VERSION_KEY, { v: String(Date.now()) }, 86_400)
}

/**
 * Resolves and caches a user's roles, aggregated active-module permissions,
 * `isSuperAdmin`, and `hasAdminAccess` flags.
 *
 * Intentionally decoupled from `protectedProcedure` so `apps/tenant` pays zero RBAC query cost.
 */
export async function getUserRbacContext(
  db: PrismaClient,
  userId: string,
): Promise<UserRbacContext> {
  const version = await getCurrentRbacVersion()
  const cacheKey = `rbac:u:${userId}:${version}`

  const cached = await getRateLimitStateJson<UserRbacContext>(cacheKey)
  if (cached) {
    return cached
  }

  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      roles: {
        select: {
          id: true,
          name: true,
          code: true,
          description: true,
          isSystem: true,
          isAdminAccess: true,
          permissions: {
            where: {
              module: { isActive: true },
            },
            select: {
              canCreate: true,
              canRead: true,
              canUpdate: true,
              canDelete: true,
              canManage: true,
              module: {
                select: { key: true },
              },
            },
          },
        },
      },
    },
  })

  const rawRoles = user?.roles ?? []
  const roles: RbacRoleSummary[] = rawRoles.map((r) => ({
    id: r.id,
    name: r.name,
    code: r.code,
    description: r.description,
    isSystem: r.isSystem,
    isAdminAccess: r.isAdminAccess,
  }))

  const permMap = new Map<string, UserPermissionSummary>()

  for (const role of rawRoles) {
    for (const rp of role.permissions) {
      const moduleKey = rp.module?.key
      if (!moduleKey) continue

      const existing = permMap.get(moduleKey)
      if (!existing) {
        permMap.set(moduleKey, {
          moduleKey,
          canCreate: rp.canCreate,
          canRead: rp.canRead,
          canUpdate: rp.canUpdate,
          canDelete: rp.canDelete,
          canManage: rp.canManage,
        })
      } else {
        existing.canCreate = existing.canCreate || rp.canCreate
        existing.canRead = existing.canRead || rp.canRead
        existing.canUpdate = existing.canUpdate || rp.canUpdate
        existing.canDelete = existing.canDelete || rp.canDelete
        existing.canManage = existing.canManage || rp.canManage
      }
    }
  }

  const permissions = Array.from(permMap.values())
  const isSuperAdmin = roles.some(isRoleSuperAdmin)
  const hasAdminAccess =
    isSuperAdmin ||
    roles.some((r) => r.isAdminAccess || isRoleLegacyAdmin(r)) ||
    permissions.some(
      (p) => p.canRead || p.canCreate || p.canUpdate || p.canDelete || p.canManage,
    )

  const result: UserRbacContext = {
    roles,
    permissions,
    isSuperAdmin,
    hasAdminAccess,
  }

  await setRateLimitStateJson(cacheKey, result, RBAC_CACHE_TTL_SEC)
  return result
}

/**
 * Prevents removing SUPER_ADMIN from the last remaining Super Admin user (self-lockout protection).
 */
export async function ensureNotRemovingLastSuperAdmin(
  db: PrismaClient,
  targetUserId: string,
  nextRoleIds: string[],
): Promise<void> {
  const superAdminRoles = await db.role.findMany({
    where: {
      OR: [{ code: "SUPER_ADMIN" }, { name: "SUPER_ADMIN" }],
    },
    select: { id: true },
  })

  if (superAdminRoles.length === 0) return

  const superAdminRoleIds = new Set(superAdminRoles.map((r) => r.id))
  const nextKeepsSuperAdmin = nextRoleIds.some((id) => superAdminRoleIds.has(id))
  if (nextKeepsSuperAdmin) return

  const targetHasSuperAdmin = await db.user.count({
    where: {
      id: targetUserId,
      roles: { some: { id: { in: Array.from(superAdminRoleIds) } } },
    },
  })

  if (targetHasSuperAdmin === 0) return

  const totalSuperAdmins = await db.user.count({
    where: {
      roles: { some: { id: { in: Array.from(superAdminRoleIds) } } },
    },
  })

  if (totalSuperAdmins <= 1) {
    throw badRequest("সিস্টেমের একমাত্র সুপার অ্যাডমিনের রোল সরানো যাবে না।")
  }
}

/**
 * Prevents deleting the last remaining Super Admin user.
 */
export async function ensureNotDeletingLastSuperAdmin(
  db: PrismaClient,
  targetUserId: string,
): Promise<void> {
  const superAdminRoles = await db.role.findMany({
    where: {
      OR: [{ code: "SUPER_ADMIN" }, { name: "SUPER_ADMIN" }],
    },
    select: { id: true },
  })

  if (superAdminRoles.length === 0) return
  const ids = superAdminRoles.map((r) => r.id)

  const targetIsSuperAdmin = await db.user.count({
    where: {
      id: targetUserId,
      roles: { some: { id: { in: ids } } },
    },
  })

  if (targetIsSuperAdmin === 0) return

  const totalSuperAdmins = await db.user.count({
    where: {
      roles: { some: { id: { in: ids } } },
    },
  })

  if (totalSuperAdmins <= 1) {
    throw badRequest("সিস্টেমের একমাত্র সুপার অ্যাডমিন ব্যবহারকারী মুছে ফেলা যাবে না।")
  }
}
