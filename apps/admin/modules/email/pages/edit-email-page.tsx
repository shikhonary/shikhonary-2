import { Suspense } from "react"
import { EditEmailView } from "../components/edit-email-view"

interface EditEmailPageProps {
  params: Promise<{ id: string }>
}

export async function EditEmailPage({ params }: EditEmailPageProps) {
  const { id } = await params
  return (
    <Suspense>
      <EditEmailView id={id} />
    </Suspense>
  )
}
