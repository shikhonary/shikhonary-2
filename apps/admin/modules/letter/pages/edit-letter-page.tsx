"use client"

import { Suspense } from "react"

import { EditLetterView } from "../components/edit-letter-view"

export function EditLetterPage() {
  return (
    <Suspense>
      <EditLetterView />
    </Suspense>
  )}
