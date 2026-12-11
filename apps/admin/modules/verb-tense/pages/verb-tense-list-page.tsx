import { Suspense } from "react"

import { VerbTenseListView } from "../components/verb-tense-list-view"

export function VerbTenseListPage() {
  return (
    <Suspense>
      <VerbTenseListView />
    </Suspense>
  )
}
