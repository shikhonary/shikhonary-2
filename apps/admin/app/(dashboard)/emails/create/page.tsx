import type { Metadata } from "next"
import { CreateEmailPage } from "@/modules/email/pages/create-email-page"

export const metadata: Metadata = {
  title: "Create Email | Admin Dashboard",
  description: "Create a new Email Writing question",
}

export default function Page() {
  return <CreateEmailPage />
}
