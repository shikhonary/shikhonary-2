import type { Metadata } from "next"
import { EmailListPage } from "@/modules/email/pages/email-list-page"

export const metadata: Metadata = {
  title: "Emails | Admin Dashboard",
  description: "Manage Email Writing questions and references",
}

export default function Page() {
  return <EmailListPage />
}
