"use client"

import { Suspense } from "react"

import { SummaryListView } from "../components/summary-list-view"

export function SummaryListPage() {
  return (
    <Suspense>
      <SummaryListView />
    </Suspense>
  )}
