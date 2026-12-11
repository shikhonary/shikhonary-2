"use client"

import { Suspense } from "react"

import { WordMeaningListView } from "../components/word-meaning-list-view"

export function WordMeaningListPage() {
  return (
    <Suspense>
      <WordMeaningListView />
    </Suspense>
  )}
