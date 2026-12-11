import { Suspense } from "react"
import { EditAppropriatePrepositionView } from "../components/edit-appropriate-preposition-view"

interface EditAppropriatePrepositionPageProps {
  params: Promise<{ id: string }>
}

export async function EditAppropriatePrepositionPage({
  params,
}: EditAppropriatePrepositionPageProps) {
  const { id } = await params
  return (
    <Suspense>
      <EditAppropriatePrepositionView id={id} />
    </Suspense>
  )
}
