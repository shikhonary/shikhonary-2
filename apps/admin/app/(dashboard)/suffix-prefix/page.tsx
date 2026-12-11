import type { Metadata } from "next"
import { SuffixPrefixListPage } from "@/modules/suffix-prefix/pages/suffix-prefix-list-page"

export const metadata: Metadata = {
  title: "Suffix & Prefix | Admin Dashboard",
  description: "Manage Suffix & Prefix questions, options, and answers",
}

export default function Page() {
  return <SuffixPrefixListPage />
}
