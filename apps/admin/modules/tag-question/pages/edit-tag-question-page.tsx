import { Suspense } from "react"
import { EditTagQuestionView } from "../components/edit-tag-question-view"

interface EditTagQuestionPageProps {
  params: Promise<{ id: string }>
}

export async function EditTagQuestionPage({ params }: EditTagQuestionPageProps) {
  const { id } = await params
  return (
    <Suspense>
      <EditTagQuestionView id={id} />
    </Suspense>
  )
}
