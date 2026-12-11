import React from "react"
import {
  PageHeaderSkeleton,
  FormCardSkeleton,
} from "@/components/skeletons/benchmark-skeletons"

export default function TeamInviteLoading() {
  return (
    <div className="w-full min-w-0 max-w-4xl mx-auto px-3 sm:px-6 lg:px-8 py-4 md:py-8 space-y-4 md:space-y-8">
      <PageHeaderSkeleton hasBackButton actionCount={1} hasBadge={false} />
      <FormCardSkeleton fields={4} />
    </div>
  )
}
