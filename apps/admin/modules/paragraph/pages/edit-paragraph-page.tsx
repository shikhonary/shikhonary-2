"use client"

import { Suspense } from "react"

import { EditParagraphView } from "../components/edit-paragraph-view"

interface EditParagraphPageProps {
  id: string
}

export function EditParagraphPage({ id }: EditParagraphPageProps) {
  return (
    <Suspense>
      <EditParagraphView id={id} />
    </Suspense>
  )}
