"use client"

import { Suspense } from "react"

import { EditJuktobornoView } from "../components/edit-juktoborno-view"

interface EditJuktobornoPageProps {
  id: string
}

export function EditJuktobornoPage({ id }: EditJuktobornoPageProps) {
  return (
    <Suspense>
      <EditJuktobornoView id={id} />
    </Suspense>
  )}
