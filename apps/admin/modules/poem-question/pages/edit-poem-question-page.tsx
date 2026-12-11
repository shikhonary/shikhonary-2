import { Suspense } from "react"
import { EditPoemQuestionView } from "../components/edit-poem-question-view"

interface EditPoemQuestionPageProps {
  params: Promise<{ id: string }>
}

export async function EditPoemQuestionPage({
  params,
}: EditPoemQuestionPageProps) {
  const { id } = await params
  return (
    <Suspense>
      <EditPoemQuestionView id={id} />
    </Suspense>
  )
}
