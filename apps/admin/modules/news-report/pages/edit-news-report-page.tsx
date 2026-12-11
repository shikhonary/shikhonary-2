"use client"

import { Suspense } from "react"

import { EditNewsReportView } from "../components/edit-news-report-view"

export function EditNewsReportPage() {
  return (
    <Suspense>
      <EditNewsReportView />
    </Suspense>
  )}
