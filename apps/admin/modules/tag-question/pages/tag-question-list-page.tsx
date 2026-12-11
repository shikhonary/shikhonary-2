"use client"

import { Suspense } from "react"
import { TagQuestionListView } from "../components/tag-question-list-view"

export function TagQuestionListPage() {
  return (
    <Suspense>
      <TagQuestionListView />
    </Suspense>
  )
}
