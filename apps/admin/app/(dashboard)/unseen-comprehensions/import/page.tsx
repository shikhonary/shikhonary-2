import type { Metadata } from "next"
import { ImportUnseenComprehensionPage } from "@/modules/unseen-comprehension/pages/import-unseen-comprehension-page"

export const metadata: Metadata = {
  title: "Import Unseen Comprehensions | Admin Dashboard",
  description: "Bulk import Unseen Passages from JSON",
}

export default function Page() {
  return <ImportUnseenComprehensionPage />
}
