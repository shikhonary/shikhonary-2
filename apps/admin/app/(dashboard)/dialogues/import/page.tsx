import type { Metadata } from "next"
import { ImportDialoguePage } from "@/modules/dialogue/pages/import-dialogue-page"

export const metadata: Metadata = {
  title: "ডায়ালগ ইমপোর্ট করুন | শিখনারী",
  description: "JSON থেকে একাধিক ডায়ালগ ইমপোর্ট করুন।",
}

export default function Page() {
  return <ImportDialoguePage />
}
