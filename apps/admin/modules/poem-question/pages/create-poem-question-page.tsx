"use client"

import { Suspense } from "react"
import { CreatePoemQuestionView } from "../components/create-poem-question-view"

export function CreatePoemQuestionPage() {
  return (
    <Suspense>
      <CreatePoemQuestionView />
    </Suspense>
  )
}
