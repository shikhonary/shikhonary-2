import type { Metadata } from "next"
import { ImportSuffixPrefixPage } from "@/modules/suffix-prefix/pages/import-suffix-prefix-page"

export const metadata: Metadata = {
  title: "Import Suffix & Prefix | Admin Dashboard",
  description: "Bulk import Suffix & Prefix questions from JSON",
}

export default function Page() {
  return <ImportSuffixPrefixPage />
}
