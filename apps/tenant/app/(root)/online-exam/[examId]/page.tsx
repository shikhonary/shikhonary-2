import { ExamMonitorResultsView } from "@/modules/online-exam/components/exam-monitor-results-view"

interface ExamMonitorPageProps {
  params: Promise<{
    examId: string
  }>
}

export default async function ExamMonitorPage({ params }: ExamMonitorPageProps) {
  const { examId } = await params
  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-200">
      <ExamMonitorResultsView examId={examId} />
    </div>
  )
}
