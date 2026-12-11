"use client"

import { Suspense } from "react"

import { EditEssenceView } from "../components/edit-essence-view"

export function EditEssencePage() {
  return (
    <Suspense>
      <EditEssenceView />
    </Suspense>
  )}
