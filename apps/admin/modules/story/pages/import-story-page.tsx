"use client"

import { Suspense } from "react"
import { ImportStoryView } from "../components/import-story-view"

export function ImportStoryPage() {
  return (
    <Suspense>
      <ImportStoryView />
    </Suspense>
  )
}
