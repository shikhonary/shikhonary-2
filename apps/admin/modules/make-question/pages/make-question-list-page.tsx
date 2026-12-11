"use client"

import { Suspense } from "react"

import { MakeQuestionListView } from "../components/make-question-list-view"

export function MakeQuestionListPage() {
  return (
    <Suspense>
      <MakeQuestionListView />
    </Suspense>
  )}
