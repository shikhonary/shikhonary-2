"use client"

import { Suspense } from "react"
import { StoryQuestionListView } from "../components/story-question-list-view"

export function StoryQuestionListPage() {
  return (
    <Suspense>
      <StoryQuestionListView />
    </Suspense>
  )
}
