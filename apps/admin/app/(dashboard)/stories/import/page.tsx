import type { Metadata } from "next"
import { ImportStoryPage } from "@/modules/story/pages/import-story-page"

export const metadata: Metadata = {
  title: "গল্প ইমপোর্ট করুন | শিখনারী",
  description: "JSON থেকে একাধিক গল্প ইমপোর্ট করুন।",
}

export default function Page() {
  return <ImportStoryPage />
}
