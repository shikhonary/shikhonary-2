import { Suspense } from "react"

import { SubstitutionTablesListView } from "../components/substitution-tables-list-view"

export function SubstitutionTablesListPage() {
  return (
    <Suspense>
      <SubstitutionTablesListView />
    </Suspense>
  )
}
