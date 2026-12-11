"use client"

import { Suspense } from "react"

import { PbqListView } from "../components/pbq-list-view"

export function PbqListPage() {
  return (
    <Suspense>
      <PbqListView />
    </Suspense>
  )}
