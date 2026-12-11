import { Suspense } from "react"
import { EditSadhuToCholitoView } from "../components/edit-sadhu-to-cholito-view"

interface EditSadhuToCholitoPageProps {
  id: string
}

export function EditSadhuToCholitoPage({ id }: EditSadhuToCholitoPageProps) {
  return (
    <Suspense fallback={<div className="p-8 text-center text-muted-foreground">লোড হচ্ছে...</div>}>
      <EditSadhuToCholitoView id={id} />
    </Suspense>
  )
}
