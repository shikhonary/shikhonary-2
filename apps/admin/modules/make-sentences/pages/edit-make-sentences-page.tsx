"use client"

import { Suspense } from "react"

import { EditMakeSentencesView } from "../components/edit-make-sentences-view"

interface EditMakeSentencesPageProps {
  id: string
}

export function EditMakeSentencesPage({ id }: EditMakeSentencesPageProps) {
  return (
    <Suspense>
      <EditMakeSentencesView id={id} />
    </Suspense>
  )}
