import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "অনলাইন পরীক্ষা | শিখনারী পোর্টাল",
  description: "অনলাইন বহুনির্বাচনি পরীক্ষা ও মূল্যায়ন পোর্টাল",
}

export default function ExamLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-solaiman">
      {children}
    </div>
  )
}
