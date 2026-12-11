import type { Metadata } from "next"
import { ImportEmailPage } from "@/modules/email/pages/import-email-page"

export const metadata: Metadata = {
  title: "Import Emails | Admin Dashboard",
  description: "Bulk import Email Writing questions from JSON",
}

export default function Page() {
  return <ImportEmailPage />
}
