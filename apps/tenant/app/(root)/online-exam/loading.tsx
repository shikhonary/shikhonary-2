import React from "react"
import {
  PageHeaderSkeleton,
  KpiStatsSkeleton,
  TabsStripSkeleton,
  FilterToolbarSkeleton,
  DataTableSkeleton,
} from "@/components/skeletons/benchmark-skeletons"

export default function OnlineExamLoading() {
  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto space-y-3.5 md:space-y-8">
      <PageHeaderSkeleton actionCount={1} hasBadge />
      <KpiStatsSkeleton count={4} />
      <TabsStripSkeleton count={3} />
      <FilterToolbarSkeleton selectCount={2} showViewToggle />
      <DataTableSkeleton rows={6} mobileVariant="paper" />
    </div>
  )
}
