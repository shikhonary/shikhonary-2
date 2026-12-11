"use client"

import { Suspense } from "react"

import { GrammarQuestionListView } from "../components/grammar-question-list-view"

export function GrammarQuestionListPage() {
  return (
    <Suspense>
      <GrammarQuestionListView />
    </Suspense>
  )}
