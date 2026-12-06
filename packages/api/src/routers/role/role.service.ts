/**
 * Role domain — business logic service.
 *
 * All database queries live here, decoupled from tRPC plumbing.
 * Functions accept a typed Prisma client and return typed results.
 */
import type { PrismaClient } from "@workspace/db/main"
import { normalizeRoleCode } from "@workspace/utils"
import { badRequest, conflict, forbidden, notFound } from "../../utils/errors"
import { invalidateRbacCache } from "../../utils/rbac"
import type {
  CreateRoleInput,
  DeleteRoleInput,
  GetRoleInput,
  ListRolesInput,
  RoleForSelectionInput,
  UpdateRoleInput,
  UpdateRolePermissionsInput,
} from "./role.schema"

export async function getRolesForSelection(
  db: PrismaClient,
  input?: RoleForSelectionInput,
) {
  return db.role.findMany({
    where: input?.name
      ? {
          OR: [
            { name: { contains: input.name, mode: "insensitive" } },
            { code: { contains: input.name, mode: "insensitive" } },
          ],
        }
      : undefined,
    select: {
      id: true,
      name: true,
      code: true,
      description: true,
      isSystem: true,
      isAdminAccess: true,
    },
    orderBy: [{ isSystem: "desc" }, { name: "asc" }],
  })
}

export async function listRoles(db: PrismaClient, input: ListRolesInput) {
  const roles = await db.role.findMany({
    take: input.limit,
    skip: input.cursor ? 1 : 0,
    cursor: input.cursor ? { id: input.cursor } : undefined,
    where: input.query
      ? {
          OR: [
            { name: { contains: input.query, mode: "insensitive" } },
            { code: { contains: input.query, mode: "insensitive" } },
            { description: { contains: input.query, mode: "insensitive" } },
          ],
        }
      : undefined,
    include: {
      _count: {
        select: {
          users: true,
          permissions: true,
        },
      },
    },
    orderBy: [{ isSystem: "desc" }, { createdAt: "desc" }],
  })

  const nextCursor =
    roles.length === input.limit ? roles[roles.length - 1]?.id : undefined

  return { roles, nextCursor }
}

export async function getRoleById(db: PrismaClient, input: GetRoleInput) {
  const role = await db.role.findUnique({
    where: { id: input.id },
    include: {
      _count: {
        select: {
          users: true,
          permissions: true,
        },
      },
    },
  })
  if (!role) throw notFound("Role")
  return role
}

export async function createRole(db: PrismaClient, input: CreateRoleInput) {
  const name = input.name.trim()
  const code = normalizeRoleCode(input.code || name)

  if (!code) {
    throw badRequest("সঠিক রোল কোড বা নাম প্রদান করুন।")
  }

  const [existingName, existingCode] = await Promise.all([
    db.role.findUnique({ where: { name } }),
    db.role.findUnique({ where: { code } }),
  ])

  if (existingName) {
    throw conflict(`"${name}" নামের রোল ইতোমধ্যে বিদ্যমান।`)
  }
  if (existingCode) {
    throw conflict(`"${code}" কোডের রোল ইতোমধ্যে বিদ্যমান।`)
  }

  return db.role.create({
    data: {
      name,
      code,
      description: input.description?.trim() || null,
      isSystem: false,
      isAdminAccess: input.isAdminAccess ?? false,
    },
  })
}

export async function updateRole(db: PrismaClient, input: UpdateRoleInput) {
  const { id, name, code, description, isAdminAccess } = input

  const existing = await db.role.findUnique({
    where: { id },
  })
  if (!existing) throw notFound("Role")

  const nextName = name !== undefined ? name.trim() : existing.name
  let nextCode = existing.code

  if (code !== undefined) {
    const normalized = normalizeRoleCode(code)
    if (!normalized) {
      throw badRequest("সঠিক রোল কোড প্রদান করুন।")
    }
    if (existing.isSystem && normalized !== existing.code) {
      throw badRequest("সিস্টেম রোলের কোড পরিবর্তন করা যাবে না।")
    }
    nextCode = normalized
  }

  if (existing.isSystem && nextName !== existing.name) {
    throw badRequest("সিস্টেম রোলের নাম পরিবর্তন করা যাবে না।")
  }

  if (nextName !== existing.name) {
    const nameConflict = await db.role.findUnique({
      where: { name: nextName },
    })
    if (nameConflict) {
      throw conflict(`"${nextName}" নামের রোল ইতোমধ্যে বিদ্যমান।`)
    }
  }

  if (nextCode !== existing.code) {
    const codeConflict = await db.role.findUnique({
      where: { code: nextCode },
    })
    if (codeConflict) {
      throw conflict(`"${nextCode}" কোডের রোল ইতোমধ্যে বিদ্যমান।`)
    }
  }

  const updated = await db.role.update({
    where: { id },
    data: {
      name: nextName,
      code: nextCode,
      ...(description !== undefined ? { description: description.trim() || null } : {}),
      ...(isAdminAccess !== undefined && !existing.isSystem
        ? { isAdminAccess }
        : {}),
    },
  })

  await invalidateRbacCache()
  return updated
}

