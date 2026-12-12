import type { Metadata } from "next"
import { EditDialoguePage } from "@/modules/dialogue/pages/edit-dialogue-page"

export const metadata: Metadata = {
  title: "ডায়ালগ সম্পাদনা করুন | শিখনারী",
  description: "বিদ্যমান ডায়ালগ সম্পাদনা করুন।",
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default function Page({ params }: PageProps) {
  return <EditDialoguePage params={params} />
}
