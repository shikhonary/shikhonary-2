"use client"

import Link from "next/link"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { cn } from "@workspace/ui/lib/utils"
import {
  ArrowLeft,
  Clock,
  Copy,
  Download,
  Edit3,
  Globe,
  HelpCircle,
  ListChecks,
  Lock,
  Play,
  Plus,
  RefreshCw,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  StopCircle,
  Trash2,
  Trophy,
  Users,
} from "lucide-react"
import {
  type ExamDetailsTab,
  formatDurationBn,
  getAttemptStatusLabel,
  getExamStatusBadge,
  getViolationTypeLabel,
  toBengaliDigits,
} from "./exam-details-shared"
import { ExamQuestionBody, type ExamQuestionItem } from "./exam-question-body"

export type { ExamQuestionItem }

export interface ExamDetailData {
  id: string
  title: string
  description?: string | null
  examCode: string
  passcode?: string | null
  className?: string | null
  status: string
  durationMinutes: number
  totalMarks: number
  passMarks: number
  negativeMarking: boolean
  negativeMarkPerWrong: number
  questionDisplayMode: string
  noBacktracking: boolean
  enableWatermark: boolean
  enableDeviceLock: boolean
  showLeaderboard: boolean
  restrictToRoster: boolean
  shuffleQuestions: boolean
  shuffleOptions: boolean
  maxAttempts: number
  requireFullscreen: boolean
  maxTabSwitches: number
  autoSubmitOnViolation: boolean
  disableCopyPaste: boolean
  showResultImmediately: boolean
  showCorrectAnswers: boolean
  questions: ExamQuestionItem[]
  _count: {
    attempts: number
  }
}

export interface MonitorAttemptItem {
  id: string
  studentName: string
  studentIdentifier: string
  status: string
  tabSwitchCount: number
  violationCount: number
  violations: Array<{ type: string }>
  _count: {
    answers: number
  }
}

export interface ExamResultsPayload {
  exam: {
    totalMarks: number
    examCode: string
  }
  summary: {
    totalCompleted: number
    avgScore: number
    highestScore: number
    passRate: number
  }
  attempts: Array<{
    rank: number
    id: string
    studentName: string
    studentIdentifier: string
    score: number
    correctCount: number
    wrongCount: number
    violationCount: number
    passed: boolean
  }>
}

interface DesktopExamDetailsProps {
  examId: string
  tab: ExamDetailsTab
  onTabChange: (tab: ExamDetailsTab) => void
  examData?: ExamDetailData
  loadingExam: boolean
  monitorData?: { attempts: MonitorAttemptItem[] }
  loadingMonitor: boolean
  resultsData?: ExamResultsPayload
  loadingResults: boolean
  isEditable: boolean
  isMutating: boolean
  onCopyLink: () => void
  onPublish: () => void
  onEnd: () => void
  onRefreshMonitor: () => void
  onExportCsv: () => void
  onRequestDeleteQuestion: (q: { id: string; serial: number }) => void
}

