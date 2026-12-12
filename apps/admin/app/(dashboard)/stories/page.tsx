import type { Metadata } from "next"
import { StoryListPage } from "@/modules/story/pages/story-list-page"

export const metadata: Metadata = {
  title: "গল্প (Completing Story) | শিখনারী",
  description: "Completing Story এর শিরোনাম ও প্রিভিউ পরিচালনা করুন।",
}

export default function Page() {
  return <StoryListPage />
}
