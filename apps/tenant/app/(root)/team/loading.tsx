import React from "react"
import {
  PageHeaderSkeleton,
  KpiStatsSkeleton,
  TabsStripSkeleton,
  FilterToolbarSkeleton,
  DataTableSkeleton,
} from "@/components/skeletons/benchmark-skeletons"

export default function TeamLoading() {
  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto space-y-4 md:space-y-8">
      <PageHeaderSkeleton actionCount={1} hasBadge />
      <KpiStatsSkeleton count={4} />
      <TabsStripSkeleton count={2} />
      <FilterToolbarSkeleton selectCount={1} showViewToggle={false} />
      <DataTableSkeleton rows={5} mobileVariant="notification" />
    </div>
  )
}
