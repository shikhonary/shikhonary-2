import type { Metadata } from "next"
import { PoemQuestionListPage } from "@/modules/poem-question/pages/poem-question-list-page"

export const metadata: Metadata = {
  title: "কবিতার প্রশ্ন (Poem Question) | শিখনারী",
  description: "English 1st Paper Poem ভিত্তিক প্রশ্নসমূহ পরিচালনা করুন।",
}

export default function Page() {
  return <PoemQuestionListPage />
}
