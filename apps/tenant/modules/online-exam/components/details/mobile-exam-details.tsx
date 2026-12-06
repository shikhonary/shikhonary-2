"use client"

import Link from "next/link"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import { cn } from "@workspace/ui/lib/utils"
import {
  ArrowLeft,
  Copy,
  Download,
  Edit3,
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
import { ExamQuestionBody } from "./exam-question-body"
import type {
  ExamDetailData,
  ExamResultsPayload,
  MonitorAttemptItem,
} from "./desktop-exam-details"

interface MobileExamDetailsProps {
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

function StatPill({
  label,
  value,
  accent,
  className,
}: {
  label: string
  value: string
  accent?: boolean
  className?: string
}) {
  return (
    <div
      className={cn(
        "w-full min-w-0 flex flex-col items-center justify-center px-2 py-2 rounded-xl bg-card border shadow-2xs text-center",
        accent
          ? "border-primary/25 bg-primary/[0.06]"
          : "border-slate-200/80 dark:border-white/[0.06]",
        className,
      )}
    >
      <p
        className={cn(
          "text-xs sm:text-sm font-bold font-headline truncate max-w-full",
          accent ? "text-primary" : "text-foreground",
        )}
      >
        {value}
      </p>
      <p className="text-[10px] text-muted-foreground font-medium mt-0.5 font-body truncate max-w-full">
        {label}
      </p>
    </div>
  )
}

export function MobileExamDetails({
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
}: MobileExamDetailsProps) {
  const questions = examData?.questions ?? []
  const attemptsCount = examData?._count.attempts ?? monitorData?.attempts.length ?? 0

  return (
    <div className="md:hidden bg-background text-foreground min-h-screen flex flex-col pb-24 font-solaiman -m-4 sm:-m-6 w-[calc(100%+2rem)] sm:w-[calc(100%+3rem)]">
      {/* Sticky Header */}
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-xl border-b border-border/50 shadow-2xs">
        <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-2.5">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <Link
              href="/online-exam"
              className="w-9 h-9 rounded-full bg-muted/60 border border-border/50 flex items-center justify-center text-muted-foreground hover:text-foreground shrink-0 active:scale-95 transition-transform"
              title="অনলাইন পরীক্ষা তালিকা"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                {loadingExam ? (
                  <div className="h-4 w-32 bg-muted rounded animate-pulse" />
                ) : (
                  <h1 className="text-[15px] font-bold font-headline text-foreground leading-tight truncate">
                    {examData?.title ?? "পরীক্ষা বিস্তারিত"}
                  </h1>
                )}
              </div>
              <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-muted-foreground font-mono truncate">
                {examData?.examCode && <span>{examData.examCode}</span>}
                {examData?.className && <span>• {examData.className}</span>}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={onCopyLink}
              disabled={!examData}
              className="w-9 h-9 rounded-xl border-border/60 bg-card text-foreground shrink-0 cursor-pointer"
              title="লিংক কপি করুন"
            >
              <Copy className="w-4 h-4 text-primary" />
            </Button>

            {isEditable && (
              <Button
                asChild
                size="sm"
                className="h-9 px-3 rounded-xl bg-primary text-white font-bold text-xs shadow-xs cursor-pointer gap-1 font-headline"
              >
                <Link href={`/online-exam/picker/${examId}`}>
                  <ListChecks className="w-3.5 h-3.5" />
                  <span>বাছাই</span>
                </Link>
              </Button>
            )}
          </div>
        </div>

        {/* Status & Publish Quick Strip */}
        {examData && (
          <div className="px-4 pb-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              {getExamStatusBadge(examData.status)}
              {examData.passcode && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/40">
                  <Lock className="w-2.5 h-2.5" />
                  {examData.passcode}
                </span>
              )}
            </div>

            {examData.status === "DRAFT" && (
              <Button
                type="button"
                size="sm"
                disabled={isMutating || questions.length === 0}
                onClick={onPublish}
                className="h-7 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold gap-1 font-headline cursor-pointer"
              >
                <Play className="w-3 h-3" />
                <span>প্রকাশ করুন</span>
              </Button>
            )}
            {examData.status === "LIVE" && (
              <Button
                type="button"
                size="sm"
                variant="destructive"
                disabled={isMutating}
                onClick={onEnd}
                className="h-7 px-2.5 rounded-lg text-[11px] font-bold gap-1 font-headline cursor-pointer"
              >
                <StopCircle className="w-3 h-3" />
                <span>পরীক্ষা শেষ করুন</span>
              </Button>
            )}
          </div>
        )}

        {/* Responsive Tab Pills */}
        <div className="grid grid-cols-4 gap-1 px-3 pb-2.5">
          {[
            {
              key: "questions" as const,
              label: `প্রশ্ন (${toBengaliDigits(questions.length)})`,
              icon: HelpCircle,
            },
            {
              key: "monitor" as const,
              label: "পর্যবেক্ষণ",
              icon: Users,
            },
            {
              key: "results" as const,
              label: "ফলাফল",
              icon: Trophy,
            },
            {
              key: "settings" as const,
              label: "নিয়মাবলি",
              icon: Settings2,
            },
          ].map((item) => {
            const Icon = item.icon
            const active = tab === item.key
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onTabChange(item.key)}
                className={cn(
                  "min-w-0 inline-flex items-center justify-center gap-1 px-1.5 py-1.5 rounded-full text-[11px] font-bold font-headline border transition-all cursor-pointer",
                  active
                    ? "bg-primary text-white border-primary shadow-xs"
                    : "bg-card text-muted-foreground border-border/60 hover:text-foreground",
                )}
              >
                <Icon className="w-3 h-3 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            )
          })}
        </div>
      </header>

      {/* Mobile Responsive Stats Cards */}
      <div className="grid grid-cols-6 sm:grid-cols-5 gap-1.5 px-4 pt-3.5">
        <StatPill
          label="মোট প্রশ্ন"
          value={`${toBengaliDigits(questions.length)}টি`}
          accent
          className="col-span-2 sm:col-span-1"
        />
        <StatPill
          label="পূর্ণমান"
          value={`${toBengaliDigits(examData?.totalMarks ?? 0)}`}
          className="col-span-2 sm:col-span-1"
        />
        <StatPill
          label="পাস নম্বর"
          value={`${toBengaliDigits(examData?.passMarks ?? 0)}`}
          className="col-span-2 sm:col-span-1"
        />
        <StatPill
          label="সময়"
          value={formatDurationBn(examData?.durationMinutes ?? 0)}
          className="col-span-3 sm:col-span-1"
        />
        <StatPill
          label="অংশগ্রহণ"
          value={`${toBengaliDigits(attemptsCount)} জন`}
          className="col-span-3 sm:col-span-1"
        />
      </div>

      {/* Main Mobile Stream */}
      <main className="flex-grow px-4 pt-4 space-y-3">
        {/* Questions Tab */}
        {tab === "questions" && (
          <>
            {isEditable ? (
              <Button
                asChild
                variant="outline"
                className="w-full h-9 rounded-xl border-primary/30 text-primary bg-primary/[0.04] hover:bg-primary/10 font-bold text-xs gap-1.5 font-headline"
              >
                <Link href={`/online-exam/picker/${examId}`}>
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>প্রশ্ন পরিবর্তন / নতুন যোগ করুন</span>
                </Link>
              </Button>
            ) : (
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/40 flex items-center gap-2 text-xs text-amber-800 dark:text-amber-300">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>পরীক্ষা চলমান বা শেষ হওয়ায় প্রশ্ন পরিবর্তন বন্ধ</span>
              </div>
            )}

            {loadingExam ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="bg-card rounded-xl border border-slate-200/80 dark:border-white/[0.06] overflow-hidden flex animate-pulse"
                  >
                    <div className="w-[3px] bg-muted" />
                    <div className="flex-1 p-4 space-y-2.5">
                      <div className="h-4 w-24 bg-muted rounded" />
                      <div className="h-4 w-full bg-muted rounded" />
                      <div className="h-9 w-full bg-muted rounded-lg" />
                    </div>
                  </div>
                ))}
              </div>
            ) : questions.length === 0 ? (
              <div className="py-14 flex flex-col items-center justify-center text-center px-4 bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.06]">
                <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center text-muted-foreground mb-3">
                  <HelpCircle className="w-7 h-7" />
                </div>
                <p className="text-sm font-bold text-foreground mb-1 font-headline">
                  কোনো প্রশ্ন যোগ করা নেই
                </p>
                <p className="text-xs text-muted-foreground mb-4 font-body">
                  প্রশ্নব্যাংক থেকে এই পরীক্ষার জন্য বহুনির্বাচনি প্রশ্ন বাছাই করুন।
                </p>
                {isEditable && (
                  <Button
                    asChild
                    size="sm"
                    className="h-9 px-4 rounded-xl bg-primary text-white font-bold text-xs gap-1.5 font-headline"
                  >
                    <Link href={`/online-exam/picker/${examId}`}>
                      <Plus className="w-4 h-4" />
                      <span>প্রশ্ন নির্বাচন করুন</span>
                    </Link>
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {questions.map((q, idx) => {
                  const serial = idx + 1
                  return (
                    <div
                      key={q.id}
                      className="bg-card rounded-xl border border-slate-200/80 dark:border-white/[0.06] overflow-hidden shadow-2xs flex"
                    >
                      {/* Left 3px Accent Bar */}
                      <div className="w-[3px] flex-shrink-0 bg-primary" />

                      <div className="flex-1 p-3.5 space-y-3 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary font-bold font-headline text-xs">
                            #{toBengaliDigits(serial)}
                          </span>
                          <Badge
                            variant="outline"
                            className="text-[11px] font-bold font-headline bg-muted/40 border-border/60"
                          >
                            {toBengaliDigits(q.marks)} নম্বর
                          </Badge>
                        </div>

                        <ExamQuestionBody question={q} compact />

                        {isEditable && (
                          <div className="pt-1 border-t border-slate-100 dark:border-white/[0.05]">
                            <Button
                              type="button"
                              variant="ghost"
                              disabled={isMutating || questions.length <= 1}
                              onClick={() =>
                                onRequestDeleteQuestion({ id: q.id, serial })
                              }
                              className="w-full h-9 rounded-lg text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 gap-1.5 cursor-pointer font-headline"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>প্রশ্নটি বাদ দিন</span>
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </>
        )}

        {/* Monitor Tab */}
        {tab === "monitor" && (
          <>
            <Button
              type="button"
              variant="outline"
              onClick={onRefreshMonitor}
              className="w-full h-9 rounded-xl border-border/60 bg-card text-foreground font-bold text-xs gap-1.5 font-headline"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>পর্যবেক্ষণ তথ্য হালনাগাদ করুন</span>
            </Button>

            {loadingMonitor ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-24 bg-card rounded-xl border border-slate-200/80 dark:border-white/[0.06] animate-pulse"
                  />
                ))}
              </div>
            ) : !monitorData?.attempts.length ? (
              <div className="py-14 flex flex-col items-center justify-center text-center px-4 bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.06]">
                <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center text-muted-foreground mb-3">
                  <ShieldAlert className="w-7 h-7" />
                </div>
                <p className="text-sm font-bold text-foreground mb-1 font-headline">
                  এখনও কেউ পরীক্ষা শুরু করেনি
                </p>
                <p className="text-xs text-muted-foreground font-body">
                  শিক্ষার্থীরা অংশগ্রহণ করলে এখানে তাৎক্ষণিক তথ্য দেখা যাবে।
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {monitorData.attempts.map((a) => (
                  <div
                    key={a.id}
                    className="bg-card rounded-xl border border-slate-200/80 dark:border-white/[0.06] overflow-hidden shadow-2xs flex"
                  >
                    <div
                      className={cn(
                        "w-[3px] flex-shrink-0",
                        a.status === "DISQUALIFIED"
                          ? "bg-destructive"
                          : a.status === "IN_PROGRESS"
                          ? "bg-emerald-500"
                          : "bg-primary",
                      )}
                    />
                    <div className="flex-1 p-3.5 space-y-2 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-foreground font-headline truncate">
                            {a.studentName}
                          </h3>
                          <p className="text-[11px] text-muted-foreground font-mono">
                            {a.studentIdentifier}
                          </p>
                        </div>
                        <Badge
                          variant={
                            a.status === "IN_PROGRESS"
                              ? "default"
                              : a.status === "DISQUALIFIED"
                              ? "destructive"
                              : "secondary"
                          }
                          className="text-[10px] font-headline rounded-full shrink-0"
                        >
                          {getAttemptStatusLabel(a.status)}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] font-body">
                        <div className="p-2 rounded-lg bg-muted/40 text-center">
                          <span className="text-muted-foreground block">উত্তর</span>
                          <strong className="text-foreground font-headline">
                            {toBengaliDigits(a._count.answers)}টি
                          </strong>
                        </div>
                        <div className="p-2 rounded-lg bg-muted/40 text-center">
                          <span className="text-muted-foreground block">পর্দা ত্যাগ</span>
                          <strong
                            className={cn(
                              "font-headline",
                              a.tabSwitchCount > 0
                                ? "text-rose-600"
                                : "text-foreground",
                            )}
                          >
                            {toBengaliDigits(a.tabSwitchCount)} বার
                          </strong>
                        </div>
                        <div className="p-2 rounded-lg bg-muted/40 text-center">
                          <span className="text-muted-foreground block">নিয়ম ভঙ্গ</span>
                          <strong className="text-foreground font-headline">
                            {toBengaliDigits(a.violationCount)}
                          </strong>
                        </div>
                      </div>

                      {a.violations.length > 0 && (
                        <p className="text-[11px] text-rose-600 dark:text-rose-400 font-body truncate pt-0.5">
                          সাম্প্রতিক:{" "}
                          {a.violations
                            .slice(0, 2)
                            .map((v) => getViolationTypeLabel(v.type))
                            .join(" • ")}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* Results Tab */}
        {tab === "results" && (
          <>
            {resultsData && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pb-1">
                <StatPill
                  label="সম্পন্ন"
                  value={`${toBengaliDigits(resultsData.summary.totalCompleted)} জন`}
                />
                <StatPill
                  label="গড় নম্বর"
                  value={toBengaliDigits(resultsData.summary.avgScore)}
                />
                <StatPill
                  label="সর্বোচ্চ"
                  value={toBengaliDigits(resultsData.summary.highestScore)}
                  accent
                />
                <StatPill
                  label="উত্তীর্ণের হার"
                  value={`${toBengaliDigits(resultsData.summary.passRate)}%`}
                />
              </div>
            )}

            <Button
              type="button"
              variant="outline"
              onClick={onExportCsv}
              disabled={!resultsData?.attempts.length}
              className="w-full h-9 rounded-xl border-border/60 bg-card text-foreground font-bold text-xs gap-1.5 font-headline"
            >
              <Download className="w-3.5 h-3.5" />
              <span>ফলাফল ডাউনলোড করুন</span>
            </Button>

            {loadingResults ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-24 bg-card rounded-xl border border-slate-200/80 dark:border-white/[0.06] animate-pulse"
                  />
                ))}
              </div>
            ) : !resultsData?.attempts.length ? (
              <div className="py-14 flex flex-col items-center justify-center text-center px-4 bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.06]">
                <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center text-muted-foreground mb-3">
                  <Trophy className="w-7 h-7" />
                </div>
                <p className="text-sm font-bold text-foreground mb-1 font-headline">
                  কোনো ফলাফল পাওয়া যায়নি
                </p>
                <p className="text-xs text-muted-foreground font-body">
                  শিক্ষার্থীরা পরীক্ষা জমা দিলে মেধাতালিকা তৈরি হবে।
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {resultsData.attempts.map((a) => (
                  <div
                    key={a.id}
                    className="bg-card rounded-xl border border-slate-200/80 dark:border-white/[0.06] overflow-hidden shadow-2xs flex"
                  >
                    <div
                      className={cn(
                        "w-[3px] flex-shrink-0",
                        a.passed ? "bg-emerald-500" : "bg-destructive",
                      )}
                    />
                    <div className="flex-1 p-3.5 space-y-2 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-extrabold font-headline text-primary">
                              #{toBengaliDigits(a.rank)}
                            </span>
                            <h3 className="text-sm font-bold text-foreground font-headline truncate">
                              {a.studentName}
                            </h3>
                          </div>
                          <p className="text-[11px] text-muted-foreground font-mono">
                            {a.studentIdentifier}
                          </p>
                        </div>
                        <span
                          className={cn(
                            "px-2 py-0.5 rounded-full text-[10px] font-bold font-headline border shrink-0",
                            a.passed
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/40"
                              : "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800/40",
                          )}
                        >
                          {a.passed ? "উত্তীর্ণ" : "অনুত্তীর্ণ"}
                        </span>
                      </div>

                      <div className="flex items-center justify-between pt-1.5 border-t border-slate-100 dark:border-white/[0.05] text-xs font-body">
                        <span className="font-bold font-headline text-foreground">
                          নম্বর: {toBengaliDigits(a.score)} /{" "}
                          {toBengaliDigits(resultsData.exam.totalMarks)}
                        </span>
                        <span className="font-semibold">
                          <span className="text-emerald-600">
                            {toBengaliDigits(a.correctCount)}✓
                          </span>{" "}
                          /{" "}
                          <span className="text-rose-600">
                            {toBengaliDigits(a.wrongCount)}✗
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* Settings Tab */}
        {tab === "settings" && examData && (
          <div className="space-y-3">
            <div className="bg-card rounded-xl border border-slate-200/80 dark:border-white/[0.06] overflow-hidden flex">
              <div className="w-[3px] flex-shrink-0 bg-primary" />
              <div className="flex-1 p-4 space-y-2.5 text-xs font-body">
                <div className="flex items-center gap-2 font-bold font-headline text-sm text-foreground pb-1.5 border-b border-border/50">
                  <ShieldCheck className="w-4 h-4 text-primary" />
                  <span>নিরাপত্তা ও নকল প্রতিরোধ</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">পূর্ণ-পর্দা বাধ্যতামূলক:</span>
                  <span className="font-bold">
                    {examData.requireFullscreen ? "বাধ্যতামূলক" : "সাধারণ"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">সর্বোচ্চ পর্দা পরিবর্তন:</span>
                  <span className="font-bold">
                    {toBengaliDigits(examData.maxTabSwitches)} বার
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">স্বয়ংক্রিয় জমা:</span>
                  <span className="font-bold">
                    {examData.autoSubmitOnViolation ? "চালু" : "বন্ধ"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">অনুলিপি প্রতিরোধ:</span>
                  <span className="font-bold">
                    {examData.disableCopyPaste ? "চালু" : "বন্ধ"}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-card rounded-xl border border-slate-200/80 dark:border-white/[0.06] overflow-hidden flex">
              <div className="w-[3px] flex-shrink-0 bg-emerald-500" />
              <div className="flex-1 p-4 space-y-2.5 text-xs font-body">
                <div className="flex items-center gap-2 font-bold font-headline text-sm text-foreground pb-1.5 border-b border-border/50">
                  <Settings2 className="w-4 h-4 text-emerald-600" />
                  <span>পরীক্ষার নিয়মাবলি</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">প্রদর্শন ধরন:</span>
                  <span className="font-bold">
                    {examData.questionDisplayMode === "ALL_AT_ONCE"
                      ? "সব প্রশ্ন একসাথে"
                      : "একটি করে"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">প্রশ্ন ও বিকল্পের ক্রম:</span>
                  <span className="font-bold">
                    {examData.shuffleQuestions ? "এলোমেলো" : "ক্রমিক"} •{" "}
                    {examData.shuffleOptions ? "এলোমেলো বিকল্প" : "ক্রমিক বিকল্প"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">সর্বোচ্চ সুযোগ:</span>
                  <span className="font-bold">
                    {toBengaliDigits(examData.maxAttempts)} বার
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">ফলাফল ও উত্তর:</span>
                  <span className="font-bold">
                    {examData.showResultImmediately ? "তাৎক্ষণিক" : "অপেক্ষমাণ"} •{" "}
                    {examData.showCorrectAnswers ? "উত্তর দেখাবে" : "লুকানো"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
