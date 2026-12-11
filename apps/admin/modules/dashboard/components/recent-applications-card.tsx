"use client"

import Link from "next/link"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { ArrowRight, ClipboardList } from "lucide-react"

interface ApplicationItem {
  id: string
  name: string
  phone: string
  status: string
  createdAt: string | Date
  applicantName: string
}

interface RecentApplicationsCardProps {
  items?: ApplicationItem[]
  isLoading?: boolean
}

const APP_STATUS: Record<string, { label: string; className: string }> = {
  PENDING: {
    label: "অপেক্ষমাণ",
    className:
      "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/40",
  },
  APPROVED: {
    label: "অনুমোদিত",
    className:
      "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40",
  },
  REJECTED: {
    label: "বাতিল",
    className:
      "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-rose-200/60 dark:border-rose-800/40",
  },
}

export function RecentApplicationsCard({
  items = [],
  isLoading = false,
}: RecentApplicationsCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-card shadow-xs overflow-hidden font-solaiman">
      <div className="px-5 py-4 border-b border-border/70 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="size-8 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/40 flex items-center justify-center shrink-0">
            <ClipboardList className="size-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-foreground truncate">
              সাম্প্রতিক প্রতিষ্ঠান আবেদন
            </h3>
            <p className="text-[11px] text-muted-foreground truncate">
              সর্বশেষ অনবোর্ডিং অনুরোধসমূহ
            </p>
          </div>
        </div>

        <Button asChild variant="ghost" size="sm" className="h-8 text-xs font-semibold gap-1 shrink-0">
          <Link href="/tenant-applications">
            <span>সব দেখুন</span>
            <ArrowRight className="size-3.5" />
          </Link>
        </Button>
      </div>

      <div className="divide-y divide-border/60">
        {isLoading ? (
          <div className="p-5 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center justify-between gap-3">
                <div className="space-y-1.5 flex-1">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-3 w-24" />
                </div>
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="py-8 px-5 text-center text-xs text-muted-foreground">
            সাম্প্রতিক কোনো প্রতিষ্ঠান আবেদন নেই।
          </div>
        ) : (
          items.map((app) => {
            const st = APP_STATUS[app.status] ?? {
              label: app.status,
              className: "bg-muted text-muted-foreground border border-border/60",
            }
            return (
              <div
                key={app.id}
                className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-muted/30 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-bold text-foreground truncate">
                    {app.name}
                  </p>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {app.applicantName} • {app.phone}
                  </p>
                </div>
                <Badge className={`shadow-none text-[10px] font-bold rounded-full px-2 py-0.5 shrink-0 ${st.className}`}>
                  {st.label}
                </Badge>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
