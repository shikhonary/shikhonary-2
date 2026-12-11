"use client"

import { Suspense } from "react"

import { EditOppositeWordView } from "../components/edit-opposite-word-view"

interface EditOppositeWordPageProps {
  id: string
}

export function EditOppositeWordPage({ id }: EditOppositeWordPageProps) {
  return (
    <Suspense>
      <EditOppositeWordView id={id} />
    </Suspense>
  )}
