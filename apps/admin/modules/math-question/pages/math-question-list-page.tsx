"use client"

import { Suspense } from "react"

import { MathQuestionListView } from "../components/math-question-list-view"

export function MathQuestionListPage() {
  return (
    <Suspense>
      <MathQuestionListView />
    </Suspense>
  )}
