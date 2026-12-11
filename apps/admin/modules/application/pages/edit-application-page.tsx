"use client"

import { Suspense } from "react"

import { EditApplicationView } from "../components/edit-application-view"

export function EditApplicationPage() {
  return (
    <Suspense>
      <EditApplicationView />
    </Suspense>
  )}
