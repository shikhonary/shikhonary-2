"use client"

import { Suspense } from "react"

import { EditEssayView } from "../components/edit-essay-view"

export function EditEssayPage() {
  return (
    <Suspense>
      <EditEssayView />
    </Suspense>
  )}
