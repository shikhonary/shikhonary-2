import { Suspense } from "react"
import { EditConnectorView } from "../components/edit-connector-view"

interface EditConnectorPageProps {
  params: Promise<{ id: string }>
}

export async function EditConnectorPage({ params }: EditConnectorPageProps) {
  const { id } = await params
  return (
    <Suspense>
      <EditConnectorView id={id} />
    </Suspense>
  )
}
