import { Suspense } from "react"
import { EditSeenComprehensionView } from "../components/edit-seen-comprehension-view"

export function EditSeenComprehensionPage({ id }: { id?: string } = {}) {
  return (
    <Suspense fallback={<div className="p-8 text-center text-muted-foreground">লোড হচ্ছে...</div>}>
      <EditSeenComprehensionView id={id} />
    </Suspense>
  )
}
