import type { Metadata } from "next"
import { AppropriatePrepositionListPage } from "@/modules/appropriate-preposition/pages/appropriate-preposition-list-page"

export const metadata: Metadata = {
  title: "Appropriate Prepositions | Admin Dashboard",
  description: "Manage Appropriate Preposition questions, options, and answers",
}

export default function Page() {
  return <AppropriatePrepositionListPage />
}
