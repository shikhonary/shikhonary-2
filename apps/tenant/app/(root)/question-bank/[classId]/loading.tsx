import React from "react"
import {
  PageHeaderSkeleton,
  KpiStatsSkeleton,
  TabsStripSkeleton,
  CardGridSkeleton,
} from "@/components/skeletons/benchmark-skeletons"

export default function ClassDetailLoading() {
  return (
    <div className="container mx-auto px-3 sm:px-6 lg:px-8 py-4 md:py-8 max-w-7xl space-y-4 md:space-y-8 w-full min-w-0 animate-pulse select-none">
      <PageHeaderSkeleton hasBackButton actionCount={1} hasBadge />
      <KpiStatsSkeleton count={4} />
      <div className="space-y-4">
        <TabsStripSkeleton count={3} />
        <CardGridSkeleton count={6} variant="subject" />
      </div>
    </div>
  )
}
