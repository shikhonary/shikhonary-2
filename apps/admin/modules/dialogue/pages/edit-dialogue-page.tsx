import { Suspense } from "react"
import { EditDialogueView } from "../components/edit-dialogue-view"

interface EditDialoguePageProps {
  params: Promise<{ id: string }>
}

export async function EditDialoguePage({ params }: EditDialoguePageProps) {
  const { id } = await params
  return (
    <Suspense>
      <EditDialogueView id={id} />
    </Suspense>
  )
}
