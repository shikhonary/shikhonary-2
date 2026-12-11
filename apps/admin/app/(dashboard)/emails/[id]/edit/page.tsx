import type { Metadata } from "next"
import { EditEmailPage } from "@/modules/email/pages/edit-email-page"

export const metadata: Metadata = {
  title: "Edit Email | Admin Dashboard",
  description: "Modify an existing Email Writing question",
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function Page({ params }: PageProps) {
  return <EditEmailPage params={params} />
}
