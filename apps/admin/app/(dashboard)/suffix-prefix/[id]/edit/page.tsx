import type { Metadata } from "next"
import { EditSuffixPrefixPage } from "@/modules/suffix-prefix/pages/edit-suffix-prefix-page"

export const metadata: Metadata = {
  title: "Edit Suffix & Prefix | Admin Dashboard",
  description: "Modify an existing Suffix & Prefix question",
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function Page({ params }: PageProps) {
  return <EditSuffixPrefixPage params={params} />
}
