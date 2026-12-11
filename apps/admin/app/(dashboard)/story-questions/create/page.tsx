import type { Metadata } from "next"
import { CreateStoryQuestionPage } from "@/modules/story-question/pages/create-story-question-page"

export const metadata: Metadata = {
  title: "নতুন গল্পের প্রশ্ন তৈরি করুন | শিখনারী",
  description: "নতুন Story ভিত্তিক প্রশ্ন যুক্ত করুন।",
}

export default function Page() {
  return <CreateStoryQuestionPage />
}
