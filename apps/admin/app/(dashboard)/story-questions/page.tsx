import type { Metadata } from "next"
import { StoryQuestionListPage } from "@/modules/story-question/pages/story-question-list-page"

export const metadata: Metadata = {
  title: "গল্পের প্রশ্ন (Story Question) | শিখনারী",
  description: "English 1st Paper Story ভিত্তিক প্রশ্নসমূহ পরিচালনা করুন।",
}

export default function Page() {
  return <StoryQuestionListPage />
}
