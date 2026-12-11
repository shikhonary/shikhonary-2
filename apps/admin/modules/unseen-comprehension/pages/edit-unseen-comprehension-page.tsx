import { Suspense } from "react"
import { EditUnseenComprehensionView } from "../components/edit-unseen-comprehension-view"

interface EditUnseenComprehensionPageProps {
  params: Promise<{ id: string }>
}

export async function EditUnseenComprehensionPage({
  params,
}: EditUnseenComprehensionPageProps) {
  const { id } = await params
  return (
    <Suspense>
      <EditUnseenComprehensionView id={id} />
    </Suspense>
  )
}
