"use client"

import { Suspense } from "react"

import { EditMakeQuestionView } from "../components/edit-make-question-view"

interface EditMakeQuestionPageProps {
  id: string
}

export function EditMakeQuestionPage({ id }: EditMakeQuestionPageProps) {
  return (
    <Suspense>
      <EditMakeQuestionView id={id} />
    </Suspense>
  )}
