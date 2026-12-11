import React from "react"
import {
  PageHeaderSkeleton,
  KpiStatsSkeleton,
  TabsStripSkeleton,
  CardGridSkeleton,
} from "@/components/skeletons/benchmark-skeletons"

export default function OnlineExamDetailsLoading() {
  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 md:py-8 space-y-4 md:space-y-6">
      <PageHeaderSkeleton hasBackButton actionCount={2} hasBadge />
      <KpiStatsSkeleton count={4} />
      <TabsStripSkeleton count={3} />
      <CardGridSkeleton count={6} variant="question" />
    </div>
  )
}
