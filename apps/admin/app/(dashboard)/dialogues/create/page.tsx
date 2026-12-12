import type { Metadata } from "next"
import { CreateDialoguePage } from "@/modules/dialogue/pages/create-dialogue-page"

export const metadata: Metadata = {
  title: "নতুন ডায়ালগ তৈরি করুন | শিখনারী",
  description: "নতুন ডায়ালগ / সংলাপ যুক্ত করুন।",
}

export default function Page() {
  return <CreateDialoguePage />
}
