"use client"

import { Suspense } from "react"

import { CsListView } from "../components/cs-list-view"

export function CsListPage() {
  return (
    <Suspense>
      <CsListView />
    </Suspense>
  )}
