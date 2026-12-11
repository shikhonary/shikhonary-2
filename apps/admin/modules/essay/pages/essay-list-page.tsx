"use client"

import { Suspense } from "react"

import { EssayListView } from "../components/essay-list-view"

export function EssayListPage() {
  return (
    <Suspense>
      <EssayListView />
    </Suspense>
  )}
