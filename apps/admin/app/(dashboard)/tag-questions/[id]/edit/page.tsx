import type { Metadata } from "next"
import { EditTagQuestionPage } from "@/modules/tag-question/pages/edit-tag-question-page"

export const metadata: Metadata = {
  title: "Edit Tag Question | Admin Dashboard",
  description: "Modify an existing Tag Question",
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function Page({ params }: PageProps) {
  return <EditTagQuestionPage params={params} />
}
