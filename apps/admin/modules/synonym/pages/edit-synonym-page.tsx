import { Suspense } from "react"

import { EditSynonymView } from "../components/edit-synonym-view"

interface EditSynonymPageProps {
  id: string
}

export function EditSynonymPage({ id }: EditSynonymPageProps) {
  return (
    <Suspense>
      <EditSynonymView id={id} />
    </Suspense>
  )
}
