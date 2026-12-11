import type { Metadata } from "next"
import { CreateUnseenComprehensionPage } from "@/modules/unseen-comprehension/pages/create-unseen-comprehension-page"

export const metadata: Metadata = {
  title: "Create Unseen Comprehension | Admin Dashboard",
  description: "Create a new Unseen Passage with Information Transfer Table and Summary",
}

export default function Page() {
  return <CreateUnseenComprehensionPage />
}
