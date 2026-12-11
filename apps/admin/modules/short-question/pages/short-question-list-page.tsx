"use client"

import { Suspense } from "react"

import { ShortQuestionListView } from "../components/short-question-list-view"

export function ShortQuestionListPage() {
  return (
    <Suspense>
      <ShortQuestionListView />
    </Suspense>
  )}
