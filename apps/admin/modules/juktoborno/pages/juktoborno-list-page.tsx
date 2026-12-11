"use client"

import { Suspense } from "react"

import { JuktobornoListView } from "../components/juktoborno-list-view"

export function JuktobornoListPage() {
  return (
    <Suspense>
      <JuktobornoListView />
    </Suspense>
  )}
