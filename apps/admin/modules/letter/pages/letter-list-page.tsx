"use client"

import { Suspense } from "react"

import { LetterListView } from "../components/letter-list-view"

export function LetterListPage() {
  return (
    <Suspense>
      <LetterListView />
    </Suspense>
  )}
