import React from "react"
import {
  PageHeaderSkeleton,
  TabsStripSkeleton,
  FilterToolbarSkeleton,
  CardGridSkeleton,
} from "@/components/skeletons/benchmark-skeletons"

export default function SubjectResourceExplorerLoading() {
  return (
    <div className="container mx-auto px-3 sm:px-6 lg:px-8 py-3.5 md:py-6 max-w-7xl space-y-3.5 md:space-y-6 w-full min-w-0 animate-pulse select-none">
      <PageHeaderSkeleton hasBackButton actionCount={1} hasBadge />

      {/* Mobile Type Selector */}
      <div className="md:hidden flex items-center gap-2">
        <div className="h-10 flex-1 rounded-xl bg-card border border-slate-200/80 dark:border-white/[0.06]" />
        <div className="h-10 w-24 rounded-xl bg-card border border-slate-200/80 dark:border-white/[0.06]" />
      </div>

      {/* Desktop Question Type Tabs */}
      <div className="hidden md:block">
        <TabsStripSkeleton count={6} />
      </div>

      <FilterToolbarSkeleton selectCount={4} showViewToggle={false} />
      <CardGridSkeleton count={6} variant="question" />
    </div>
  )
}
