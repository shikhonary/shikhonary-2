import type { Metadata } from "next"
import { OnlineExamPickerView } from "@/modules/online-exam/components/online-exam-picker-view"

export const metadata: Metadata = {
  title: "এমসিকিউ প্রশ্ন বাছাই | শিখনারী পোর্টাল",
  description: "অনলাইন পরীক্ষার জন্য এমসিকিউ প্রশ্ন বাছাই ও সম্পাদনা করুন",
}

interface OnlineExamPickerPageProps {
  params: Promise<{
    examId: string
  }>
}

export default async function OnlineExamPickerPage({
  params,
}: OnlineExamPickerPageProps) {
  const { examId } = await params
  return (
    <div className="w-full h-full min-h-0">
      <OnlineExamPickerView examId={examId} />
    </div>
  )
}
