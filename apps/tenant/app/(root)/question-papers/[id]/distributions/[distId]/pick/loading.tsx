import React from "react"
import {
  PageHeaderSkeleton,
  FilterToolbarSkeleton,
  CardGridSkeleton,
} from "@/components/skeletons/benchmark-skeletons"

export default function DistributionPickerLoading() {
  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto p-3 sm:p-6 space-y-4 sm:space-y-6">
      <PageHeaderSkeleton hasBackButton actionCount={2} />
      <FilterToolbarSkeleton selectCount={4} showViewToggle={false} />
      <CardGridSkeleton count={6} variant="question" />
    </div>
  )
}
