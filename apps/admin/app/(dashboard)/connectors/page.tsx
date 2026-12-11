import type { Metadata } from "next"
import { ConnectorListPage } from "@/modules/connector/pages/connector-list-page"

export const metadata: Metadata = {
  title: "Connectors | Admin Dashboard",
  description: "Manage Sentence Connector questions, options, and answers",
}

export default function Page() {
  return <ConnectorListPage />
}
