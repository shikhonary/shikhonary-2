import { config } from "dotenv"
import { resolve } from "node:path"
import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "../../generated/main/client.js"
import {
  SYSTEM_MODULE_CATALOG,
  MODULE_KEYS,
  type ModuleKey,
} from "../../../utils/src/constants/rbac.js"

config({ path: resolve(import.meta.dirname, "../../.env") })

const connectionString = process.env.MAIN_DATABASE_URL || process.env.DATABASE_URL
if (!connectionString) {
  console.error("ERROR: MAIN_DATABASE_URL is not set in environment variables.")
  process.exit(1)
}

const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

type PermFlags = {
  canCreate?: boolean
  canRead?: boolean
  canUpdate?: boolean
  canDelete?: boolean
  canManage?: boolean
}

type StarterRoleSpec = {
  name: string
  code: string
  description: string
  isSystem: boolean
  isAdminAccess: boolean
  defaultPermissions: Partial<Record<ModuleKey, PermFlags>>
}

const STARTER_ROLES: StarterRoleSpec[] = [
  {
    name: "SUPER_ADMIN",
    code: "SUPER_ADMIN",
    description: "Super administrator role with unrestricted access to all modules",
    isSystem: true,
    isAdminAccess: true,
    defaultPermissions: {},
  },
  {
    name: "USER",
    code: "USER",
    description: "Default standard user role",
    isSystem: true,
    isAdminAccess: false,
    defaultPermissions: {},
  },
  {
    name: "ADMIN",
    code: "ADMIN",
    description: "Platform administrator role",
    isSystem: false,
    isAdminAccess: true,
    defaultPermissions: {
      [MODULE_KEYS.DASHBOARD]: { canRead: true },
      [MODULE_KEYS.CONTENT_TRACKER]: { canRead: true, canUpdate: true },
      [MODULE_KEYS.QUESTION_REPORT]: { canRead: true, canUpdate: true, canManage: true },
      [MODULE_KEYS.TENANT]: { canCreate: true, canRead: true, canUpdate: true, canManage: true },
      [MODULE_KEYS.TENANT_APPLICATION]: { canRead: true, canUpdate: true, canManage: true },
      [MODULE_KEYS.SUPPORT]: { canCreate: true, canRead: true, canUpdate: true, canManage: true },
      [MODULE_KEYS.REFERRAL]: { canCreate: true, canRead: true, canUpdate: true },
      [MODULE_KEYS.ACADEMIC_YEAR]: { canCreate: true, canRead: true, canUpdate: true },
      [MODULE_KEYS.ACADEMIC_CLASS]: { canCreate: true, canRead: true, canUpdate: true },
      [MODULE_KEYS.ACADEMIC_SUBJECT]: { canCreate: true, canRead: true, canUpdate: true },
      [MODULE_KEYS.ACADEMIC_CHAPTER]: { canCreate: true, canRead: true, canUpdate: true },
      [MODULE_KEYS.QUESTION_TYPE]: { canCreate: true, canRead: true, canUpdate: true },
      [MODULE_KEYS.QUESTION_CORE]: { canCreate: true, canRead: true, canUpdate: true, canDelete: true },
      [MODULE_KEYS.QUESTION_LANGUAGE]: { canCreate: true, canRead: true, canUpdate: true, canDelete: true },
      [MODULE_KEYS.QUESTION_MATH]: { canCreate: true, canRead: true, canUpdate: true, canDelete: true },
      [MODULE_KEYS.FISCAL_YEAR]: { canCreate: true, canRead: true, canUpdate: true },
      [MODULE_KEYS.SUBSCRIPTION]: { canCreate: true, canRead: true, canUpdate: true },
      [MODULE_KEYS.SUBSCRIPTION_PLAN]: { canCreate: true, canRead: true, canUpdate: true },
      [MODULE_KEYS.USER]: { canRead: true, canUpdate: true },
      [MODULE_KEYS.NOTIFICATION]: { canRead: true, canUpdate: true },
    },
  },
  {
    name: "CONTENT_WRITER",
    code: "CONTENT_WRITER",
    description: "Authors and edits question bank entries across subjects",
    isSystem: false,
    isAdminAccess: true,
    defaultPermissions: {
      [MODULE_KEYS.DASHBOARD]: { canRead: true },
      [MODULE_KEYS.CONTENT_TRACKER]: { canRead: true },
      [MODULE_KEYS.QUESTION_REPORT]: { canRead: true, canUpdate: true },
      [MODULE_KEYS.ACADEMIC_YEAR]: { canRead: true },
      [MODULE_KEYS.ACADEMIC_CLASS]: { canRead: true },
      [MODULE_KEYS.ACADEMIC_SUBJECT]: { canRead: true },
      [MODULE_KEYS.ACADEMIC_CHAPTER]: { canRead: true },
      [MODULE_KEYS.QUESTION_TYPE]: { canRead: true },
      [MODULE_KEYS.QUESTION_CORE]: { canCreate: true, canRead: true, canUpdate: true },
      [MODULE_KEYS.QUESTION_LANGUAGE]: { canCreate: true, canRead: true, canUpdate: true },
      [MODULE_KEYS.QUESTION_MATH]: { canCreate: true, canRead: true, canUpdate: true },
    },
  },
  {
    name: "CONTENT_REVIEWER",
    code: "CONTENT_REVIEWER",
    description: "Reviews question reports, fixes typos, and moderates question quality",
    isSystem: false,
    isAdminAccess: true,
    defaultPermissions: {
      [MODULE_KEYS.DASHBOARD]: { canRead: true },
      [MODULE_KEYS.CONTENT_TRACKER]: { canRead: true, canUpdate: true },
      [MODULE_KEYS.QUESTION_REPORT]: { canRead: true, canUpdate: true, canManage: true },
      [MODULE_KEYS.ACADEMIC_YEAR]: { canRead: true },
      [MODULE_KEYS.ACADEMIC_CLASS]: { canRead: true },
      [MODULE_KEYS.ACADEMIC_SUBJECT]: { canRead: true },
      [MODULE_KEYS.ACADEMIC_CHAPTER]: { canRead: true },
      [MODULE_KEYS.QUESTION_TYPE]: { canRead: true },
      [MODULE_KEYS.QUESTION_CORE]: { canRead: true, canUpdate: true },
      [MODULE_KEYS.QUESTION_LANGUAGE]: { canRead: true, canUpdate: true },
      [MODULE_KEYS.QUESTION_MATH]: { canRead: true, canUpdate: true },
    },
  },
  {
    name: "ACADEMIC_MANAGER",
    code: "ACADEMIC_MANAGER",
    description: "Manages classes, subjects, chapters, and academic structure",
    isSystem: false,
    isAdminAccess: true,
    defaultPermissions: {
      [MODULE_KEYS.DASHBOARD]: { canRead: true },
      [MODULE_KEYS.CONTENT_TRACKER]: { canRead: true, canManage: true },
      [MODULE_KEYS.ACADEMIC_YEAR]: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, canManage: true },
      [MODULE_KEYS.ACADEMIC_CLASS]: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, canManage: true },
      [MODULE_KEYS.ACADEMIC_SUBJECT]: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, canManage: true },
      [MODULE_KEYS.ACADEMIC_CHAPTER]: { canCreate: true, canRead: true, canUpdate: true, canDelete: true, canManage: true },
      [MODULE_KEYS.QUESTION_TYPE]: { canCreate: true, canRead: true, canUpdate: true, canManage: true },
      [MODULE_KEYS.QUESTION_CORE]: { canRead: true },
      [MODULE_KEYS.QUESTION_LANGUAGE]: { canRead: true },
      [MODULE_KEYS.QUESTION_MATH]: { canRead: true },
    },
  },
  {
    name: "SUPPORT_AGENT",
    code: "SUPPORT_AGENT",
    description: "Handles tenant onboarding requests, support desk tickets, and billing inquiries",
    isSystem: false,
    isAdminAccess: true,
    defaultPermissions: {
      [MODULE_KEYS.DASHBOARD]: { canRead: true },
      [MODULE_KEYS.TENANT]: { canRead: true, canUpdate: true },
      [MODULE_KEYS.TENANT_APPLICATION]: { canRead: true, canUpdate: true, canManage: true },
      [MODULE_KEYS.SUPPORT]: { canCreate: true, canRead: true, canUpdate: true, canManage: true },
      [MODULE_KEYS.QUESTION_REPORT]: { canRead: true, canUpdate: true },
      [MODULE_KEYS.SUBSCRIPTION]: { canRead: true },
      [MODULE_KEYS.NOTIFICATION]: { canRead: true },
    },
  },
]