export function DesktopExamDetails({
  examId,
  tab,
  onTabChange,
  examData,
  loadingExam,
  monitorData,
  loadingMonitor,
  resultsData,
  loadingResults,
  isEditable,
  isMutating,
  onCopyLink,
  onPublish,
  onEnd,
  onRefreshMonitor,
  onExportCsv,
  onRequestDeleteQuestion,
}: DesktopExamDetailsProps) {
  const questions = examData?.questions ?? []
  const attemptsCount = examData?._count.attempts ?? monitorData?.attempts.length ?? 0

  const statCards = [
    {
      title: "মোট বহুনির্বাচনি প্রশ্ন",
      value: `${toBengaliDigits(questions.length)}টি`,
      subtitle:
        questions.length > 0
          ? `প্রতি প্রশ্নে ${toBengaliDigits(questions[0]?.marks || 1)} নম্বর`
          : "এখনও কোনো প্রশ্ন যোগ করা হয়নি",
      icon: HelpCircle,
      iconColor: "text-indigo-600 dark:text-indigo-400",
      iconBg:
        "bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-800/40",
    },
    {
      title: "পূর্ণমান ও পাস নম্বর",
      value: `${toBengaliDigits(examData?.totalMarks ?? 0)}`,
      subtitle: `উত্তীর্ণ হতে প্রয়োজন: ${toBengaliDigits(examData?.passMarks ?? 0)} নম্বর`,
      icon: Trophy,
      iconColor: "text-emerald-600 dark:text-emerald-400",
      iconBg:
        "bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-800/40",
    },
    {
      title: "সময় ও নম্বর কর্তন",
      value: formatDurationBn(examData?.durationMinutes ?? 0),
      subtitle: examData?.negativeMarking
        ? `ভুল উত্তরে কাটা যাবে: -${toBengaliDigits(examData.negativeMarkPerWrong)}`
        : "ভুল উত্তরে নম্বর কাটা যাবে না",
      icon: Clock,
      iconColor: "text-amber-600 dark:text-amber-400",
      iconBg:
        "bg-amber-50 dark:bg-amber-950/40 border border-amber-100 dark:border-amber-800/40",
    },
    {
      title: "অংশগ্রহণ ও নিরাপত্তা",
      value: `${toBengaliDigits(attemptsCount)} জন`,
      subtitle: examData?.requireFullscreen
        ? `পূর্ণ-পর্দা • সর্বোচ্চ ${toBengaliDigits(examData.maxTabSwitches)} বার পর্দা পরিবর্তন`
        : `সাধারণ পর্দা • সর্বোচ্চ ${toBengaliDigits(examData?.maxTabSwitches ?? 0)} বার পর্দা পরিবর্তন`,
      icon: Users,
      iconColor: "text-teal-600 dark:text-teal-400",
      iconBg:
        "bg-teal-50 dark:bg-teal-950/40 border border-teal-100 dark:border-teal-800/40",
    },
  ]

  return (
    <div className="hidden md:block space-y-6 font-solaiman animate-in fade-in duration-200">
      {/* Breadcrumb Back Link */}
      <div>
        <Link
          href="/online-exam"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary transition-colors cursor-pointer group font-headline"
        >
          <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" />
          <span>অনলাইন পরীক্ষা তালিকায় ফিরে যান</span>
        </Link>
      </div>

      {/* Page Header */}
      <header className="w-full min-w-0 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4 border-b border-border/50">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="shrink-0 w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-primary/10 border border-indigo-100/80 dark:border-primary/20 flex items-center justify-center text-indigo-600 dark:text-primary shadow-xs">
            <Globe className="w-6 h-6 stroke-[1.8]" />
          </div>
          <div className="min-w-0 space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              {loadingExam ? (
                <div className="h-7 w-56 bg-muted rounded-md animate-pulse" />
              ) : (
                <h1 className="text-2xl font-bold font-headline tracking-tight text-foreground leading-none">
                  {examData?.title ?? "অনলাইন পরীক্ষা বিস্তারিত"}
                </h1>
              )}
              {getExamStatusBadge(examData?.status)}
              {examData?.className && (
                <Badge
                  variant="outline"
                  className="rounded-lg px-2.5 py-0.5 border border-indigo-200 dark:border-indigo-800/40 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-semibold font-headline"
                >
                  {examData.className}
                </Badge>
              )}
              {examData?.passcode && (
                <Badge
                  variant="outline"
                  className="rounded-lg px-2 py-0.5 border border-amber-200 dark:border-amber-800/40 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-xs font-semibold gap-1 font-headline"
                >
                  <Lock className="w-3 h-3" />
                  প্রবেশ কোড: {examData.passcode}
                </Badge>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground font-body">
              {examData?.examCode && (
                <span className="font-mono bg-muted px-2 py-0.5 rounded font-semibold text-foreground">
                  পরীক্ষা কোড: {examData.examCode}
                </span>
              )}
              {examData?.description && (
                <>
                  <span>•</span>
                  <span className="line-clamp-1 max-w-xl">{examData.description}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          <Button
            type="button"
            variant="outline"
            onClick={onCopyLink}
            disabled={!examData}
            className="h-10 px-4 rounded-2xl border-slate-200 dark:border-white/[0.08] bg-card hover:bg-muted/60 font-bold text-xs cursor-pointer gap-1.5 font-headline shadow-2xs"
          >
            <Copy className="w-3.5 h-3.5 text-primary" />
            <span>পরীক্ষার লিংক কপি</span>
          </Button>

          {examData?.status === "DRAFT" && (
            <Button
              type="button"
              variant="outline"
              disabled={isMutating || questions.length === 0}
              onClick={onPublish}
              className="h-10 px-4 rounded-2xl border-emerald-500/40 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 font-bold text-xs cursor-pointer gap-1.5 font-headline shadow-2xs"
            >
              <Play className="w-3.5 h-3.5" />
              <span>প্রকাশ করুন</span>
            </Button>
          )}

          {examData?.status === "LIVE" && (
            <Button
              type="button"
              variant="outline"
              disabled={isMutating}
              onClick={onEnd}
              className="h-10 px-4 rounded-2xl border-amber-500/40 bg-amber-50/70 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/40 font-bold text-xs cursor-pointer gap-1.5 font-headline shadow-2xs"
            >
              <StopCircle className="w-3.5 h-3.5" />
              <span>পরীক্ষা সমাপ্ত করুন</span>
            </Button>
          )}

          {isEditable && (
            <Button
              asChild
              className="h-10 px-5 rounded-2xl bg-primary hover:bg-primary/95 text-white font-bold text-xs shadow-md shadow-primary/20 transition-all active:scale-95 cursor-pointer gap-1.5 font-headline"
            >
              <Link href={`/online-exam/picker/${examId}`}>
                <ListChecks className="w-4 h-4" />
                <span>প্রশ্ন বাছাই</span>
              </Link>
            </Button>
          )}
        </div>
      </header>

      {/* 4-Column KPI Stats Row */}
      <section aria-label="পরীক্ষার পরিসংখ্যান" className="grid grid-cols-2 lg:grid-cols-4 gap-4.5">
        {loadingExam
          ? [1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="bg-card rounded-2xl p-5 border border-slate-200/80 dark:border-white/[0.06] shadow-xs flex flex-col justify-between animate-pulse"
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <div className="h-3 w-20 bg-muted rounded" />
                    <div className="h-7 w-24 bg-muted rounded-md" />
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-muted" />
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/[0.06]">
                  <div className="h-3 w-32 bg-muted rounded" />
                </div>
              </div>
            ))
          : statCards.map((card, idx) => {
              const Icon = card.icon
              return (
                <div
                  key={idx}
                  className="bg-card rounded-2xl p-5 border border-slate-200/80 dark:border-white/[0.06] shadow-xs flex flex-col justify-between transition-colors hover:border-primary/30"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <p className="text-xs font-medium text-muted-foreground font-body">
                        {card.title}
                      </p>
                      <p className="text-2xl font-bold text-foreground font-headline tracking-tight">
                        {card.value}
                      </p>
                    </div>
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.iconBg}`}
                    >
                      <Icon className={`w-5 h-5 ${card.iconColor}`} />
                    </div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/[0.06]">
                    <p className="text-xs text-muted-foreground truncate font-body">
                      {card.subtitle}
                    </p>
                  </div>
                </div>
              )
            })}
      </section>

      {/* Main Content Card */}
      <div className="bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.06] shadow-xs overflow-hidden flex flex-col">
        {/* Toolbar with Tabs & Contextual Actions */}
        <div className="px-6 py-3.5 border-b border-slate-100 dark:border-white/[0.06] bg-slate-50/50 dark:bg-white/[0.02] flex flex-wrap items-center justify-between gap-3">
          {/* Segmented Tabs */}
          <div className="flex items-center gap-1 bg-muted/50 border border-border/50 rounded-xl p-1">
            <button
              type="button"
              onClick={() => onTabChange("questions")}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs font-bold font-headline transition-all cursor-pointer inline-flex items-center gap-1.5",
                tab === "questions"
                  ? "bg-primary text-white shadow-xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-background/50",
              )}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>প্রশ্নসমূহ ({toBengaliDigits(questions.length)})</span>
            </button>
            <button
              type="button"
              onClick={() => onTabChange("monitor")}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs font-bold font-headline transition-all cursor-pointer inline-flex items-center gap-1.5",
                tab === "monitor"
                  ? "bg-primary text-white shadow-xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-background/50",
              )}
            >
              <Users className="w-3.5 h-3.5" />
              <span>সরাসরি পর্যবেক্ষণ</span>
            </button>
            <button
              type="button"
              onClick={() => onTabChange("results")}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs font-bold font-headline transition-all cursor-pointer inline-flex items-center gap-1.5",
                tab === "results"
                  ? "bg-primary text-white shadow-xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-background/50",
              )}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>ফলাফল ও মেধাতালিকা</span>
            </button>
            <button
              type="button"
              onClick={() => onTabChange("settings")}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs font-bold font-headline transition-all cursor-pointer inline-flex items-center gap-1.5",
                tab === "settings"
                  ? "bg-primary text-white shadow-xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-background/50",
              )}
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>পরীক্ষার নিয়মাবলি</span>
            </button>
          </div>

          {/* Right Contextual Toolbar Action */}
          <div className="flex items-center gap-2">
            {tab === "questions" && (
              isEditable ? (
                <Button
                  size="sm"
                  variant="outline"
                  asChild
                  className="h-8.5 px-3.5 rounded-xl border-primary/30 text-primary hover:bg-primary/10 font-bold text-xs cursor-pointer gap-1.5 font-headline"
                >
                  <Link href={`/online-exam/picker/${examId}`}>
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>প্রশ্ন পরিবর্তন / যোগ করুন</span>
                  </Link>
                </Button>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400 font-semibold font-body px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/40">
                  <Lock className="w-3.5 h-3.5" />
                  <span>পরীক্ষা চলমান বা সমাপ্ত হওয়ায় প্রশ্ন পরিবর্তন বন্ধ</span>
                </span>
              )
            )}

            {tab === "monitor" && (
              <Button
                size="sm"
                variant="outline"
                onClick={onRefreshMonitor}
                className="h-8.5 px-3.5 rounded-xl border-slate-200 dark:border-white/[0.08] font-bold text-xs cursor-pointer gap-1.5 font-headline"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>হালনাগাদ করুন</span>
              </Button>
            )}

            {tab === "results" && (
              <Button
                size="sm"
                variant="outline"
                onClick={onExportCsv}
                disabled={!resultsData?.attempts.length}
                className="h-8.5 px-3.5 rounded-xl border-slate-200 dark:border-white/[0.08] font-bold text-xs cursor-pointer gap-1.5 font-headline"
              >
                <Download className="w-3.5 h-3.5" />
                <span>ফলাফল ডাউনলোড</span>
              </Button>
            )}
          </div>
        </div>

        {/* Tab 1: Questions */}
        {tab === "questions" && (
          <div className="p-6">
            {loadingExam ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="rounded-2xl border border-slate-200/80 dark:border-white/[0.06] p-5 space-y-3 animate-pulse"
                  >
                    <div className="flex justify-between">
                      <div className="h-5 w-24 bg-muted rounded" />
                      <div className="h-6 w-16 bg-muted rounded" />
                    </div>
                    <div className="h-4 w-3/4 bg-muted rounded" />
                    <div className="grid grid-cols-2 gap-2.5 pt-2">
                      <div className="h-9 bg-muted rounded-xl" />
                      <div className="h-9 bg-muted rounded-xl" />
                    </div>
                  </div>
                ))}
              </div>
            ) : questions.length === 0 ? (
              <div className="py-16 flex flex-col items-center justify-center text-center space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-primary/10 border border-indigo-100 dark:border-primary/20 flex items-center justify-center text-primary">
                  <HelpCircle className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-bold font-headline text-foreground">
                    কোনো প্রশ্ন যোগ করা হয়নি
                  </h3>
                  <p className="text-xs text-muted-foreground max-w-sm mx-auto font-body">
                    আপনার প্রশ্নব্যাংক থেকে এই পরীক্ষার জন্য বহুনির্বাচনি প্রশ্ন বাছাই করে যুক্ত করুন।
                  </p>
                </div>
                {isEditable && (
                  <Button
                    asChild
                    className="h-10 px-5 rounded-2xl bg-primary text-white font-bold text-xs shadow-md shadow-primary/20 cursor-pointer gap-1.5 font-headline"
                  >
                    <Link href={`/online-exam/picker/${examId}`}>
                      <Plus className="w-4 h-4" />
                      <span>প্রশ্ন নির্বাচন করুন</span>
                    </Link>
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {questions.map((q, idx) => {
                  const serial = idx + 1

                  return (
                    <div
                      key={q.id}
                      className="rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-background/40 hover:border-primary/30 transition-all overflow-hidden"
                    >
                      <div className="px-5 py-3 border-b border-slate-100 dark:border-white/[0.05] bg-slate-50/70 dark:bg-white/[0.02] flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <span className="min-w-7 h-7 px-2 rounded-lg bg-primary/10 text-primary font-bold font-headline text-xs flex items-center justify-center">
                            #{toBengaliDigits(serial)}
                          </span>
                          <Badge
                            variant="outline"
                            className="text-xs font-bold font-headline px-2.5 py-0.5 rounded-lg bg-card border-border/60 text-muted-foreground"
                          >
                            {toBengaliDigits(q.marks)} নম্বর
                          </Badge>
                        </div>

                        {isEditable && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              onRequestDeleteQuestion({ id: q.id, serial })
                            }
                            disabled={isMutating || questions.length <= 1}
                            className="h-8 px-3 text-rose-600 dark:text-rose-400 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl text-xs font-bold gap-1.5 cursor-pointer font-headline"
                            title={
                              questions.length <= 1
                                ? "কমপক্ষে ১টি প্রশ্ন থাকা আবশ্যক"
                                : "পরীক্ষা থেকে প্রশ্নটি বাদ দিন"
                            }
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>বাদ দিন</span>
                          </Button>
                        )}
                      </div>

                      <div className="p-5">
                        <ExamQuestionBody question={q} />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Live Monitor */}
        {tab === "monitor" && (
          <div>
            {loadingMonitor ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-12 w-full bg-muted/60 rounded-xl animate-pulse"
                  />
                ))}
              </div>
            ) : !monitorData?.attempts.length ? (
              <div className="py-20 flex flex-col items-center justify-center text-center space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-primary/10 border border-indigo-100 dark:border-primary/20 flex items-center justify-center text-primary">
                  <ShieldAlert className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold font-headline text-foreground">
                  এখনও কোনো অংশগ্রহণকারী নেই
                </h3>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto font-body">
                  শিক্ষার্থীরা পরীক্ষা শুরু করলে এখানে তাদের তাৎক্ষণিক অবস্থা ও পর্যবেক্ষণ তথ্য দেখা যাবে।
                </p>
              </div>
            ) : (
              <Table className="w-full text-left">
                <TableHeader className="bg-slate-50/70 dark:bg-card/70 border-b border-slate-200/80 dark:border-white/[0.06]">
                  <TableRow className="border-b border-slate-200/80 dark:border-white/[0.06] hover:bg-transparent">
                    <TableHead className="px-6 py-3.5 font-bold text-xs text-slate-500 dark:text-muted-foreground font-headline">
                      শিক্ষার্থীর নাম
                    </TableHead>
                    <TableHead className="px-6 py-3.5 font-bold text-xs text-slate-500 dark:text-muted-foreground font-headline">
                      পরিচিতি / রোল
                    </TableHead>
                    <TableHead className="px-6 py-3.5 font-bold text-xs text-slate-500 dark:text-muted-foreground font-headline">
                      অবস্থা
                    </TableHead>
                    <TableHead className="px-6 py-3.5 font-bold text-xs text-slate-500 dark:text-muted-foreground font-headline">
                      উত্তর দিয়েছে
                    </TableHead>
                    <TableHead className="px-6 py-3.5 font-bold text-xs text-slate-500 dark:text-muted-foreground font-headline">
                      পর্দা পরিবর্তন
                    </TableHead>
                    <TableHead className="px-6 py-3.5 font-bold text-xs text-slate-500 dark:text-muted-foreground font-headline">
                      মোট নিয়ম ভঙ্গ
                    </TableHead>
                    <TableHead className="px-6 py-3.5 font-bold text-xs text-slate-500 dark:text-muted-foreground font-headline">
                      সাম্প্রতিক আচরণ
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-slate-100 dark:divide-white/[0.04]">
                  {monitorData.attempts.map((a) => (
                    <TableRow
                      key={a.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors border-b border-slate-100 dark:border-white/[0.04]"
                    >
                      <TableCell className="py-4 px-6 font-bold text-sm text-foreground font-headline">
                        {a.studentName}
                      </TableCell>
                      <TableCell className="py-4 px-6 text-muted-foreground font-mono text-xs">
                        {a.studentIdentifier}
                      </TableCell>
                      <TableCell className="py-4 px-6">
                        <Badge
                          variant={
                            a.status === "IN_PROGRESS"
                              ? "default"
                              : a.status === "DISQUALIFIED"
                              ? "destructive"
                              : "secondary"
                          }
                          className="font-headline text-xs rounded-full"
                        >
                          {getAttemptStatusLabel(a.status)}
                        </Badge>
                      </TableCell>
                      <TableCell className="py-4 px-6 font-bold text-xs">
                        {toBengaliDigits(a._count.answers)}টি
                      </TableCell>
                      <TableCell className="py-4 px-6">
                        <Badge
                          variant={
                            a.tabSwitchCount > 0 ? "destructive" : "outline"
                          }
                          className="text-xs rounded-full"
                        >
                          {toBengaliDigits(a.tabSwitchCount)} বার
                        </Badge>
                      </TableCell>
                      <TableCell className="py-4 px-6 font-bold text-xs">
                        {toBengaliDigits(a.violationCount)}
                      </TableCell>
                      <TableCell className="py-4 px-6 text-xs text-muted-foreground font-body">
                        {a.violations.length > 0
                          ? a.violations
                              .slice(0, 3)
                              .map((v) => getViolationTypeLabel(v.type))
                              .join(" • ")
                          : "স্বাভাবিক"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        )}

        {/* Tab 3: Results & Merit List */}
        {tab === "results" && (
          <div className="space-y-6 p-6">
            {resultsData && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-muted/30 rounded-2xl p-4 border border-border/60">
                  <p className="text-xs text-muted-foreground font-body">
                    মোট সম্পন্ন করেছে
                  </p>
                  <p className="text-2xl font-bold font-headline text-foreground mt-1">
                    {toBengaliDigits(resultsData.summary.totalCompleted)} জন
                  </p>
                </div>
                <div className="bg-muted/30 rounded-2xl p-4 border border-border/60">
                  <p className="text-xs text-muted-foreground font-body">
                    গড় নম্বর
                  </p>
                  <p className="text-2xl font-bold font-headline text-foreground mt-1">
                    {toBengaliDigits(resultsData.summary.avgScore)}
                  </p>
                </div>
                <div className="bg-emerald-50/60 dark:bg-emerald-950/30 rounded-2xl p-4 border border-emerald-200/70 dark:border-emerald-800/40">
                  <p className="text-xs text-emerald-700 dark:text-emerald-400 font-body">
                    সর্বোচ্চ নম্বর
                  </p>
                  <p className="text-2xl font-bold font-headline text-emerald-700 dark:text-emerald-300 mt-1">
                    {toBengaliDigits(resultsData.summary.highestScore)}
                  </p>
                </div>
                <div className="bg-indigo-50/60 dark:bg-indigo-950/30 rounded-2xl p-4 border border-indigo-200/70 dark:border-indigo-800/40">
                  <p className="text-xs text-indigo-700 dark:text-indigo-400 font-body">
                    উত্তীর্ণের হার
                  </p>
                  <p className="text-2xl font-bold font-headline text-indigo-700 dark:text-indigo-300 mt-1">
                    {toBengaliDigits(resultsData.summary.passRate)}%
                  </p>
                </div>
              </div>
            )}

            {loadingResults ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-12 w-full bg-muted/60 rounded-xl animate-pulse"
                  />
                ))}
              </div>
            ) : !resultsData?.attempts.length ? (
              <div className="py-16 flex flex-col items-center justify-center text-center space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-primary/10 border border-indigo-100 dark:border-primary/20 flex items-center justify-center text-primary">
                  <Trophy className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold font-headline text-foreground">
                  এখনও কোনো ফলাফল প্রকাশিত হয়নি
                </h3>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto font-body">
                  শিক্ষার্থীরা পরীক্ষা জমা দেওয়ার পর এখানে মেধাতালিকা ও নম্বর বিশ্লেষণ তৈরি হবে।
                </p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/[0.06]">
                <Table className="w-full text-left">
                  <TableHeader className="bg-slate-50/70 dark:bg-card/70 border-b border-slate-200/80 dark:border-white/[0.06]">
                    <TableRow className="border-b border-slate-200/80 dark:border-white/[0.06] hover:bg-transparent">
                      <TableHead className="px-6 py-3.5 font-bold text-xs text-slate-500 dark:text-muted-foreground font-headline">
                        মেধাক্রম
                      </TableHead>
                      <TableHead className="px-6 py-3.5 font-bold text-xs text-slate-500 dark:text-muted-foreground font-headline">
                        শিক্ষার্থীর নাম
                      </TableHead>
                      <TableHead className="px-6 py-3.5 font-bold text-xs text-slate-500 dark:text-muted-foreground font-headline">
                        পরিচিতি / রোল
                      </TableHead>
                      <TableHead className="px-6 py-3.5 font-bold text-xs text-slate-500 dark:text-muted-foreground font-headline">
                        প্রাপ্ত নম্বর
                      </TableHead>
                      <TableHead className="px-6 py-3.5 font-bold text-xs text-slate-500 dark:text-muted-foreground font-headline">
                        সঠিক / ভুল
                      </TableHead>
                      <TableHead className="px-6 py-3.5 font-bold text-xs text-slate-500 dark:text-muted-foreground font-headline">
                        নিয়ম ভঙ্গ
                      </TableHead>
                      <TableHead className="px-6 py-3.5 font-bold text-xs text-slate-500 dark:text-muted-foreground font-headline">
                        ফলাফল
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="divide-y divide-slate-100 dark:divide-white/[0.04]">
                    {resultsData.attempts.map((a) => (
                      <TableRow
                        key={a.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors border-b border-slate-100 dark:border-white/[0.04]"
                      >
                        <TableCell className="py-4 px-6 font-bold font-headline text-primary text-sm">
                          #{toBengaliDigits(a.rank)}
                        </TableCell>
                        <TableCell className="py-4 px-6 font-bold text-sm text-foreground font-headline">
                          {a.studentName}
                        </TableCell>
                        <TableCell className="py-4 px-6 text-muted-foreground font-mono text-xs">
                          {a.studentIdentifier}
                        </TableCell>
                        <TableCell className="py-4 px-6 font-bold font-headline text-sm">
                          {toBengaliDigits(a.score)} /{" "}
                          {toBengaliDigits(resultsData.exam.totalMarks)}
                        </TableCell>
                        <TableCell className="py-4 px-6 text-xs font-bold">
                          <span className="text-emerald-600 dark:text-emerald-400">
                            {toBengaliDigits(a.correctCount)}✓
                          </span>{" "}
                          <span className="text-muted-foreground mx-1">/</span>
                          <span className="text-rose-600 dark:text-rose-400">
                            {toBengaliDigits(a.wrongCount)}✗
                          </span>
                        </TableCell>
                        <TableCell className="py-4 px-6">
                          {a.violationCount > 0 ? (
                            <Badge variant="destructive" className="text-xs rounded-full">
                              {toBengaliDigits(a.violationCount)}
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground font-bold">
                              ০
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="py-4 px-6">
                          <span
                            className={cn(
                              "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold font-headline border",
                              a.passed
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/40"
                                : "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800/40",
                            )}
                          >
                            {a.passed ? "উত্তীর্ণ" : "অনুত্তীর্ণ"}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Settings & Anti-Cheating Rules Overview */}
        {tab === "settings" && examData && (
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5 font-body">
            <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-background/40 p-5 space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-white/[0.05]">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-primary/10 text-primary flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <h3 className="font-bold font-headline text-sm text-foreground">
                  নিরাপত্তা ও নকল প্রতিরোধ ব্যবস্থা
                </h3>
              </div>
              <dl className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">পূর্ণ-পর্দা বাধ্যতামূলক:</dt>
                  <dd className="font-bold text-foreground">
                    {examData.requireFullscreen ? "হ্যাঁ (সক্রিয়)" : "না"}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">সর্বোচ্চ পর্দা পরিবর্তনের সীমা:</dt>
                  <dd className="font-bold text-foreground">
                    {toBengaliDigits(examData.maxTabSwitches)} বার
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">সীমা অতিক্রমে স্বয়ংক্রিয় জমা:</dt>
                  <dd className="font-bold text-foreground">
                    {examData.autoSubmitOnViolation ? "সক্রিয়" : "নিষ্ক্রিয়"}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">লেখা অনুলিপি ও রাইট-ক্লিক রোধ:</dt>
                  <dd className="font-bold text-foreground">
                    {examData.disableCopyPaste ? "হ্যাঁ (সক্রিয়)" : "না"}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">যন্ত্র সীমাবদ্ধতা ও জলছাপ:</dt>
                  <dd className="font-bold text-foreground">
                    {examData.enableDeviceLock ? "একক যন্ত্র" : "উন্মুক্ত"} •{" "}
                    {examData.enableWatermark ? "জলছাপ চালু" : "বন্ধ"}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-background/40 p-5 space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-white/[0.05]">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <Settings2 className="w-4 h-4" />
                </div>
                <h3 className="font-bold font-headline text-sm text-foreground">
                  প্রশ্ন প্রদর্শন ও মূল্যায়ন বিন্যাস
                </h3>
              </div>
              <dl className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">প্রশ্ন প্রদর্শনের ধরন:</dt>
                  <dd className="font-bold text-foreground">
                    {examData.questionDisplayMode === "ALL_AT_ONCE"
                      ? "সব প্রশ্ন একসাথে"
                      : "একটি করে প্রশ্ন"}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">প্রশ্ন ও বিকল্পের ক্রম:</dt>
                  <dd className="font-bold text-foreground">
                    {examData.shuffleQuestions ? "এলোমেলো প্রশ্ন" : "ক্রমিক প্রশ্ন"} •{" "}
                    {examData.shuffleOptions ? "এলোমেলো বিকল্প" : "ক্রমিক বিকল্প"}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">সর্বোচ্চ অংশগ্রহণের সুযোগ:</dt>
                  <dd className="font-bold text-foreground">
                    {toBengaliDigits(examData.maxAttempts)} বার
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">তাৎক্ষণিক ফলাফল ও সঠিক উত্তর:</dt>
                  <dd className="font-bold text-foreground">
                    {examData.showResultImmediately ? "তাৎক্ষণিক দেখাবে" : "অপেক্ষমাণ"} •{" "}
                    {examData.showCorrectAnswers ? "সঠিক উত্তর দেখাবে" : "লুকানো"}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">সবার জন্য উন্মুক্ত মেধাতালিকা:</dt>
                  <dd className="font-bold text-foreground">
                    {examData.showLeaderboard ? "চালু" : "বন্ধ"}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
