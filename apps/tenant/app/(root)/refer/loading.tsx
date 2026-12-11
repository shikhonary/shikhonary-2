import React from "react"
import {
  PageHeaderSkeleton,
  KpiStatsSkeleton,
  TabsStripSkeleton,
  DataTableSkeleton,
} from "@/components/skeletons/benchmark-skeletons"

export default function ReferLoading() {
  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto space-y-4 md:space-y-8 animate-pulse select-none">
      <PageHeaderSkeleton actionCount={1} hasBadge />
      <KpiStatsSkeleton count={4} />

      {/* Share Code Hero Card Skeleton */}
      <div className="rounded-xl md:rounded-2xl bg-card border border-slate-200/80 dark:border-white/[0.06] p-4 md:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2 flex-1">
          <div className="h-5 w-44 bg-slate-200/80 dark:bg-white/10 rounded" />
          <div className="h-3.5 w-72 max-w-full bg-slate-100 dark:bg-white/[0.06] rounded" />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="h-10 w-44 rounded-xl bg-slate-100 dark:bg-white/[0.06]" />
          <div className="h-10 w-28 rounded-xl bg-indigo-200/60 dark:bg-primary/20" />
        </div>
      </div>

      <TabsStripSkeleton count={3} />
      <DataTableSkeleton rows={5} mobileVariant="notification" />
    </div>
  )
}
