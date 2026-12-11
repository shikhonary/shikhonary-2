import type { Metadata } from "next"
import { EditPoemQuestionPage } from "@/modules/poem-question/pages/edit-poem-question-page"

export const metadata: Metadata = {
  title: "কবিতার প্রশ্ন সম্পাদনা করুন | শিখনারী",
  description: "বিদ্যমান কবিতার প্রশ্ন সম্পাদনা করুন।",
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default function Page({ params }: PageProps) {
  return <EditPoemQuestionPage params={params} />
}
