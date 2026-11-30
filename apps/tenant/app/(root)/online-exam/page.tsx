import type { Metadata } from "next"
import { OnlineExamManagementView } from "@/modules/online-exam/components/online-exam-management-view"

export const metadata: Metadata = {
  title: "অনলাইন পরীক্ষা | শিখনারী পোর্টাল",
  description: "শিক্ষার্থীদের জন্য লাইভ অনলাইন এমসিকিউ পরীক্ষা পরিচালনা ও অ্যান্টি-চিটিং মনিটরিং",
}

export default function OnlineExamPage() {
  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-200">
      <OnlineExamManagementView />
    </div>
  )
}
