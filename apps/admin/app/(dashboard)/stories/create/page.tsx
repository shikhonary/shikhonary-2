import type { Metadata } from "next"
import { CreateStoryPage } from "@/modules/story/pages/create-story-page"

export const metadata: Metadata = {
  title: "নতুন গল্প তৈরি করুন | শিখনারী",
  description: "নতুন Completing Story যুক্ত করুন।",
}

export default function Page() {
  return <CreateStoryPage />
}
