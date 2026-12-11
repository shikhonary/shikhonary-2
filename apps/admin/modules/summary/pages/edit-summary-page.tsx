"use client"

import { Suspense } from "react"

import { EditSummaryView } from "../components/edit-summary-view"

export function EditSummaryPage() {
  return (
    <Suspense>
      <EditSummaryView />
    </Suspense>
  )}
