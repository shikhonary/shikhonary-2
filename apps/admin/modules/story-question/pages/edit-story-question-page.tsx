import { Suspense } from "react"
import { EditStoryQuestionView } from "../components/edit-story-question-view"

interface EditStoryQuestionPageProps {
  params: Promise<{ id: string }>
}

export async function EditStoryQuestionPage({
  params,
}: EditStoryQuestionPageProps) {
  const { id } = await params
  return (
    <Suspense>
      <EditStoryQuestionView id={id} />
    </Suspense>
  )
}
