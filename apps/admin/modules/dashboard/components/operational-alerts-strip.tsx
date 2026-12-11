"use client"

import Link from "next/link"
import { ArrowRight, ClipboardList, AlertTriangle, Headphones, Clock } from "lucide-react"
import { toBengaliDigits } from "@workspace/utils"
import { Skeleton } from "@workspace/ui/components/skeleton"

interface OperationalAlertsStripProps {
  operational?: {
    pendingApplications: number
    pendingReports: number
    openSupportCount: number
    pastDueOrExpiringCount: number
  }
  isLoading?: boolean
}

export function OperationalAlertsStrip({
  operational,
  isLoading = false,
}: OperationalAlertsStripProps) {
  const items = [
    {
      label: "অপেক্ষমাণ প্রতিষ্ঠান আবেদন",
      count: operational?.pendingApplications ?? 0,
      href: "/tenant-applications",
      icon: ClipboardList,
      tone:
        (operational?.pendingApplications ?? 0) > 0
          ? "border-amber-200/80 dark:border-amber-800/40 bg-amber-50/50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400"
          : "border-slate-200/80 dark:border-white/[0.08] bg-card text-muted-foreground",
      iconBg: "bg-amber-100/80 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400",
    },
    {
      label: "অমীমাংসিত প্রশ্ন রিপোর্ট",
      count: operational?.pendingReports ?? 0,
      href: "/content-tracker",
      icon: AlertTriangle,
      tone:
        (operational?.pendingReports ?? 0) > 0
          ? "border-rose-200/80 dark:border-rose-800/40 bg-rose-50/50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-400"
          : "border-slate-200/80 dark:border-white/[0.08] bg-card text-muted-foreground",
      iconBg: "bg-rose-100/80 dark:bg-rose-950/50 text-rose-700 dark:text-rose-400",
    },
    {
      label: "খোলা সাপোর্ট টিকিট",
      count: operational?.openSupportCount ?? 0,
      href: "/support",
      icon: Headphones,
      tone:
        (operational?.openSupportCount ?? 0) > 0
          ? "border-indigo-200/80 dark:border-primary/30 bg-indigo-50/50 dark:bg-primary/10 text-indigo-700 dark:text-primary"
          : "border-slate-200/80 dark:border-white/[0.08] bg-card text-muted-foreground",
      iconBg: "bg-indigo-100/80 dark:bg-primary/20 text-indigo-700 dark:text-primary",
    },
    {
      label: "বকেয়া / মেয়াদোত্তীর্ণ প্ল্যান",
      count: operational?.pastDueOrExpiringCount ?? 0,
      href: "/subscriptions",
      icon: Clock,
      tone:
        (operational?.pastDueOrExpiringCount ?? 0) > 0
          ? "border-orange-200/80 dark:border-orange-800/40 bg-orange-50/50 dark:bg-orange-950/20 text-orange-700 dark:text-orange-400"
          : "border-slate-200/80 dark:border-white/[0.08] bg-card text-muted-foreground",
      iconBg: "bg-orange-100/80 dark:bg-orange-950/50 text-orange-700 dark:text-orange-400",
    },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4 font-solaiman">
      {items.map((item) => {
        const Icon = item.icon
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`group rounded-2xl border p-4 transition-all duration-150 hover:shadow-xs flex items-center justify-between gap-3 ${item.tone}`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className={`size-9 rounded-xl flex items-center justify-center shrink-0 ${item.iconBg}`}>
                <Icon className="size-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">{item.label}</p>
                {isLoading ? (
                  <Skeleton className="h-5 w-12 mt-1" />
                ) : (
                  <p className="text-lg font-extrabold text-foreground leading-tight mt-0.5 tabular-nums">
                    {toBengaliDigits(String(item.count))}টি
                  </p>
                )}
              </div>
            </div>
            <ArrowRight className="size-4 shrink-0 opacity-60 group-hover:translate-x-0.5 group-hover:opacity-100 transition-all" />
          </Link>
        )
      })}
    </div>
  )
}
