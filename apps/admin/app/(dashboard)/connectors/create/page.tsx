import type { Metadata } from "next"
import { CreateConnectorPage } from "@/modules/connector/pages/create-connector-page"

export const metadata: Metadata = {
  title: "Create Connector | Admin Dashboard",
  description: "Create a new Sentence Connector question",
}

export default function Page() {
  return <CreateConnectorPage />
}
