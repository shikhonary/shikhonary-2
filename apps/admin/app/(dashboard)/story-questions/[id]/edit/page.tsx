import type { Metadata } from "next"
import { EditStoryQuestionPage } from "@/modules/story-question/pages/edit-story-question-page"

export const metadata: Metadata = {
  title: "গল্পের প্রশ্ন সম্পাদনা করুন | শিখনারী",
  description: "বিদ্যমান গল্পের প্রশ্ন সম্পাদনা করুন।",
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default function Page({ params }: PageProps) {
  return <EditStoryQuestionPage params={params} />
}
