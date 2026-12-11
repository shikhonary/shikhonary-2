"use client"

import { Suspense } from "react"
import { ImportPoemQuestionView } from "../components/import-poem-question-view"

export function ImportPoemQuestionPage() {
  return (
    <Suspense>
      <ImportPoemQuestionView />
    </Suspense>
  )
}
