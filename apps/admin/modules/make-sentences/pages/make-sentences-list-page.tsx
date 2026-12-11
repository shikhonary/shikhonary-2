"use client"

import { Suspense } from "react"

import { MakeSentencesListView } from "../components/make-sentences-list-view"

export function MakeSentencesListPage() {
  return (
    <Suspense>
      <MakeSentencesListView />
    </Suspense>
  )}
