import type { Metadata } from "next"
import { TagQuestionListPage } from "@/modules/tag-question/pages/tag-question-list-page"

export const metadata: Metadata = {
  title: "Tag Questions | Admin Dashboard",
  description: "Manage Tag Questions statements and answers",
}

export default function Page() {
  return <TagQuestionListPage />
}
