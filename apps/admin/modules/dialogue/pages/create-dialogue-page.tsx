"use client"

import { Suspense } from "react"
import { CreateDialogueView } from "../components/create-dialogue-view"

export function CreateDialoguePage() {
  return (
    <Suspense>
      <CreateDialogueView />
    </Suspense>
  )
}
