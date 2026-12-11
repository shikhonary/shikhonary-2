import type { Metadata } from "next"
import { ImportPoemQuestionPage } from "@/modules/poem-question/pages/import-poem-question-page"

export const metadata: Metadata = {
  title: "কবিতার প্রশ্ন ইমপোর্ট করুন | শিখনারী",
  description: "JSON থেকে একাধিক কবিতার প্রশ্ন ইমপোর্ট করুন।",
}

export default function Page() {
  return <ImportPoemQuestionPage />
}
