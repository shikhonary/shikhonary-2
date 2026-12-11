import type { Metadata } from "next"
import { CreateAppropriatePrepositionPage } from "@/modules/appropriate-preposition/pages/create-appropriate-preposition-page"

export const metadata: Metadata = {
  title: "Create Appropriate Preposition | Admin Dashboard",
  description: "Create a new Appropriate Preposition question",
}

export default function Page() {
  return <CreateAppropriatePrepositionPage />
}
