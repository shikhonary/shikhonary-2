import { Suspense } from "react"

import { SynonymListView } from "../components/synonym-list-view"

export function SynonymListPage() {
  return (
    <Suspense>
      <SynonymListView />
    </Suspense>
  )
}
