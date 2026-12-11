import React from "react"
import {
  PageHeaderSkeleton,
  FilterToolbarSkeleton,
  CardGridSkeleton,
} from "@/components/skeletons/benchmark-skeletons"

export default function NotificationsLoading() {
  return (
    <div className="w-full min-w-0 max-w-5xl mx-auto space-y-4 md:space-y-6">
      <PageHeaderSkeleton actionCount={1} hasBadge />
      <FilterToolbarSkeleton selectCount={2} showViewToggle={false} />
      <CardGridSkeleton
        count={6}
        variant="notification"
        columnsClassName="grid-cols-1 gap-2.5"
      />
    </div>
  )
}
