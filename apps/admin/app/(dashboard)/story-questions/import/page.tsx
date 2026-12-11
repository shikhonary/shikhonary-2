import type { Metadata } from "next"
import { ImportStoryQuestionPage } from "@/modules/story-question/pages/import-story-question-page"

export const metadata: Metadata = {
  title: "গল্পের প্রশ্ন ইমপোর্ট করুন | শিখনারী",
  description: "JSON থেকে একাধিক গল্পের প্রশ্ন ইমপোর্ট করুন।",
}

export default function Page() {
  return <ImportStoryQuestionPage />
}