export async function deleteRole(db: PrismaClient, input: DeleteRoleInput) {
  const existing = await db.role.findUnique({
    where: { id: input.id },
    include: {
      _count: {
        select: { users: true },
      },
    },
  })
  if (!existing) throw notFound("Role")

  if (existing.isSystem || existing.code === "SUPER_ADMIN" || existing.code === "USER") {
    throw badRequest(`সিস্টেম রোল "${existing.name}" মুছে ফেলা যাবে না।`)
  }

  if (existing._count.users > 0) {
    throw badRequest(
      `"${existing.name}" রোলটি বর্তমানে ${existing._count.users} জন ব্যবহারকারীর সাথে যুক্ত রয়েছে।`,
    )
  }

  await db.role.delete({
    where: { id: input.id },
  })

  await invalidateRbacCache()
  return { success: true }
}

export async function getRolePermissions(db: PrismaClient, roleId: string) {
  const role = await db.role.findUnique({
    where: { id: roleId },
    select: {
      id: true,
      name: true,
      code: true,
      description: true,
      isSystem: true,
      isAdminAccess: true,
    },
  })
  if (!role) throw notFound("Role")

  const [modules, existingPermissions] = await Promise.all([
    db.module.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { group: "asc" }, { name: "asc" }],
    }),
    db.rolePermission.findMany({
      where: { roleId },
    }),
  ])

  const permByModuleId = new Map(
    existingPermissions.map((p) => [p.moduleId, p]),
  )

  const matrix = modules.map((mod) => {
    const p = permByModuleId.get(mod.id)
    return {
      moduleId: mod.id,
      moduleKey: mod.key,
      moduleName: mod.name,
      moduleNameEn: mod.nameEn,
      group: mod.group,
      description: mod.description,
      canCreate: p?.canCreate ?? false,
      canRead: p?.canRead ?? false,
      canUpdate: p?.canUpdate ?? false,
      canDelete: p?.canDelete ?? false,
      canManage: p?.canManage ?? false,
    }
  })

  return { role, matrix }
}

export async function updateRolePermissions(
  db: PrismaClient,
  input: UpdateRolePermissionsInput,
  actor: { userId: string; isSuperAdmin: boolean; actorRoleIds: string[] },
) {
  const role = await db.role.findUnique({
    where: { id: input.roleId },
  })
  if (!role) throw notFound("Role")

  if (role.code === "SUPER_ADMIN") {
    throw badRequest("SUPER_ADMIN রোল স্বয়ংক্রিয়ভাবে সকল মডিউলের পূর্ণ অনুমতি প্রাপ্ত।")
  }

  if (!actor.isSuperAdmin && actor.actorRoleIds.includes(role.id)) {
    throw forbidden("নিজের বরাদ্দকৃত রোলের পারমিশন পরিবর্তন করা অনুমোদিত নয়।")
  }

  const normalizedRows = input.permissions
    .map((p) => {
      const canManage = Boolean(p.canManage)
      const canCreate = canManage || Boolean(p.canCreate)
      const canUpdate = canManage || Boolean(p.canUpdate)
      const canDelete = canManage || Boolean(p.canDelete)
      const canRead =
        canManage || Boolean(p.canRead) || canCreate || canUpdate || canDelete

      return {
        roleId: role.id,
        moduleId: p.moduleId,
        canCreate,
        canRead,
        canUpdate,
        canDelete,
        canManage,
      }
    })
    .filter(
      (p) =>
        p.canCreate || p.canRead || p.canUpdate || p.canDelete || p.canManage,
    )

  await db.$transaction(async (tx) => {
    await tx.rolePermission.deleteMany({
      where: { roleId: role.id },
    })

    if (normalizedRows.length > 0) {
      await tx.rolePermission.createMany({
        data: normalizedRows,
        skipDuplicates: true,
      })
    }
  })

  await invalidateRbacCache()
  return { success: true, count: normalizedRows.length }
}
