"use client"

import { Suspense } from "react"
import { DialogueListView } from "../components/dialogue-list-view"

export function DialogueListPage() {
  return (
    <Suspense>
      <DialogueListView />
    </Suspense>
  )
}
