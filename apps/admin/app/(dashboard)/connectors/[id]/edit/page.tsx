import type { Metadata } from "next"
import { EditConnectorPage } from "@/modules/connector/pages/edit-connector-page"

export const metadata: Metadata = {
  title: "Edit Connector | Admin Dashboard",
  description: "Modify an existing Sentence Connector question",
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function Page({ params }: PageProps) {
  return <EditConnectorPage params={params} />
}
