"use client"

import { Suspense } from "react"

import { EditCsView } from "../components/edit-cs-view"

interface EditCsPageProps {
  id: string
}

export function EditCsPage({ id }: EditCsPageProps) {
  return (
    <Suspense>
      <EditCsView id={id} />
    </Suspense>
  )}
