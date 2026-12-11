import { Suspense } from "react"
import { EditShortCompositionView } from "../components/edit-short-composition-view"

export function EditShortCompositionPage({ id }: { id?: string } = {}) {
  return (
    <Suspense fallback={<div className="p-8 text-center text-muted-foreground">লোড হচ্ছে...</div>}>
      <EditShortCompositionView id={id} />
    </Suspense>
  )
}
