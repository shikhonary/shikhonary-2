/**
 * RBAC Action Keys, System Module Catalog & Shared Permission Evaluator.
 * Single source of truth used by `@workspace/db` seeds, `@workspace/api` middleware,
 * and `apps/admin` React hooks/components.
 */

export const ACTIONS = {
  CREATE: "create",
  READ: "read",
  UPDATE: "update",
  DELETE: "delete",
  MANAGE: "manage",
} as const

export type ActionKey = (typeof ACTIONS)[keyof typeof ACTIONS]

export const MODULE_KEYS = {
  // Core & Pipeline
  DASHBOARD: "DASHBOARD",
  CONTENT_TRACKER: "CONTENT_TRACKER",
  QUESTION_REPORT: "QUESTION_REPORT",

  // Institutions & Support
  TENANT: "TENANT",
  TENANT_APPLICATION: "TENANT_APPLICATION",
  SUPPORT: "SUPPORT",
  REFERRAL: "REFERRAL",

  // Academic Setup
  ACADEMIC_YEAR: "ACADEMIC_YEAR",
  ACADEMIC_CLASS: "ACADEMIC_CLASS",
  ACADEMIC_SUBJECT: "ACADEMIC_SUBJECT",
  ACADEMIC_CHAPTER: "ACADEMIC_CHAPTER",
  QUESTION_TYPE: "QUESTION_TYPE",

  // Question Bank (grouped cleanly across 40+ question types)
  QUESTION_CORE: "QUESTION_CORE",
  QUESTION_LANGUAGE: "QUESTION_LANGUAGE",
  QUESTION_MATH: "QUESTION_MATH",

  // SaaS & Finance
  FISCAL_YEAR: "FISCAL_YEAR",
  SUBSCRIPTION: "SUBSCRIPTION",
  SUBSCRIPTION_PLAN: "SUBSCRIPTION_PLAN",

  // Administration
  USER: "USER",
  ROLE: "ROLE",
  MODULE: "MODULE",
  NOTIFICATION: "NOTIFICATION",
  SETTINGS: "SETTINGS",
} as const

export type ModuleKey = (typeof MODULE_KEYS)[keyof typeof MODULE_KEYS]

export interface SystemModuleDefinition {
  key: ModuleKey
  name: string
  nameEn: string
  description: string
  group: string
  sortOrder: number
}

