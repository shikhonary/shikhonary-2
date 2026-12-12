import { Suspense } from "react"
import { EditStoryView } from "../components/edit-story-view"

interface EditStoryPageProps {
  params: Promise<{ id: string }>
}

export async function EditStoryPage({ params }: EditStoryPageProps) {
  const { id } = await params
  return (
    <Suspense>
      <EditStoryView id={id} />
    </Suspense>
  )
}
