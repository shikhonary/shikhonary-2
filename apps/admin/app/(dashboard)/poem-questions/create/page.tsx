import type { Metadata } from "next"
import { CreatePoemQuestionPage } from "@/modules/poem-question/pages/create-poem-question-page"

export const metadata: Metadata = {
  title: "নতুন কবিতার প্রশ্ন তৈরি করুন | শিখনারী",
  description: "নতুন Poem ভিত্তিক প্রশ্ন যুক্ত করুন।",
}

export default function Page() {
  return <CreatePoemQuestionPage />
}
