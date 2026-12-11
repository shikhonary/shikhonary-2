"use client"

import { Suspense } from "react"
import { PoemQuestionListView } from "../components/poem-question-list-view"

export function PoemQuestionListPage() {
  return (
    <Suspense>
      <PoemQuestionListView />
    </Suspense>
  )
}
