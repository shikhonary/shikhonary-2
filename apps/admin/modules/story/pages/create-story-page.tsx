"use client"

import { Suspense } from "react"
import { CreateStoryView } from "../components/create-story-view"

export function CreateStoryPage() {
  return (
    <Suspense>
      <CreateStoryView />
    </Suspense>
  )
}
