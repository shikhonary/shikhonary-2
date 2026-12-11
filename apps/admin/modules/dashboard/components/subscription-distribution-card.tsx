"use client"

import { useQuery } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { PieChart } from "lucide-react"
import { toBengaliDigits } from "@workspace/utils"

const STATUS_META: Record<string, { label: string; barClass: string }> = {
  ACTIVE: { label: "সক্রিয়", barClass: "bg-emerald-500" },
  TRIALING: { label: "ট্রায়াল", barClass: "bg-blue-500" },
  PAST_DUE: { label: "বকেয়া", barClass: "bg-amber-500" },
  CANCELED: { label: "বাতিল", barClass: "bg-slate-400" },
  EXPIRED: { label: "মেয়াদোত্তীর্ণ", barClass: "bg-rose-500" },
}

export function SubscriptionDistributionCard() {
  const { data: items = [], isLoading } = useQuery(
    trpc.dashboard.getSubscriptionStatusDistribution.queryOptions(),
  )

  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-card shadow-xs p-5 space-y-4 font-solaiman">
      <div className="flex items-center gap-2.5">
        <div className="size-8 rounded-xl bg-indigo-50 dark:bg-primary/10 text-indigo-600 dark:text-primary border border-indigo-100/80 dark:border-primary/20 flex items-center justify-center shrink-0">
          <PieChart className="size-4" />
        </div>
        <div>
          <h3 className="text-sm sm:text-base font-bold text-foreground">
            সাবস্ক্রিপশন স্ট্যাটাস বিশ্লেষণ
          </h3>
          <p className="text-[11px] text-muted-foreground">
            অবস্থানুযায়ী সাবস্ক্রিপশনের অনুপাত
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="space-y-1.5">
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-2.5 w-full rounded-full" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="py-6 text-center text-xs text-muted-foreground">
          বিশ্লেষণের জন্য এখনো কোনো সাবস্ক্রিপশন ডেটা নেই।
        </div>
      ) : (
        <div className="space-y-3.5">
          {items.map((item) => {
            const meta = STATUS_META[item.name] ?? {
              label: item.name,
              barClass: "bg-indigo-500",
            }
            return (
              <div key={item.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-foreground">{meta.label}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {toBengaliDigits(String(item.count))}টি ({toBengaliDigits(String(item.value))}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${meta.barClass}`}
                    style={{ width: `${Math.max(4, item.value)}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
