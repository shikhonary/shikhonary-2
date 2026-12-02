import type { Metadata } from "next"
import { OmrVerifierView } from "@/modules/omr-verifier/components/omr-verifier-view"

export const metadata: Metadata = {
  title: "ওএমআর ভেরিফায়ার | শিখনারী পোর্টাল",
  description: "মোবাইল ক্যামেরা বা স্ক্যানার দিয়ে ওএমআর শিট স্বয়ংক্রিয় মূল্যায়ন ও ফলাফল প্রস্তুতি",
}

export default function OmrVerifierPage() {
  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-200">
      <OmrVerifierView />
    </div>
  )
}
