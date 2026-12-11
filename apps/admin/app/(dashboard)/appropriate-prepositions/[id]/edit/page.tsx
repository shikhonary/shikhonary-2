import type { Metadata } from "next"
import { EditAppropriatePrepositionPage } from "@/modules/appropriate-preposition/pages/edit-appropriate-preposition-page"

export const metadata: Metadata = {
  title: "Edit Appropriate Preposition | Admin Dashboard",
  description: "Modify an existing Appropriate Preposition question",
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function Page({ params }: PageProps) {
  return <EditAppropriatePrepositionPage params={params} />
}
