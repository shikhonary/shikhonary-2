"use client"

import { Suspense } from "react"

import { EditWordMeaningView } from "../components/edit-word-meaning-view"

interface EditWordMeaningPageProps {
  id: string
}

export function EditWordMeaningPage({ id }: EditWordMeaningPageProps) {
  return (
    <Suspense>
      <EditWordMeaningView id={id} />
    </Suspense>
  )}
