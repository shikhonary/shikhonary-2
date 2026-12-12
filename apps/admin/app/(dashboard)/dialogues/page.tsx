import type { Metadata } from "next"
import { DialogueListPage } from "@/modules/dialogue/pages/dialogue-list-page"

export const metadata: Metadata = {
  title: "ডায়ালগ / সংলাপ (Dialogue) | শিখনারী",
  description: "ডায়ালগ / সংলাপ রচনার বিষয়সমূহ পরিচালনা করুন।",
}

export default function Page() {
  return <DialogueListPage />
}
