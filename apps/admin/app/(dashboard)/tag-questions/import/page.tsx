import type { Metadata } from "next"
import { ImportTagQuestionPage } from "@/modules/tag-question/pages/import-tag-question-page"

export const metadata: Metadata = {
  title: "Import Tag Questions | Admin Dashboard",
  description: "Bulk import Tag Questions using JSON",
}

export default function Page() {
  return <ImportTagQuestionPage />
}
