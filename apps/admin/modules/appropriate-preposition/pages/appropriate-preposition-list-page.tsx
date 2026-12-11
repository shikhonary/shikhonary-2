"use client"

import { Suspense } from "react"
import { AppropriatePrepositionListView } from "../components/appropriate-preposition-list-view"

export function AppropriatePrepositionListPage() {
  return (
    <Suspense>
      <AppropriatePrepositionListView />
    </Suspense>
  )
}
