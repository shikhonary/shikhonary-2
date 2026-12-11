import React from "react"
import {
  KpiStatsSkeleton,
  DataTableSkeleton,
} from "@/components/skeletons/benchmark-skeletons"

/**
 * Root layout loading skeleton — benchmark fallback for root routes.
 * Renders responsive mobile & desktop KPI + paper table/card skeletons without sidebar/header duplication.
 */
export default function Loading() {
  return (
    <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-4 md:space-y-8 animate-pulse min-w-0 select-none">
      {/* Hero Banner Skeleton */}
      <div className="rounded-xl md:rounded-3xl bg-card border border-slate-200/80 dark:border-white/[0.06] p-4 sm:p-6 md:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="space-y-2.5 flex-1">
          <div className="h-5 w-28 rounded-full bg-indigo-50 dark:bg-primary/10 border border-indigo-100 dark:border-primary/20" />
          <div className="h-6 md:h-8 w-52 md:w-72 rounded-lg bg-slate-200/80 dark:bg-white/10" />
          <div className="h-3.5 w-64 md:w-96 max-w-full rounded bg-slate-100 dark:bg-white/[0.06]" />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="h-9 md:h-11 w-28 md:w-36 rounded-xl md:rounded-2xl bg-slate-100 dark:bg-white/[0.06]" />
          <div className="h-9 md:h-11 w-32 md:w-44 rounded-xl md:rounded-2xl bg-indigo-200/60 dark:bg-primary/20" />
        </div>
      </div>

      {/* Benchmark KPI Stats Cards (Mobile 2x2 + Desktop 4-col) */}
      <KpiStatsSkeleton count={4} />

      {/* Main Content Grid Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        <div className="lg:col-span-2 space-y-4 md:space-y-6">
          <DataTableSkeleton rows={4} />
        </div>
        <div className="space-y-4 md:space-y-6">
          <div className="rounded-xl md:rounded-2xl bg-card border border-slate-200/80 dark:border-white/[0.06] p-4 md:p-6 space-y-3 shadow-xs">
            <div className="h-5 w-36 bg-slate-200/80 dark:bg-white/10 rounded" />
            <div className="h-36 rounded-xl bg-slate-100/80 dark:bg-white/[0.04]" />
          </div>
          <div className="rounded-xl md:rounded-2xl bg-card border border-slate-200/80 dark:border-white/[0.06] p-4 md:p-6 space-y-3 shadow-xs">
            <div className="h-5 w-32 bg-slate-200/80 dark:bg-white/10 rounded" />
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 rounded-xl bg-slate-100/80 dark:bg-white/[0.04]" />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
