"use client"

import { Suspense } from "react"

import { ThoughtExpansionListView } from "../components/thought-expansion-list-view"

export function ThoughtExpansionListPage() {
  return (
    <Suspense>
      <ThoughtExpansionListView />
    </Suspense>
  )}
