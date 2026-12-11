"use client"

import { Suspense } from "react"

import { EditDescriptiveQuestionView } from "../components/edit-descriptive-question-view"

export function EditDescriptiveQuestionPage({ descriptiveQuestionId }: { descriptiveQuestionId: string }) {
  return (
    <Suspense>
      <EditDescriptiveQuestionView descriptiveQuestionId={descriptiveQuestionId} />
    </Suspense>
  )}
