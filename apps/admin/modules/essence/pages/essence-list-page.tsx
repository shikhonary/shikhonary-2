"use client"

import { Suspense } from "react"

import { EssenceListView } from "../components/essence-list-view"

export function EssenceListPage() {
  return (
    <Suspense>
      <EssenceListView />
    </Suspense>
  )}
