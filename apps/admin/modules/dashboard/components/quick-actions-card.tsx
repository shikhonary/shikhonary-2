"use client"

import Link from "next/link"
import { MODULE_KEYS } from "@workspace/utils"
import { PermissionGate } from "@/components/shared/permission-gate"
import {
  Building2,
  ClipboardList,
  Layers,
  ListChecks,
  HelpCircle,
  Headphones,
  Users,
  Shield,
  Zap,
} from "lucide-react"

const QUICK_LINKS = [
  {
    label: "প্রতিষ্ঠানসমূহ",
    href: "/tenants",
    icon: Building2,
    module: MODULE_KEYS.TENANT,
  },
  {
    label: "প্রতিষ্ঠান আবেদন",
    href: "/tenant-applications",
    icon: ClipboardList,
    module: MODULE_KEYS.TENANT_APPLICATION,
  },
  {
    label: "সাবস্ক্রিপশন প্ল্যান",
    href: "/subscription-plans",
    icon: Layers,
    module: MODULE_KEYS.SUBSCRIPTION_PLAN,
  },
  {
    label: "কনটেন্ট ট্র্যাকার",
    href: "/content-tracker",
    icon: ListChecks,
    module: MODULE_KEYS.CONTENT_TRACKER,
  },
  {
    label: "MCQ প্রশ্নব্যাংক",
    href: "/mcqs",
    icon: HelpCircle,
    module: MODULE_KEYS.QUESTION_CORE,
  },
  {
    label: "সাপোর্ট ইনবক্স",
    href: "/support",
    icon: Headphones,
    module: MODULE_KEYS.SUPPORT,
  },
  {
    label: "ব্যবহারকারী",
    href: "/users",
    icon: Users,
    module: MODULE_KEYS.USER,
  },
  {
    label: "রোল ও অনুমতি",
    href: "/roles",
    icon: Shield,
    module: MODULE_KEYS.ROLE,
  },
]

export function QuickActionsCard() {
  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-card shadow-xs p-5 space-y-4 font-solaiman">
      <div className="flex items-center gap-2.5">
        <div className="size-8 rounded-xl bg-indigo-50 dark:bg-primary/10 text-indigo-600 dark:text-primary border border-indigo-100/80 dark:border-primary/20 flex items-center justify-center shrink-0">
          <Zap className="size-4" />
        </div>
        <div>
          <h3 className="text-sm sm:text-base font-bold text-foreground">দ্রুত অ্যাক্সেস</h3>
          <p className="text-[11px] text-muted-foreground">
            প্রয়োজনীয় মডিউলে সরাসরি প্রবেশ করুন
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {QUICK_LINKS.map((item) => {
          const Icon = item.icon
          return (
            <PermissionGate key={item.href} module={item.module} action="read">
              <Link
                href={item.href}
                className="group flex items-center gap-2.5 rounded-xl border border-border/80 bg-background px-3 py-2.5 text-xs font-semibold text-foreground transition-all hover:border-indigo-300 dark:hover:border-primary/40 hover:bg-indigo-50/40 dark:hover:bg-primary/10"
              >
                <Icon className="size-4 text-indigo-600 dark:text-primary shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            </PermissionGate>
          )
        })}
      </div>
    </div>
  )
}
