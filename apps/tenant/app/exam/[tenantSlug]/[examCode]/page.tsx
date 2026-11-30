import { ExamRunnerClient } from "@/modules/exam-runner/components/exam-runner-client"

interface ExamPageProps {
  params: Promise<{
    tenantSlug: string
    examCode: string
  }>
}

export default async function StudentExamPage({ params }: ExamPageProps) {
  const { tenantSlug, examCode } = await params
  return <ExamRunnerClient tenantSlug={tenantSlug} examCode={examCode} />
}
