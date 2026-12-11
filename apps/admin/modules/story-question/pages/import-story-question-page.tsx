"use client"

import { Suspense } from "react"
import { ImportStoryQuestionView } from "../components/import-story-question-view"

export function ImportStoryQuestionPage() {
  return (
    <Suspense>
      <ImportStoryQuestionView />
    </Suspense>
  )
}