export const SYSTEM_MODULE_CATALOG: SystemModuleDefinition[] = [
  // Core & Pipeline
  {
    key: MODULE_KEYS.DASHBOARD,
    name: "ড্যাশবোর্ড",
    nameEn: "Dashboard",
    description: "অ্যাডমিন ওভারভিউ ও সামগ্রিক পরিসংখ্যান",
    group: "Core & Pipeline",
    sortOrder: 1,
  },
  {
    key: MODULE_KEYS.CONTENT_TRACKER,
    name: "কনটেন্ট পাইপলাইন",
    nameEn: "Content Pipeline",
    description: "প্রশ্ন ও অধ্যায়ভিত্তিক কনটেন্ট অগ্রগতি ট্র্যাকার",
    group: "Core & Pipeline",
    sortOrder: 2,
  },
  {
    key: MODULE_KEYS.QUESTION_REPORT,
    name: "প্রশ্ন রিপোর্ট ও সংশোধন",
    nameEn: "Question Reports",
    description: "প্রশ্ন ভুল বা বানান সংক্রান্ত রিপোর্ট পর্যালোচনা ও সমাধান",
    group: "Core & Pipeline",
    sortOrder: 3,
  },

  // Institutions & Support
  {
    key: MODULE_KEYS.TENANT,
    name: "শিক্ষাপ্রতিষ্ঠান (টেন্যান্ট)",
    nameEn: "Tenants",
    description: "স্কুল, কলেজ ও মাদ্রাসা অ্যাকাউন্ট পরিচালনা",
    group: "Institutions",
    sortOrder: 10,
  },
  {
    key: MODULE_KEYS.TENANT_APPLICATION,
    name: "অনবোর্ডিং আবেদন",
    nameEn: "Onboarding Requests",
    description: "নতুন প্রতিষ্ঠানের আবেদন যাচাই ও অনুমোদন",
    group: "Institutions",
    sortOrder: 11,
  },
  {
    key: MODULE_KEYS.SUPPORT,
    name: "সাপোর্ট ডেস্ক",
    nameEn: "Support Desk",
    description: "প্রতিষ্ঠান ও ব্যবহারকারীর সাপোর্ট কনভার্সেশন পরিচালনা",
    group: "Institutions",
    sortOrder: 12,
  },
  {
    key: MODULE_KEYS.REFERRAL,
    name: "রেফারেল প্রোগ্রাম",
    nameEn: "Referral Program",
    description: "রেফারেল কোড ও পুরস্কার পরিচালনা",
    group: "Institutions",
    sortOrder: 13,
  },

  // Academic Setup
  {
    key: MODULE_KEYS.ACADEMIC_YEAR,
    name: "শিক্ষাবর্ষ",
    nameEn: "Academic Years",
    description: "একাডেমিক সেশন ও শিক্ষাবর্ষ কনফিগারেশন",
    group: "Academic Setup",
    sortOrder: 20,
  },
  {
    key: MODULE_KEYS.ACADEMIC_CLASS,
    name: "শ্রেণি",
    nameEn: "Academic Classes",
    description: "শ্রেণি তৈরি ও হালনাগাদ",
    group: "Academic Setup",
    sortOrder: 21,
  },
  {
    key: MODULE_KEYS.ACADEMIC_SUBJECT,
    name: "বিষয়",
    nameEn: "Subjects",
    description: "বিষয় ও বিষয়-ভিত্তিক প্রশ্নের ধরন কাঠামো",
    group: "Academic Setup",
    sortOrder: 22,
  },
  {
    key: MODULE_KEYS.ACADEMIC_CHAPTER,
    name: "অধ্যায়",
    nameEn: "Chapters",
    description: "অধ্যায় তালিকা ও প্রশ্নের বিন্যাস",
    group: "Academic Setup",
    sortOrder: 23,
  },
  {
    key: MODULE_KEYS.QUESTION_TYPE,
    name: "প্রশ্নের ধরন",
    nameEn: "Question Types",
    description: "গ্লোবাল প্রশ্নের ধরন রেজিস্ট্রি",
    group: "Academic Setup",
    sortOrder: 24,
  },

  // Question Bank
  {
    key: MODULE_KEYS.QUESTION_CORE,
    name: "মূল প্রশ্নব্যাংক",
    nameEn: "Core Questions",
    description: "MCQ, CQ, CS, PBQ, Short Answer, Descriptive, Short Question, Seen Comprehension",
    group: "Question Bank",
    sortOrder: 30,
  },
  {
    key: MODULE_KEYS.QUESTION_LANGUAGE,
    name: "ভাষা ও রচনা প্রশ্ন",
    nameEn: "Language & Composition",
    description: "বাংলা ও ইংরেজি ব্যাকরণ, অনুচ্ছেদ, রচনা, চিঠি, সারাংশ, শূন্যস্থান, কবিতা ও অন্যান্য",
    group: "Question Bank",
    sortOrder: 31,
  },
  {
    key: MODULE_KEYS.QUESTION_MATH,
    name: "গণিত প্রশ্ন",
    nameEn: "Math Questions",
    description: "গাণিতিক প্রশ্ন ও কথায় লেখা সংখ্যা",
    group: "Question Bank",
    sortOrder: 32,
  },

  // SaaS & Finance
  {
    key: MODULE_KEYS.FISCAL_YEAR,
    name: "অর্থবছর",
    nameEn: "Fiscal Years",
    description: "বিলিং ও ফিসকাল ইয়ার পরিচালনা",
    group: "SaaS & Finance",
    sortOrder: 40,
  },
  {
    key: MODULE_KEYS.SUBSCRIPTION,
    name: "সাবস্ক্রিপশন ও ক্রেডিট",
    nameEn: "Subscriptions & Credits",
    description: "সাবস্ক্রিপশন বরাদ্দ, বাতিল ও ক্রেডিট প্যাক পরিচালনা",
    group: "SaaS & Finance",
    sortOrder: 41,
  },
  {
    key: MODULE_KEYS.SUBSCRIPTION_PLAN,
    name: "সাবস্ক্রিপশন প্ল্যান",
    nameEn: "Subscription Plans",
    description: "মূল্য নির্ধারণ ও ফিচার প্ল্যান কনফিগারেশন",
    group: "SaaS & Finance",
    sortOrder: 42,
  },

  // Administration
  {
    key: MODULE_KEYS.USER,
    name: "ব্যবহারকারী",
    nameEn: "Users",
    description: "ব্যবহারকারী অ্যাকাউন্ট ও রোল অ্যাসাইনমেন্ট",
    group: "Administration",
    sortOrder: 50,
  },
  {
    key: MODULE_KEYS.ROLE,
    name: "রোল ও অনুমতি",
    nameEn: "Roles & Permissions",
    description: "কাস্টম রোল তৈরি ও মডিউলভিত্তিক পারমিশন ম্যাট্রিক্স",
    group: "Administration",
    sortOrder: 51,
  },
  {
    key: MODULE_KEYS.MODULE,
    name: "সিস্টেম মডিউল",
    nameEn: "System Modules",
    description: "অ্যাডমিন প্যানেলের মডিউল রেজিস্ট্রি ও ক্যাটালগ সিঙ্ক",
    group: "Administration",
    sortOrder: 52,
  },
  {
    key: MODULE_KEYS.NOTIFICATION,
    name: "নোটিফিকেশন",
    nameEn: "Notifications",
    description: "সিস্টেম বিজ্ঞপ্তি ও ব্রডকাস্ট পরিচালনা",
    group: "Administration",
    sortOrder: 53,
  },
  {
    key: MODULE_KEYS.SETTINGS,
    name: "সেটিংস",
    nameEn: "Settings",
    description: "প্ল্যাটফর্মের সাধারণ ও নিরাপত্তা সেটিংস",
    group: "Administration",
    sortOrder: 54,
  },
]

export interface UserPermissionSummary {
  moduleKey: string
  canCreate: boolean
  canRead: boolean
  canUpdate: boolean
  canDelete: boolean
  canManage: boolean
}

const ACTION_FIELD_MAP: Record<ActionKey, keyof Omit<UserPermissionSummary, "moduleKey">> = {
  create: "canCreate",
  read: "canRead",
  update: "canUpdate",
  delete: "canDelete",
  manage: "canManage",
}

/**
 * Shared RBAC permission evaluator used identically on both backend tRPC middleware
 * and frontend React hooks / `<PermissionGate>`.
 */
export function hasModulePermission(
  permissions: readonly UserPermissionSummary[] | null | undefined,
  isSuperAdmin: boolean,
  moduleKey: ModuleKey | string | undefined,
  action: ActionKey = ACTIONS.READ
): boolean {
  if (isSuperAdmin) return true
  if (!moduleKey) return false
  if (!permissions || permissions.length === 0) return false

  const perm = permissions.find((p) => p.moduleKey === moduleKey)
  if (!perm) return false
  if (perm.canManage) return true

  const field = ACTION_FIELD_MAP[action]
  return Boolean(perm[field])
}

/**
 * Normalizes a human-readable role name or raw code into a canonical UPPER_SNAKE_CASE code.
 */
export function normalizeRoleCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
}
