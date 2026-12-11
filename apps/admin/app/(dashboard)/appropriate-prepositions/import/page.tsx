import type { Metadata } from "next"
import { ImportAppropriatePrepositionPage } from "@/modules/appropriate-preposition/pages/import-appropriate-preposition-page"

export const metadata: Metadata = {
  title: "Import Appropriate Prepositions | Admin Dashboard",
  description: "Bulk import Appropriate Preposition questions from JSON",
}

export default function Page() {
  return <ImportAppropriatePrepositionPage />
}
