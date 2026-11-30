import type { Metadata } from "next"
import { CreateOnlineExamView } from "@/modules/online-exam/components/create-online-exam-view"

export const metadata: Metadata = {
  title: "নতুন অনলাইন পরীক্ষা তৈরি | শিখনারী পোর্টাল",
  description: "এমসিকিউ প্রশ্নপত্র দিয়ে অ্যান্টি-চিটিং সুবিধাসহ নতুন অনলাইন পরীক্ষা তৈরি করুন",
}

export default function CreateOnlineExamPage() {
  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-200">
      <CreateOnlineExamView />
    </div>
  )
}
