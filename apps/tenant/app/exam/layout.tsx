import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Online Exam | Shikhonary",
  description: "Proctored Online MCQ Examination",
}

export default function ExamLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-muted/20 text-foreground flex flex-col">
      {children}
    </div>
  )
}
