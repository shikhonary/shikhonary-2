import type { Metadata } from "next"
import { EditUnseenComprehensionPage } from "@/modules/unseen-comprehension/pages/edit-unseen-comprehension-page"

export const metadata: Metadata = {
  title: "Edit Unseen Comprehension | Admin Dashboard",
  description: "Modify an existing Unseen Passage and its sub-questions",
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function Page({ params }: PageProps) {
  return <EditUnseenComprehensionPage params={params} />
}
