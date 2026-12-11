import type { Metadata } from "next"
import { CreateTagQuestionPage } from "@/modules/tag-question/pages/create-tag-question-page"

export const metadata: Metadata = {
  title: "Create Tag Question | Admin Dashboard",
  description: "Add a new Tag Question",
}

export default function Page() {
  return <CreateTagQuestionPage />
}
