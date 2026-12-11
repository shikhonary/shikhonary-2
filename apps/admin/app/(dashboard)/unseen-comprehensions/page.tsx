import type { Metadata } from "next"
import { UnseenComprehensionListPage } from "@/modules/unseen-comprehension/pages/unseen-comprehension-list-page"

export const metadata: Metadata = {
  title: "Unseen Comprehensions | Admin Dashboard",
  description: "Manage Unseen Passages, Information Transfer Tables, and Summaries",
}

export default function Page() {
  return <UnseenComprehensionListPage />
}
