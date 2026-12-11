"use client"

import { Suspense } from "react"

import { ParagraphListView } from "../components/paragraph-list-view"

export function ParagraphListPage() {
  return (
    <Suspense>
      <ParagraphListView />
    </Suspense>
  )}
