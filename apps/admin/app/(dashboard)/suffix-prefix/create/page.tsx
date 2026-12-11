import type { Metadata } from "next"
import { CreateSuffixPrefixPage } from "@/modules/suffix-prefix/pages/create-suffix-prefix-page"

export const metadata: Metadata = {
  title: "Create Suffix & Prefix | Admin Dashboard",
  description: "Create a new Suffix & Prefix question",
}

export default function Page() {
  return <CreateSuffixPrefixPage />
}
