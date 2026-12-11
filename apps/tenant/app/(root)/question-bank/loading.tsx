import React from "react"
import {
  PageHeaderSkeleton,
  KpiStatsSkeleton,
  TabsStripSkeleton,
  CardGridSkeleton,
} from "@/components/skeletons/benchmark-skeletons"

export default function QuestionBankLoading() {
  return (
    <div className="container mx-auto px-3 sm:px-6 lg:px-8 py-4 md:py-8 max-w-7xl space-y-4 md:space-y-8 w-full min-w-0 animate-pulse select-none">
      {/* Header */}
      <PageHeaderSkeleton actionCount={1} hasBadge />

      {/* Mobile Search + KPI Stats */}
      <div className="md:hidden h-9.5 w-full rounded-xl bg-card border border-slate-200/80 dark:border-white/[0.06]" />
      <KpiStatsSkeleton count={4} />

      {/* Classes Filter Tabs + Grid */}
      <div className="space-y-4">
        <TabsStripSkeleton count={4} />
        <CardGridSkeleton count={6} variant="subject" />
      </div>
    </div>
  )
}
