import React from "react"
import {
  PageHeaderSkeleton,
  TabsStripSkeleton,
  KpiStatsSkeleton,
} from "@/components/skeletons/benchmark-skeletons"

export default function OmrVerifierLoading() {
  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto space-y-4 md:space-y-8 animate-pulse select-none">
      <PageHeaderSkeleton actionCount={2} hasBadge />
      <TabsStripSkeleton count={2} />
      <KpiStatsSkeleton count={4} />
      <div className="rounded-xl md:rounded-2xl bg-card border border-slate-200/80 dark:border-white/[0.06] p-5 md:p-8 shadow-xs space-y-4">
        <div className="h-5 w-48 bg-slate-200/80 dark:bg-white/10 rounded" />
        <div className="h-44 md:h-56 w-full rounded-2xl border-2 border-dashed border-slate-200 dark:border-white/[0.08] bg-slate-50/60 dark:bg-white/[0.02]" />
      </div>
    </div>
  )
}