async function main() {
  console.log("━━━ Seeding RBAC Modules & Starter Roles ━━━")

  // 1. Upsert all system modules from SYSTEM_MODULE_CATALOG
  const moduleIdByKey = new Map<string, string>()

  for (const mod of SYSTEM_MODULE_CATALOG) {
    const upserted = await prisma.module.upsert({
      where: { key: mod.key },
      update: {
        name: mod.name,
        nameEn: mod.nameEn,
        description: mod.description,
        group: mod.group,
        sortOrder: mod.sortOrder,
      },
      create: {
        key: mod.key,
        name: mod.name,
        nameEn: mod.nameEn,
        description: mod.description,
        group: mod.group,
        sortOrder: mod.sortOrder,
        isActive: true,
      },
    })
    moduleIdByKey.set(mod.key, upserted.id)
  }
  console.log(`✔ Synced ${SYSTEM_MODULE_CATALOG.length} RBAC modules.`)

  // 2. Upsert starter roles without overwriting existing names or manual permissions
  for (const roleSpec of STARTER_ROLES) {
    const existingByCode = await prisma.role.findUnique({
      where: { code: roleSpec.code },
      include: { _count: { select: { permissions: true } } },
    })

    let roleId: string
    let existingPermCount = 0

    if (existingByCode) {
      const updated = await prisma.role.update({
        where: { id: existingByCode.id },
        data: {
          isSystem: roleSpec.isSystem || existingByCode.isSystem,
          isAdminAccess: roleSpec.isAdminAccess || existingByCode.isAdminAccess,
          description: existingByCode.description || roleSpec.description,
        },
      })
      roleId = updated.id
      existingPermCount = existingByCode._count.permissions
    } else {
      const created = await prisma.role.create({
        data: {
          name: roleSpec.name,
          code: roleSpec.code,
          description: roleSpec.description,
          isSystem: roleSpec.isSystem,
          isAdminAccess: roleSpec.isAdminAccess,
        },
      })
      roleId = created.id
    }

    // Seed default permissions only when the role has zero permission rows yet
    const permEntries = Object.entries(roleSpec.defaultPermissions) as [ModuleKey, PermFlags][]
    if (existingPermCount === 0 && permEntries.length > 0) {
      const rows = permEntries
        .map(([moduleKey, flags]) => {
          const moduleId = moduleIdByKey.get(moduleKey)
          if (!moduleId) return null
          const canManage = Boolean(flags.canManage)
          return {
            roleId,
            moduleId,
            canCreate: canManage || Boolean(flags.canCreate),
            canRead:
              canManage ||
              Boolean(flags.canRead) ||
              Boolean(flags.canCreate) ||
              Boolean(flags.canUpdate) ||
              Boolean(flags.canDelete),
            canUpdate: canManage || Boolean(flags.canUpdate),
            canDelete: canManage || Boolean(flags.canDelete),
            canManage,
          }
        })
        .filter((row): row is NonNullable<typeof row> => row !== null)

      if (rows.length > 0) {
        await prisma.rolePermission.createMany({
          data: rows,
          skipDuplicates: true,
        })
      }
      console.log(`✔ Seeded ${rows.length} default permissions for role ${roleSpec.code}.`)
    } else {
      console.log(`• Role ${roleSpec.code} ready (existing permissions: ${existingPermCount}).`)
    }
  }

  console.log("━━━ RBAC Seed Complete ━━━")
}

main()
  .catch((e) => {
    console.error("✖ RBAC seed failed:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
