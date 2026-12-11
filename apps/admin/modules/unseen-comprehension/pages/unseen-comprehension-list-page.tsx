"use client"

import { Suspense } from "react"
import { UnseenComprehensionListView } from "../components/unseen-comprehension-list-view"

export function UnseenComprehensionListPage() {
  return (
    <Suspense>
      <UnseenComprehensionListView />
    </Suspense>
  )
}
