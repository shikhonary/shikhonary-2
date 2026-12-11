"use client"

import { Suspense } from "react"

import { NewsReportListView } from "../components/news-report-list-view"

export function NewsReportListPage() {
  return (
    <Suspense>
      <NewsReportListView />
    </Suspense>
  )}
