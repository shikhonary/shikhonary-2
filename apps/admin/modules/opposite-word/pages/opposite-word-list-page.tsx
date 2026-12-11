"use client"

import { Suspense } from "react"

import { OppositeWordListView } from "../components/opposite-word-list-view"

export function OppositeWordListPage() {
  return (
    <Suspense>
      <OppositeWordListView />
    </Suspense>
  )}
