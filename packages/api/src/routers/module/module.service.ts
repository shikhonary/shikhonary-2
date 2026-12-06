import type { PrismaClient } from "@workspace/db/main"
import {
  SYSTEM_MODULE_CATALOG,
  normalizeRoleCode,
} from "@workspace/utils"
import { badRequest, conflict, notFound } from "../../utils/errors"
import { invalidateRbacCache } from "../../utils/rbac"
import type {
  CreateModuleInput,
  DeleteModuleInput,
  GetModuleInput,
  ListModulesInput,
  ToggleModuleActiveInput,
  UpdateModuleInput,
} from "./module.schema"

const SYSTEM_MODULE_KEYS = new Set<string>(SYSTEM_MODULE_CATALOG.map((m) => m.key))

export async function listModules(db: PrismaClient, input: ListModulesInput) {
  const where = {
    ...(input.group ? { group: input.group } : {}),
    ...(typeof input.isActive === "boolean" ? { isActive: input.isActive } : {}),
    ...(input.query
      ? {
          OR: [
            { key: { contains: input.query, mode: "insensitive" as const } },
            { name: { contains: input.query, mode: "insensitive" as const } },
            { nameEn: { contains: input.query, mode: "insensitive" as const } },
            { group: { contains: input.query, mode: "insensitive" as const } },
          ],
        }
      : {}),
  }

  const modules = await db.module.findMany({
    take: input.limit,
    skip: input.cursor ? 1 : 0,
    cursor: input.cursor ? { id: input.cursor } : undefined,
    where,
    include: {
      _count: {
        select: { permissions: true },
      },
    },
    orderBy: [{ sortOrder: "asc" }, { group: "asc" }, { name: "asc" }],
  })

  const nextCursor =
    modules.length === input.limit ? modules[modules.length - 1]?.id : undefined

  return { modules, nextCursor }
}

export async function getModuleStats(db: PrismaClient) {
  const [total, active, groups] = await Promise.all([
    db.module.count(),
    db.module.count({ where: { isActive: true } }),
    db.module.groupBy({
      by: ["group"],
      _count: { _all: true },
    }),
  ])

  return {
    total,
    active,
    inactive: total - active,
    groupCount: groups.length,
  }
}

export async function getModuleById(db: PrismaClient, input: GetModuleInput) {
  const mod = await db.module.findUnique({
    where: { id: input.id },
    include: {
      _count: {
        select: { permissions: true },
      },
    },
  })
  if (!mod) throw notFound("Module")
  return mod
}

export async function createModule(db: PrismaClient, input: CreateModuleInput) {
  const normalizedKey = normalizeRoleCode(input.key)
  if (!normalizedKey) {
    throw badRequest("সঠিক মডিউল Key প্রদান করুন।")
  }

  const existing = await db.module.findUnique({
    where: { key: normalizedKey },
  })
  if (existing) {
    throw conflict(`"${normalizedKey}" কী-যুক্ত মডিউল ইতোমধ্যে বিদ্যমান।`)
  }

  const created = await db.module.create({
    data: {
      key: normalizedKey,
      name: input.name.trim(),
      nameEn: input.nameEn?.trim() || null,
      description: input.description?.trim() || null,
      group: input.group.trim(),
      sortOrder: input.sortOrder,
      isActive: input.isActive,
    },
  })

  await invalidateRbacCache()
  return created
}

export async function updateModule(db: PrismaClient, input: UpdateModuleInput) {
  const existing = await db.module.findUnique({
    where: { id: input.id },
  })
  if (!existing) throw notFound("Module")

  let nextKey = existing.key
  if (input.key !== undefined) {
    const normalized = normalizeRoleCode(input.key)
    if (!normalized) {
      throw badRequest("সঠিক মডিউল Key প্রদান করুন।")
    }
    if (SYSTEM_MODULE_KEYS.has(existing.key) && normalized !== existing.key) {
      throw badRequest("সিস্টেম মডিউলের Key পরিবর্তন করা যাবে না।")
    }
    if (normalized !== existing.key) {
      const taken = await db.module.findUnique({ where: { key: normalized } })
      if (taken) {
        throw conflict(`"${normalized}" কী-যুক্ত মডিউল ইতোমধ্যে বিদ্যমান।`)
      }
      nextKey = normalized
    }
  }

  const updated = await db.module.update({
    where: { id: input.id },
    data: {
      key: nextKey,
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.nameEn !== undefined ? { nameEn: input.nameEn?.trim() || null } : {}),
      ...(input.description !== undefined
        ? { description: input.description?.trim() || null }
        : {}),
      ...(input.group !== undefined ? { group: input.group.trim() } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
  })

  await invalidateRbacCache()
  return updated
}

export async function toggleModuleActive(
  db: PrismaClient,
  input: ToggleModuleActiveInput,
) {
  const existing = await db.module.findUnique({
    where: { id: input.id },
  })
  if (!existing) throw notFound("Module")

  const updated = await db.module.update({
    where: { id: input.id },
    data: {
      isActive:
        typeof input.isActive === "boolean" ? input.isActive : !existing.isActive,
    },
  })

  await invalidateRbacCache()
  return updated
}

export async function deleteModule(db: PrismaClient, input: DeleteModuleInput) {
  const existing = await db.module.findUnique({
    where: { id: input.id },
    include: {
      _count: { select: { permissions: true } },
    },
  })
  if (!existing) throw notFound("Module")

  if (SYSTEM_MODULE_KEYS.has(existing.key)) {
    throw badRequest(`সিস্টেম মডিউল "${existing.key}" মুছে ফেলা যাবে না।`)
  }

  if (existing._count.permissions > 0) {
    throw badRequest(
      `মডিউল "${existing.name}" এর সাথে ${existing._count.permissions}টি রোল পারমিশন যুক্ত রয়েছে।`,
    )
  }

  await db.module.delete({ where: { id: input.id } })
  await invalidateRbacCache()
  return { success: true }
}

export async function syncSystemModuleCatalog(db: PrismaClient) {
  let created = 0
  let updated = 0

  for (const mod of SYSTEM_MODULE_CATALOG) {
    const existing = await db.module.findUnique({
      where: { key: mod.key },
      select: { id: true },
    })

    if (existing) {
      await db.module.update({
        where: { id: existing.id },
        data: {
          name: mod.name,
          nameEn: mod.nameEn,
          description: mod.description,
          group: mod.group,
          sortOrder: mod.sortOrder,
        },
      })
      updated += 1
    } else {
      await db.module.create({
        data: {
          key: mod.key,
          name: mod.name,
          nameEn: mod.nameEn,
          description: mod.description,
          group: mod.group,
          sortOrder: mod.sortOrder,
          isActive: true,
        },
      })
      created += 1
    }
  }

  await invalidateRbacCache()
  return { total: SYSTEM_MODULE_CATALOG.length, created, updated }
}
