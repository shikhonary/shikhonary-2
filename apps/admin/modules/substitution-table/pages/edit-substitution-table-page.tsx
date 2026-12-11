import { Suspense } from "react"

import { EditSubstitutionTableView } from "../components/edit-substitution-table-view"

export function EditSubstitutionTablePage({ id }: { id: string }) {
  return (
    <Suspense>
      <EditSubstitutionTableView id={id} />
    </Suspense>
  )
}
