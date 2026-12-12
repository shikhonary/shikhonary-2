import type { Metadata } from "next"
import { EditStoryPage } from "@/modules/story/pages/edit-story-page"

export const metadata: Metadata = {
  title: "গল্প সম্পাদনা করুন | শিখনারী",
  description: "বিদ্যমান গল্প সম্পাদনা করুন।",
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default function Page({ params }: PageProps) {
  return <EditStoryPage params={params} />
}
