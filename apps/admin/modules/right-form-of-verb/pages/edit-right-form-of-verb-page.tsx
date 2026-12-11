import { Suspense } from "react"
import { EditRightFormOfVerbView } from "../components/edit-right-form-of-verb-view"

interface EditRightFormOfVerbPageProps {
  id: string
}

export function EditRightFormOfVerbPage({ id }: EditRightFormOfVerbPageProps) {
  return (
    <Suspense fallback={<div className="p-8 text-center text-muted-foreground">লোড হচ্ছে...</div>}>
      <EditRightFormOfVerbView id={id} />
    </Suspense>
  )
}
