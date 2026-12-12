"use client"

import { Suspense } from "react"
import { ImportDialogueView } from "../components/import-dialogue-view"

export function ImportDialoguePage() {
  return (
    <Suspense>
      <ImportDialogueView />
    </Suspense>
  )
}
