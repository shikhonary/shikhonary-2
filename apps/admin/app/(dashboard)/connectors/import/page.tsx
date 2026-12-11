import type { Metadata } from "next"
import { ImportConnectorPage } from "@/modules/connector/pages/import-connector-page"

export const metadata: Metadata = {
  title: "Import Connectors | Admin Dashboard",
  description: "Bulk import Sentence Connector questions from JSON",
}

export default function Page() {
  return <ImportConnectorPage />
}
