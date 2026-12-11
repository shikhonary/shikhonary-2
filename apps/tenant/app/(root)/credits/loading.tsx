import React from "react"
import {
  PageHeaderSkeleton,
  KpiStatsSkeleton,
  CardGridSkeleton,
} from "@/components/skeletons/benchmark-skeletons"

export default function CreditsLoading() {
  return (
    <div className="container mx-auto px-3 sm:px-6 lg:px-8 py-4 md:py-8 max-w-7xl space-y-5 md:space-y-8 w-full min-w-0 animate-pulse select-none">
      <PageHeaderSkeleton actionCount={1} hasBadge />
      <KpiStatsSkeleton count={4} />
      <CardGridSkeleton
        count={4}
        variant="plan"
        columnsClassName="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 md:gap-5"
      />
      <CardGridSkeleton
        count={4}
        variant="notification"
        columnsClassName="grid-cols-1 gap-2.5"
      />
    </div>
  )
}
