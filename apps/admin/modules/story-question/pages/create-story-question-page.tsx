"use client"

import { Suspense } from "react"
import { CreateStoryQuestionView } from "../components/create-story-question-view"

export function CreateStoryQuestionPage() {
  return (
    <Suspense>
      <CreateStoryQuestionView />
    </Suspense>
  )
}
