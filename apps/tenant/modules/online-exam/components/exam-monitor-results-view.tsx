"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/ui/components/alert-dialog"
import { toast } from "@workspace/ui/components/sonner"
import { AlertTriangle, Loader2, Trash2 } from "lucide-react"
import {
  type ExamDetailsTab,
  getAttemptStatusLabel,
  toBengaliDigits,
} from "./details/exam-details-shared"
import { DesktopExamDetails } from "./details/desktop-exam-details"
import { MobileExamDetails } from "./details/mobile-exam-details"

interface ExamMonitorResultsViewProps {
  examId: string
}

export function ExamMonitorResultsView({ examId }: ExamMonitorResultsViewProps) {
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<ExamDetailsTab>("questions")
  const [questionToDelete, setQuestionToDelete] = useState<{
    id: string
    serial: number
  } | null>(null)

  const { data: stats } = useQuery(trpc.onlineExam.stats.queryOptions())

  const { data: examData, isLoading: loadingExam } = useQuery(
    trpc.onlineExam.byId.queryOptions({ id: examId }),
  )

  const {
    data: monitorData,
    isLoading: loadingMonitor,
    refetch: refetchMonitor,
  } = useQuery({
    ...trpc.onlineExam.monitor.queryOptions({ id: examId }),
    refetchInterval: tab === "monitor" ? 10_000 : false,
  })

  const { data: resultsData, isLoading: loadingResults } = useQuery({
    ...trpc.onlineExam.results.queryOptions({ id: examId }),
    enabled: tab === "results",
  })

  const removeQuestionMutation = useMutation(
    trpc.onlineExam.removeQuestion.mutationOptions({
      onSuccess: () => {
        toast.success("প্রশ্নটি সফলভাবে পরীক্ষা থেকে মুছে ফেলা হয়েছে!")
        setQuestionToDelete(null)
        queryClient.invalidateQueries({ queryKey: [["onlineExam"]] })
        queryClient.invalidateQueries({ queryKey: [["credit"]] })
        queryClient.invalidateQueries({ queryKey: [["subscription"]] })
      },
      onError: (err) => {
        toast.error(err.message || "প্রশ্ন মুছে ফেলতে ব্যর্থ হয়েছে।")
      },
    }),
  )

  const publishMutation = useMutation(
    trpc.onlineExam.publish.mutationOptions({
      onSuccess: () => {
        toast.success("পরীক্ষাটি সফলভাবে প্রকাশ করা হয়েছে (চলমান)!")
        queryClient.invalidateQueries({ queryKey: [["onlineExam"]] })
      },
      onError: (err) => toast.error(err.message),
    }),
  )

  const endMutation = useMutation(
    trpc.onlineExam.endEarly.mutationOptions({
      onSuccess: () => {
        toast.success(
          "পরীক্ষা সমাপ্ত হয়েছে এবং চলমান উত্তরসমূহ জমা নেওয়া হয়েছে।",
        )
        queryClient.invalidateQueries({ queryKey: [["onlineExam"]] })
      },
      onError: (err) => toast.error(err.message),
    }),
  )

  const isLiveOrCompleted =
    examData?.status === "LIVE" ||
    examData?.status === "ENDED" ||
    examData?.status === "ARCHIVED"

  const isEditable = !isLiveOrCompleted
  const isMutating =
    removeQuestionMutation.isPending ||
    publishMutation.isPending ||
    endMutation.isPending

  const handleCopyLink = () => {
    if (!examData) return
    const slug = stats?.tenantSlug || "demo"
    const origin = typeof window !== "undefined" ? window.location.origin : ""
    const url = `${origin}/exam/${slug}/${examData.examCode}`
    const text = examData.passcode
      ? `${url}\nপ্রবেশ কোড: ${examData.passcode}`
      : url
    navigator.clipboard.writeText(text)
    toast.success("শিক্ষার্থীদের পরীক্ষার লিংক কপি হয়েছে!")
  }

  const handleExportCsv = () => {
    if (!resultsData) return
    const headers = [
      "মেধাক্রম",
      "শিক্ষার্থীর নাম",
      "পরিচিতি / রোল",
      "অবস্থা",
      "প্রাপ্ত নম্বর",
      "পূর্ণমান",
      "সঠিক উত্তর",
      "ভুল উত্তর",
      "অনুত্তরিত",
      "পর্দা পরিবর্তন",
      "নিয়ম ভঙ্গ",
      "ফলাফল",
    ]
    const rows = resultsData.attempts.map((a) => [
      a.rank,
      `"${a.studentName.replace(/"/g, '""')}"`,
      `"${a.studentIdentifier.replace(/"/g, '""')}"`,
      getAttemptStatusLabel(a.status),
      a.score,
      resultsData.exam.totalMarks,
      a.correctCount,
      a.wrongCount,
      a.unansweredCount,
      a.tabSwitchCount,
      a.violationCount,
      a.passed ? "উত্তীর্ণ" : "অনুত্তীর্ণ",
    ])
    const csv = "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `${resultsData.exam.examCode}-results.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      {/* Desktop View (hidden on mobile per DESIGN_CONCEPT.md) */}
      <DesktopExamDetails
        examId={examId}
        tab={tab}
        onTabChange={setTab}
        examData={examData}
        loadingExam={loadingExam}
        monitorData={monitorData}
        loadingMonitor={loadingMonitor}
        resultsData={resultsData}
        loadingResults={loadingResults}
        isEditable={isEditable}
        isMutating={isMutating}
        onCopyLink={handleCopyLink}
        onPublish={() => publishMutation.mutate({ id: examId })}
        onEnd={() => endMutation.mutate({ id: examId })}
        onRefreshMonitor={() => refetchMonitor()}
        onExportCsv={handleExportCsv}
        onRequestDeleteQuestion={setQuestionToDelete}
      />

      {/* Mobile View (hidden on desktop per DESIGN_CONCEPT.md) */}
      <MobileExamDetails
        examId={examId}
        tab={tab}
        onTabChange={setTab}
        examData={examData}
        loadingExam={loadingExam}
        monitorData={monitorData}
        loadingMonitor={loadingMonitor}
        resultsData={resultsData}
        loadingResults={loadingResults}
        isEditable={isEditable}
        isMutating={isMutating}
        onCopyLink={handleCopyLink}
        onPublish={() => publishMutation.mutate({ id: examId })}
        onEnd={() => endMutation.mutate({ id: examId })}
        onRefreshMonitor={() => refetchMonitor()}
        onExportCsv={handleExportCsv}
        onRequestDeleteQuestion={setQuestionToDelete}
      />

      {/* Shared Delete Single Question Confirmation Dialog */}
      <AlertDialog
        open={Boolean(questionToDelete)}
        onOpenChange={(open) => !open && setQuestionToDelete(null)}
      >
        <AlertDialogContent className="font-solaiman max-w-md rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold flex items-center gap-2 text-rose-600 dark:text-rose-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              প্রশ্ন মুছে ফেলার নিশ্চিতকরণ
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground leading-relaxed pt-1">
              আপনি কি নিশ্চিতভাবে{" "}
              <strong className="text-foreground">
                #{toBengaliDigits(questionToDelete?.serial)}
              </strong>{" "}
              নম্বর প্রশ্নটি এই পরীক্ষা থেকে বাদ দিতে চান?
              <br />
              <br />
              প্রশ্নটি বাদ দিলে পরীক্ষার মোট নম্বর স্বয়ংক্রিয়ভাবে সমন্বয় করা হবে।
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-2">
            <AlertDialogCancel
              disabled={removeQuestionMutation.isPending}
              className="h-9 rounded-xl text-xs font-semibold cursor-pointer"
            >
              বাতিল
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={removeQuestionMutation.isPending}
              onClick={() => {
                if (questionToDelete) {
                  removeQuestionMutation.mutate({
                    examId,
                    questionId: questionToDelete.id,
                  })
                }
              }}
              className="h-9 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
            >
              {removeQuestionMutation.isPending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
              ) : (
                <Trash2 className="w-3.5 h-3.5 mr-1.5" />
              )}
              হ্যাঁ, মুছে ফেলুন
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
