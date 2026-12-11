import { Suspense } from "react"
import { EditSuffixPrefixView } from "../components/edit-suffix-prefix-view"

interface EditSuffixPrefixPageProps {
  params: Promise<{ id: string }>
}

export async function EditSuffixPrefixPage({ params }: EditSuffixPrefixPageProps) {
  const { id } = await params
  return (
    <Suspense>
      <EditSuffixPrefixView id={id} />
    </Suspense>
  )
}
