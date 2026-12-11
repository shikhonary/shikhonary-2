"use client"

import { Suspense } from "react"

import { DescriptiveQuestionListView } from "../components/descriptive-question-list-view"

export function DescriptiveQuestionListPage() {
  return (
    <Suspense>
      <DescriptiveQuestionListView />
    </Suspense>
  )}
