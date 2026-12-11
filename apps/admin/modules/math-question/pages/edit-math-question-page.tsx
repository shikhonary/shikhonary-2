"use client"

import { Suspense } from "react"

import { EditMathQuestionView } from "../components/edit-math-question-view"

interface EditMathQuestionPageProps {
  mathQuestionId: string
}

export function EditMathQuestionPage({ mathQuestionId }: EditMathQuestionPageProps) {
  return (
    <Suspense>
      <EditMathQuestionView mathQuestionId={mathQuestionId} />
    </Suspense>
  )}
