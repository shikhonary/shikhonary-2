import React from "react"
import {
  PageHeaderSkeleton,
  TabsStripSkeleton,
  FormCardSkeleton,
} from "@/components/skeletons/benchmark-skeletons"

export default function ProfileLoading() {
  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 md:py-8 space-y-4 md:space-y-8">
      <PageHeaderSkeleton actionCount={1} hasBadge />
      <TabsStripSkeleton count={4} />
      <FormCardSkeleton fields={6} />
    </div>
  )
}
