import { Suspense } from "react"

import { EditVerbTenseView } from "../components/edit-verb-tense-view"

interface EditVerbTensePageProps {
  id: string
}

export function EditVerbTensePage({ id }: EditVerbTensePageProps) {
  return (
    <Suspense>
      <EditVerbTenseView id={id} />
    </Suspense>
  )
}
