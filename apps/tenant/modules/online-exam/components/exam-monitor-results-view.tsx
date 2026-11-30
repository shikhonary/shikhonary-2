"use client"

import { useState } from "react"
import Link from "next/link"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card"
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
import { RenderMath } from "@workspace/ui/components/render-math"
import { toast } from "@workspace/ui/components/sonner"
import { cn } from "@workspace/ui/lib/utils"
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  HelpCircle,
  Info,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Trophy,
  Users,
} from "lucide-react"

const toBengaliDigits = (num?: number | string | null): string => {
  if (num === null || num === undefined || num === "") return "০"
  const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"]
  return num
    .toString()
    .split("")
    .map((char) => (/\d/.test(char) ? bengaliDigits[parseInt(char)] : char))
    .join("")
}

const OPTION_PREFIXES = ["ক", "খ", "গ", "ঘ"]

interface ExamMonitorResultsViewProps {
  examId: string
}

export function ExamMonitorResultsView({ examId }: ExamMonitorResultsViewProps) {
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<"questions" | "monitor" | "results">("questions")
  const [questionToDelete, setQuestionToDelete] = useState<{
    id: string
    serial: number
  } | null>(null)

  const {
    data: examData,
    isLoading: loadingExam,
    refetch: refetchExam,
  } = useQuery(trpc.onlineExam.byId.queryOptions({ id: examId }))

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
      },
      onError: (err) => {
        toast.error(err.message || "প্রশ্ন মুছে ফেলতে ব্যর্থ হয়েছে।")
      },
    }),
  )

  const isLiveOrCompleted =
    examData?.status === "LIVE" ||
    examData?.status === "ENDED" ||
    examData?.status === "ARCHIVED"

  const isEditable = !isLiveOrCompleted

  const handleExportCsv = () => {
    if (!resultsData) return
    const headers = [
      "Rank",
      "Student Name",
      "Identifier",
      "Status",
      "Score",
      "Total Marks",
      "Correct",
      "Wrong",
      "Unanswered",
      "Tab Switches",
      "Violations",
      "Passed",
    ]
    const rows = resultsData.attempts.map((a) => [
      a.rank,
      `"${a.studentName.replace(/"/g, '""')}"`,
      `"${a.studentIdentifier.replace(/"/g, '""')}"`,
      a.status,
      a.score,
      resultsData.exam.totalMarks,
      a.correctCount,
      a.wrongCount,
      a.unansweredCount,
      a.tabSwitchCount,
      a.violationCount,
      a.passed ? "YES" : "NO",
    ])
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `${resultsData.exam.examCode}-results.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const examTitle = examData?.title ?? monitorData?.exam.title ?? "পরীক্ষা বিস্তারিত"
  const examCode = examData?.examCode ?? monitorData?.exam.examCode
  const examStatus = examData?.status ?? monitorData?.exam.status
  const examDuration = examData?.durationMinutes ?? monitorData?.exam.durationMinutes
  const examTotalMarks = examData?.totalMarks ?? monitorData?.exam.totalMarks
  const questions = examData?.questions ?? []

  return (
    <div className="space-y-6 font-solaiman">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-border/60">
        <div className="space-y-1.5">
          <Button
            variant="ghost"
            size="sm"
            asChild
            className="-ml-2 h-8 text-xs font-bold font-headline text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <Link href="/online-exam">
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
              অনলাইন পরীক্ষা তালিকায় ফিরে যান
            </Link>
          </Button>
          <h1 className="text-xl sm:text-2xl font-bold font-headline tracking-tight text-foreground">
            {examTitle}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground font-body">
            {examCode && (
              <span className="font-mono bg-muted/60 px-2 py-0.5 rounded-md font-semibold text-foreground text-[11px] border border-border/50">
                {examCode}
              </span>
            )}
            {examStatus && (
              <Badge
                variant={
                  examStatus === "LIVE"
                    ? "default"
                    : examStatus === "SCHEDULED"
                    ? "secondary"
                    : "outline"
                }
                className={cn(
                  "font-headline font-bold text-[11px]",
                  examStatus === "LIVE" &&
                    "bg-emerald-600 hover:bg-emerald-600 text-white animate-pulse",
                )}
              >
                {examStatus === "LIVE"
                  ? "চলমান (LIVE)"
                  : examStatus === "SCHEDULED"
                  ? "নির্ধারিত (SCHEDULED)"
                  : examStatus === "DRAFT"
                  ? "খসড়া (DRAFT)"
                  : examStatus === "ENDED"
                  ? "সমাপ্ত (ENDED)"
                  : examStatus}
              </Badge>
            )}
            {examDuration !== undefined && (
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 opacity-70" />
                <span>{toBengaliDigits(examDuration)} মিনিট</span>
              </span>
            )}
            {examTotalMarks !== undefined && (
              <span>• মোট নম্বর: {toBengaliDigits(examTotalMarks)}</span>
            )}
          </div>
        </div>

        {/* Tab Switcher Buttons */}
        <div className="flex items-center gap-1.5 bg-muted/40 p-1 rounded-2xl border border-border/60 self-start sm:self-center">
          <Button
            variant={tab === "questions" ? "default" : "ghost"}
            size="sm"
            onClick={() => setTab("questions")}
            className={cn(
              "rounded-xl text-xs font-bold font-headline h-8 px-3 gap-1.5 cursor-pointer",
              tab === "questions"
                ? "bg-primary text-white shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span>প্রশ্নসমূহ ({toBengaliDigits(questions.length)})</span>
          </Button>

          <Button
            variant={tab === "monitor" ? "default" : "ghost"}
            size="sm"
            onClick={() => setTab("monitor")}
            className={cn(
              "rounded-xl text-xs font-bold font-headline h-8 px-3 gap-1.5 cursor-pointer",
              tab === "monitor"
                ? "bg-primary text-white shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Users className="h-3.5 w-3.5" />
            <span>লাইভ মনিটর</span>
          </Button>

          <Button
            variant={tab === "results" ? "default" : "ghost"}
            size="sm"
            onClick={() => setTab("results")}
            className={cn(
              "rounded-xl text-xs font-bold font-headline h-8 px-3 gap-1.5 cursor-pointer",
              tab === "results"
                ? "bg-primary text-white shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Trophy className="h-3.5 w-3.5" />
            <span>ফলাফল ও মেরিট</span>
          </Button>
        </div>
      </div>

      {/* 1. Questions Tab */}
      {tab === "questions" && (
        <div className="space-y-4 animate-in fade-in duration-200">
          {/* Action & Stats Bar */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-card border border-border/70 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs font-body text-muted-foreground">
              <span>
                মোট প্রশ্ন:{" "}
                <strong className="text-foreground font-headline font-bold">
                  {toBengaliDigits(questions.length)}টি
                </strong>
              </span>
              <span className="opacity-40">•</span>
              <span>
                মোট নম্বর:{" "}
                <strong className="text-primary font-headline font-bold">
                  {toBengaliDigits(examTotalMarks ?? 0)}
                </strong>
              </span>
              {questions.length > 0 && (
                <>
                  <span className="opacity-40">•</span>
                  <span>
                    প্রতি প্রশ্নে:{" "}
                    <strong className="text-foreground font-headline font-bold">
                      {toBengaliDigits(questions[0]?.marks || 1)} নম্বর
                    </strong>
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              {isEditable ? (
                <Button
                  size="sm"
                  asChild
                  className="rounded-xl h-8.5 px-3.5 text-xs font-bold font-headline bg-primary text-white hover:bg-primary/95 shadow-xs cursor-pointer gap-1.5 w-full sm:w-auto"
                >
                  <Link href={`/online-exam/picker/${examId}`}>
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>প্রশ্ন পরিবর্তন / বাছাই করুন</span>
                  </Link>
                </Button>
              ) : (
                <div className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400 font-medium">
                  <Lock className="w-3.5 h-3.5" />
                  <span>পরীক্ষা চলমান বা সমাপ্ত হওয়ায় প্রশ্ন পরিবর্তন বন্ধ</span>
                </div>
              )}
            </div>
          </div>

          {/* Questions List */}
          {loadingExam ? (
            <div className="py-20 text-center flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
              <p className="text-sm font-semibold text-muted-foreground font-body">
                প্রশ্নসমূহ লোড হচ্ছে...
              </p>
            </div>
          ) : questions.length === 0 ? (
            <div className="py-16 text-center rounded-2xl border border-dashed border-border/80 bg-card p-6 space-y-3">
              <p className="text-sm text-muted-foreground">
                এই পরীক্ষায় এখনও কোনো প্রশ্ন যোগ করা হয়নি।
              </p>
              {isEditable && (
                <Button
                  size="sm"
                  asChild
                  className="rounded-xl text-xs font-bold font-headline bg-primary text-white hover:bg-primary/95 cursor-pointer gap-1.5"
                >
                  <Link href={`/online-exam/picker/${examId}`}>
                    <Plus className="w-3.5 h-3.5" />
                    <span>প্রশ্ন নির্বাচন করুন</span>
                  </Link>
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-3.5">
              {questions.map((q, idx) => {
                const serial = idx + 1
                const isShortOptions =
                  q.options.length <= 4 &&
                  q.options.every((opt) => opt.length < 35)

                return (
                  <Card
                    key={q.id}
                    className="border-border/70 hover:border-border transition-all bg-card/90 shadow-2xs rounded-2xl overflow-hidden group"
                  >
                    <CardHeader className="p-3.5 sm:px-5 sm:py-3 border-b border-border/50 bg-muted/20 flex flex-row items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="min-w-6 h-6 px-1.5 rounded-lg bg-primary/10 text-primary font-bold font-headline text-xs flex items-center justify-center">
                          #{toBengaliDigits(serial)}
                        </span>
                        <Badge
                          variant="outline"
                          className="text-[11px] font-bold font-headline h-5 px-2 bg-background border-border/60 text-muted-foreground"
                        >
                          {toBengaliDigits(q.marks)} নম্বর
                        </Badge>
                      </div>

                      {/* Remove/Delete Question Button */}
                      {isEditable && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setQuestionToDelete({ id: q.id, serial })
                          }
                          disabled={
                            removeQuestionMutation.isPending ||
                            questions.length <= 1
                          }
                          className="h-7 px-2 text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg text-xs font-bold gap-1 cursor-pointer transition-colors"
                          title={
                            questions.length <= 1
                              ? "কমপক্ষে ১টি প্রশ্ন থাকা আবশ্যক"
                              : "প্রশ্নটি মুছে ফেলুন"
                          }
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">বাদ দিন</span>
                        </Button>
                      )}
                    </CardHeader>

                    <CardContent className="p-3.5 sm:p-5 space-y-3 font-body text-xs sm:text-sm">
                      {/* Question Stem */}
                      <div className="text-foreground font-medium leading-relaxed">
                        <RenderMath text={q.question} isMath={q.isMath} />
                      </div>

                      {/* Statements (if any) */}
                      {q.statements && q.statements.length > 0 && (
                        <div className="space-y-1 pl-3 border-l-2 border-primary/30 text-xs sm:text-sm text-foreground/90">
                          {q.statements.map((stmt, sIdx) => (
                            <div key={sIdx} className="flex items-start gap-2">
                              <span className="font-bold text-muted-foreground shrink-0">
                                ({toBengaliDigits(sIdx + 1)})
                              </span>
                              <RenderMath text={stmt} isMath={q.isMath} />
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Options Grid */}
                      <div
                        className={cn(
                          "grid gap-2 pt-1 font-body text-xs sm:text-sm",
                          isShortOptions
                            ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
                            : "grid-cols-1 sm:grid-cols-2",
                        )}
                      >
                        {q.options.map((opt, oIdx) => {
                          const prefix = OPTION_PREFIXES[oIdx] || `${oIdx + 1}`
                          const isCorrect =
                            opt.trim() === q.correctAnswer.trim() ||
                            String(oIdx) === q.correctAnswer.trim() ||
                            prefix === q.correctAnswer.trim() ||
                            ["A", "B", "C", "D"][oIdx] ===
                              q.correctAnswer.trim()

                          return (
                            <div
                              key={oIdx}
                              className={cn(
                                "flex items-start gap-2 p-2.5 rounded-xl border transition-colors",
                                isCorrect
                                  ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-900 dark:text-emerald-200 font-semibold shadow-2xs"
                                  : "bg-muted/20 border-border/60 text-foreground/80",
                              )}
                            >
                              <span
                                className={cn(
                                  "w-5 h-5 rounded-md flex items-center justify-center text-xs font-bold shrink-0 font-headline",
                                  isCorrect
                                    ? "bg-emerald-600 text-white"
                                    : "bg-muted text-muted-foreground",
                                )}
                              >
                                {prefix}
                              </span>
                              <div className="flex-1 leading-snug">
                                <RenderMath text={opt} isMath={q.isMath} />
                              </div>
                              {isCorrect && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                              )}
                            </div>
                          )
                        })}
                      </div>

                      {/* Explanation (if present) */}
                      {q.explanation && (
                        <div className="mt-2 p-2.5 sm:p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                          <Info className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                          <div>
                            <strong className="font-bold font-headline block mb-0.5 text-amber-800 dark:text-amber-300">
                              ব্যাখ্যা:
                            </strong>
                            <RenderMath
                              text={q.explanation}
                              isMath={q.isMath}
                            />
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}

          {/* Delete Single Question Confirmation Dialog */}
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
                  প্রশ্নটি বাদ দিলে পরীক্ষার মোট নম্বর স্বয়ংক্রিয়ভাবে সমন্বয় করা
                  হবে।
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
        </div>
      )}

      {/* 2. Live Monitor Tab */}
      {tab === "monitor" && (
        <Card className="rounded-2xl border-border/70 shadow-2xs">
          <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-border/60">
            <CardTitle className="text-base flex items-center gap-2 font-headline font-bold">
              <ShieldAlert className="h-4 w-4 text-primary" />
              অংশগ্রহণকারী ও অ্যান্টি-চিটিং মনিটরিং
            </CardTitle>
            <Button
              size="sm"
              variant="outline"
              onClick={() => refetchMonitor()}
              className="h-8 rounded-xl text-xs font-bold cursor-pointer gap-1.5"
            >
              <RefreshCw className="h-3 w-3" />
              <span>রিফ্রেশ</span>
            </Button>
          </CardHeader>
          <CardContent className="pt-4 font-body">
            {loadingMonitor ? (
              <div className="py-12 text-center text-sm text-muted-foreground flex flex-col items-center justify-center gap-2">
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
                <span>মনিটর ডাটা লোড হচ্ছে...</span>
              </div>
            ) : !monitorData?.attempts.length ? (
              <div className="py-12 text-center text-sm text-muted-foreground">
                এখনও কোনো শিক্ষার্থী এই পরীক্ষা শুরু করেনি।
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs text-muted-foreground font-headline">
                      <th className="py-2.5 pr-4">শিক্ষার্থী</th>
                      <th className="py-2.5 pr-4">আইডেন্টিফায়ার / রোল</th>
                      <th className="py-2.5 pr-4">স্ট্যাটাস</th>
                      <th className="py-2.5 pr-4">উত্তর দিয়েছে</th>
                      <th className="py-2.5 pr-4">ট্যাব পরিবর্তন</th>
                      <th className="py-2.5 pr-4">মোট ভায়োলেশন</th>
                      <th className="py-2.5">সাম্প্রতিক ঘটনা</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {monitorData.attempts.map((a) => (
                      <tr key={a.id} className="hover:bg-muted/20">
                        <td className="py-3 pr-4 font-bold text-foreground">
                          {a.studentName}
                        </td>
                        <td className="py-3 pr-4 text-muted-foreground font-mono text-xs">
                          {a.studentIdentifier}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge
                            variant={
                              a.status === "IN_PROGRESS"
                                ? "default"
                                : a.status === "DISQUALIFIED"
                                ? "destructive"
                                : "secondary"
                            }
                            className="font-headline text-[10px]"
                          >
                            {a.status === "IN_PROGRESS"
                              ? "চলমান"
                              : a.status === "DISQUALIFIED"
                              ? "বাতিল"
                              : a.status === "SUBMITTED"
                              ? "জমা দেওয়া হয়েছে"
                              : a.status}
                          </Badge>
                        </td>
                        <td className="py-3 pr-4 font-bold">
                          {toBengaliDigits(a._count.answers)}টি
                        </td>
                        <td className="py-3 pr-4">
                          <Badge
                            variant={
                              a.tabSwitchCount > 0 ? "destructive" : "outline"
                            }
                            className="text-[10px]"
                          >
                            {toBengaliDigits(a.tabSwitchCount)} বার
                          </Badge>
                        </td>
                        <td className="py-3 pr-4 font-bold">
                          {toBengaliDigits(a.violationCount)}
                        </td>
                        <td className="py-3 text-xs text-muted-foreground">
                          {a.violations.length > 0
                            ? a.violations
                                .slice(0, 3)
                                .map((v) => v.type)
                                .join(", ")
                            : "কোনো সমস্যা নেই"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* 3. Results Tab */}
      {tab === "results" && (
        <div className="space-y-4 animate-in fade-in duration-200">
          {resultsData && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 font-display">
              <Card className="rounded-2xl border-border/70 shadow-2xs">
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs text-muted-foreground font-headline font-bold">
                    মোট সম্পন্ন
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-2xl font-bold font-headline text-foreground">
                  {toBengaliDigits(resultsData.summary.totalCompleted)} জন
                </CardContent>
              </Card>
              <Card className="rounded-2xl border-border/70 shadow-2xs">
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs text-muted-foreground font-headline font-bold">
                    গড় নম্বর
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-2xl font-bold font-headline text-foreground">
                  {toBengaliDigits(resultsData.summary.avgScore)}
                </CardContent>
              </Card>
              <Card className="rounded-2xl border-border/70 shadow-2xs">
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs text-muted-foreground font-headline font-bold">
                    সর্বোচ্চ নম্বর
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-2xl font-bold font-headline text-emerald-600 dark:text-emerald-400">
                  {toBengaliDigits(resultsData.summary.highestScore)}
                </CardContent>
              </Card>
              <Card className="rounded-2xl border-border/70 shadow-2xs">
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs text-muted-foreground font-headline font-bold">
                    পাস রেট
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-2xl font-bold font-headline text-foreground">
                  {toBengaliDigits(resultsData.summary.passRate)}%
                </CardContent>
              </Card>
            </div>
          )}

          <Card className="rounded-2xl border-border/70 shadow-2xs">
            <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-border/60">
              <CardTitle className="text-base font-headline font-bold">
                মেধা তালিকা (Merit List)
              </CardTitle>
              <Button
                size="sm"
                variant="outline"
                onClick={handleExportCsv}
                disabled={!resultsData?.attempts.length}
                className="h-8 rounded-xl text-xs font-bold cursor-pointer gap-1.5"
              >
                <Download className="h-3.5 w-3.5" />
                <span>CSV ডাউনলোড</span>
              </Button>
            </CardHeader>
            <CardContent className="pt-4 font-body">
              {loadingResults ? (
                <div className="py-12 text-center text-sm text-muted-foreground flex flex-col items-center justify-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin text-primary" />
                  <span>ফলাফল লোড হচ্ছে...</span>
                </div>
              ) : !resultsData?.attempts.length ? (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  এখনও কোনো শিক্ষার্থী পরীক্ষা সম্পন্ন করেনি।
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b text-left text-xs text-muted-foreground font-headline">
                        <th className="py-2.5 pr-4">র‌্যাঙ্ক</th>
                        <th className="py-2.5 pr-4">শিক্ষার্থী</th>
                        <th className="py-2.5 pr-4">আইডেন্টিফায়ার</th>
                        <th className="py-2.5 pr-4">প্রাপ্ত নম্বর</th>
                        <th className="py-2.5 pr-4">সঠিক / ভুল</th>
                        <th className="py-2.5 pr-4">ভায়োলেশন</th>
                        <th className="py-2.5">ফলাফল</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {resultsData.attempts.map((a) => (
                        <tr key={a.id} className="hover:bg-muted/20">
                          <td className="py-3 pr-4 font-bold font-headline text-primary">
                            #{toBengaliDigits(a.rank)}
                          </td>
                          <td className="py-3 pr-4 font-bold text-foreground">
                            {a.studentName}
                          </td>
                          <td className="py-3 pr-4 text-muted-foreground font-mono text-xs">
                            {a.studentIdentifier}
                          </td>
                          <td className="py-3 pr-4 font-bold font-headline">
                            {toBengaliDigits(a.score)} /{" "}
                            {toBengaliDigits(resultsData.exam.totalMarks)}
                          </td>
                          <td className="py-3 pr-4 text-xs font-medium">
                            <span className="text-emerald-600 dark:text-emerald-400">
                              {toBengaliDigits(a.correctCount)}✓
                            </span>{" "}
                            /{" "}
                            <span className="text-rose-600 dark:text-rose-400">
                              {toBengaliDigits(a.wrongCount)}✗
                            </span>
                          </td>
                          <td className="py-3 pr-4">
                            {a.violationCount > 0 ? (
                              <Badge
                                variant="destructive"
                                className="text-[10px]"
                              >
                                {toBengaliDigits(a.violationCount)}
                              </Badge>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                ০
                              </span>
                            )}
                          </td>
                          <td className="py-3">
                            <Badge
                              variant={a.passed ? "default" : "destructive"}
                              className={cn(
                                "text-[10px] font-bold font-headline",
                                a.passed &&
                                  "bg-emerald-600 hover:bg-emerald-600 text-white",
                              )}
                            >
                              {a.passed ? "উত্তীর্ণ" : "অনুত্তীর্ণ"}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
