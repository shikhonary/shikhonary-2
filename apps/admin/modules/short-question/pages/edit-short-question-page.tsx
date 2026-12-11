"use client"

import { Suspense } from "react"

import { EditShortQuestionView } from "../components/edit-short-question-view"

export function EditShortQuestionPage({ shortQuestionId }: { shortQuestionId: string }) {
  return (
    <Suspense>
      <EditShortQuestionView shortQuestionId={shortQuestionId} />
    </Suspense>
  )}
