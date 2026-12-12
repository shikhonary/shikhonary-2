"use client"

import { Suspense } from "react"
import { StoryListView } from "../components/story-list-view"

export function StoryListPage() {
  return (
    <Suspense>
      <StoryListView />
    </Suspense>
  )
}
