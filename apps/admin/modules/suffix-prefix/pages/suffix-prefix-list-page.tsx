"use client"

import { Suspense } from "react"
import { SuffixPrefixListView } from "../components/suffix-prefix-list-view"

export function SuffixPrefixListPage() {
  return (
    <Suspense>
      <SuffixPrefixListView />
    </Suspense>
  )
}
