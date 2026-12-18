"use client"

import { useEffect, useRef, useState } from "react"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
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
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui/components/sheet"
import { cn } from "@workspace/ui/lib/utils"
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  HelpCircle,
  LayoutGrid,
  Loader2,
  Lock,
  Maximize2,
  RefreshCw,
  Send,
  ShieldAlert,
} from "lucide-react"
import { ExamQuestionCard } from "./exam-question-card"
import {
  type AttemptSession,
  type FontScale,
  type PaletteFilter,
  type SyncStatus,
  formatSecondsBn,
  getTimerProgressPct,
  toBengaliDigits,
} from "./exam-runner-shared"

interface ActiveExamWorkspaceProps {
  session: AttemptSession
  currentIdx: number
  onChangeIdx: (idx: number) => void
  answers: Record<string, string | null>
  flagged: Record<string, boolean>
  eliminatedOptions: Record<string, Record<string, boolean>>
  fontScale: FontScale
  syncStatus: SyncStatus
  savingQuestionId: string | null
  remainingSeconds: number
  tabSwitchCount: number
  isFullscreen: boolean
  fullscreenSupported: boolean
  isSubmitting: boolean
  onEnterFullscreen: () => void
  onSelectOption: (questionId: string, optionValue: string) => void
  onClearOption: (questionId: string) => void
  onToggleFlag: (questionId: string) => void
  onToggleEliminateOption: (questionId: string, optionValue: string) => void
  onCycleFontScale: () => void
  onRetrySync?: () => void
  onRequestSubmit: () => void
}

export function ActiveExamWorkspace({
  session,
  currentIdx,
  onChangeIdx,
  answers,
  flagged,
  eliminatedOptions,
  fontScale,
  syncStatus,
  savingQuestionId,
  remainingSeconds,
  tabSwitchCount,
  isFullscreen,
  fullscreenSupported,
  isSubmitting,
  onEnterFullscreen,
  onSelectOption,
  onClearOption,
  onToggleFlag,
  onToggleEliminateOption,
  onCycleFontScale,
  onRetrySync,
  onRequestSubmit,
}: ActiveExamWorkspaceProps) {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [paletteSheetOpen, setPaletteSheetOpen] = useState(false)
  const [paletteFilter, setPaletteFilter] = useState<PaletteFilter>("all")

  const quickStripRefs = useRef<Record<number, HTMLButtonElement | null>>({})

  const totalQ = session.questions.length
  const answeredCount = session.questions.filter((q) =>
    Boolean(answers[q.id]),
  ).length
  const flaggedCount = session.questions.filter((q) =>
    Boolean(flagged[q.id]),
  ).length
  const unansweredCount = Math.max(0, totalQ - answeredCount)
  const progressPercent =
    totalQ > 0 ? Math.min(100, Math.round((answeredCount / totalQ) * 100)) : 0

  const currentQ = session.questions[currentIdx]
  const isCriticalTime = remainingSeconds < 60
  const isWarningTime = remainingSeconds >= 60 && remainingSeconds < 300
  const timerPct = getTimerProgressPct(remainingSeconds, session.exam.durationMinutes)
  const isOneByOne = session.exam.questionDisplayMode === "ONE_BY_ONE"

  // Auto-center active question pill in mobile quick-jump strip
  useEffect(() => {
    if (!isOneByOne) return
    const el = quickStripRefs.current[currentIdx]
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" })
    }
  }, [currentIdx, isOneByOne])

  // Desktop keyboard shortcuts in ONE_BY_ONE mode (1-4 option select, Left/Right nav, F flag)
  useEffect(() => {
    if (!isOneByOne || confirmOpen || paletteSheetOpen || !currentQ) return

    const handleKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return
      }

      const key = e.key.toLowerCase()
      if (key >= "1" && key <= "4") {
        const optIdx = Number(key) - 1
        const opt = currentQ.options[optIdx]
        if (opt !== undefined) {
          e.preventDefault()
          onSelectOption(currentQ.id, opt)
        }
        return
      }

      if (e.key === "ArrowRight") {
        e.preventDefault()
        if (currentIdx < totalQ - 1) {
          onChangeIdx(currentIdx + 1)
        }
        return
      }

      if (e.key === "ArrowLeft" && !session.exam.noBacktracking) {
        e.preventDefault()
        if (currentIdx > 0) {
          onChangeIdx(currentIdx - 1)
        }
        return
      }

      if (key === "f") {
        e.preventDefault()
        onToggleFlag(currentQ.id)
      }
    }

    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [
    isOneByOne,
    confirmOpen,
    paletteSheetOpen,
    currentQ,
    currentIdx,
    totalQ,
    session.exam.noBacktracking,
    onSelectOption,
    onChangeIdx,
    onToggleFlag,
  ])

  const jumpToQuestionByIndex = (idx: number, closeSheet?: boolean) => {
    const q = session.questions[idx]
    if (!q) return
    if (isOneByOne) {
      if (session.exam.noBacktracking && idx < currentIdx) return
      onChangeIdx(idx)
    } else {
      const el = document.getElementById(`exam-q-${q.id}`)
      el?.scrollIntoView({ behavior: "smooth", block: "center" })
    }
    if (closeSheet) setPaletteSheetOpen(false)
  }

  const jumpToFirstByStatus = (status: "unanswered" | "flagged") => {
    const idx = session.questions.findIndex((q, i) => {
      if (isOneByOne && session.exam.noBacktracking && i < currentIdx) {
        return false
      }
      return status === "flagged" ? Boolean(flagged[q.id]) : !answers[q.id]
    })
    if (idx >= 0) {
      setConfirmOpen(false)
      jumpToQuestionByIndex(idx)
    }
  }

  const filteredQuestions = session.questions
    .map((q, idx) => ({ q, idx }))
    .filter(({ q }) => {
      if (paletteFilter === "answered") return Boolean(answers[q.id])
      if (paletteFilter === "unanswered") return !answers[q.id]
      if (paletteFilter === "flagged") return Boolean(flagged[q.id])
      return true
    })

  const renderPaletteBody = (closeSheet?: boolean) => (
    <div className="space-y-4">
      {/* Status Filter Pills */}
      <div className="grid grid-cols-4 gap-1 bg-muted/40 p-1 rounded-xl border border-border/50 text-[11px] font-bold font-headline">
        {[
          { key: "all" as const, label: `সব (${toBengaliDigits(totalQ)})` },
          {
            key: "answered" as const,
            label: `উত্তর (${toBengaliDigits(answeredCount)})`,
          },
          {
            key: "unanswered" as const,
            label: `বাকি (${toBengaliDigits(unansweredCount)})`,
          },
          {
            key: "flagged" as const,
            label: `চিহ্নিত (${toBengaliDigits(flaggedCount)})`,
          },
        ].map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setPaletteFilter(f.key)}
            className={cn(
              "py-1.5 px-1 rounded-lg transition-all cursor-pointer truncate",
              paletteFilter === f.key
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {filteredQuestions.length === 0 ? (
        <div className="py-8 text-center text-xs text-muted-foreground font-body">
          এই বিভাগে কোনো প্রশ্ন নেই।
        </div>
      ) : (
        <div className="grid grid-cols-5 gap-2">
          {filteredQuestions.map(({ q, idx }) => {
            const isAnswered = Boolean(answers[q.id])
            const isFlag = Boolean(flagged[q.id])
            const isCurrent = isOneByOne && idx === currentIdx
            const isLockedBack =
              isOneByOne && session.exam.noBacktracking && idx < currentIdx

            return (
              <button
                key={q.id}
                type="button"
                disabled={isLockedBack}
                onClick={() => jumpToQuestionByIndex(idx, closeSheet)}
                className={cn(
                  "h-9 rounded-xl text-xs font-bold font-headline border transition-all cursor-pointer flex items-center justify-center gap-0.5",
                  isLockedBack && "opacity-40 cursor-not-allowed",
                  isCurrent && "ring-2 ring-primary ring-offset-1",
                  isFlag
                    ? "bg-amber-100 border-amber-400 text-amber-900 dark:bg-amber-950/60 dark:border-amber-700 dark:text-amber-200"
                    : isAnswered
                    ? "bg-emerald-100 border-emerald-400 text-emerald-900 dark:bg-emerald-950/60 dark:border-emerald-700 dark:text-emerald-200"
                    : "bg-background border-border/60 text-foreground hover:bg-muted/60",
                )}
              >
                {isLockedBack && <Lock className="w-2.5 h-2.5 opacity-70" />}
                <span>{toBengaliDigits(q.number)}</span>
              </button>
            )
          })}
        </div>
      )}

      <div className="grid grid-cols-3 gap-2 text-[11px] pt-3 border-t border-border/50 font-body text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-emerald-200 border border-emerald-400 shrink-0" />
          <span>উত্তর ({toBengaliDigits(answeredCount)})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-amber-200 border border-amber-400 shrink-0" />
          <span>চিহ্নিত ({toBengaliDigits(flaggedCount)})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-background border border-border shrink-0" />
          <span>বাকি ({toBengaliDigits(unansweredCount)})</span>
        </div>
      </div>
    </div>
  )

  return (
    <div
      className={cn(
        "flex-1 flex flex-col relative bg-background text-foreground min-h-[100dvh] font-solaiman",
        session.exam.disableCopyPaste && "select-none",
      )}
    >
      {/* Diagonal Screen Watermark */}
      {session.exam.enableWatermark && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-20 overflow-hidden flex flex-wrap items-center justify-center gap-16 opacity-[0.055] select-none"
        >
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={i}
              className="-rotate-24 text-sm font-bold tracking-widest whitespace-nowrap"
            >
              {session.exam.studentName} • {session.exam.studentIdentifier}
              {session.exam.examCode ? ` • ${session.exam.examCode}` : ""}
            </div>
          ))}
        </div>
      )}

      {/* Fullscreen Blocking Overlay */}
      {!isFullscreen && session.exam.requireFullscreen && fullscreenSupported && (
        <div className="fixed inset-0 z-100 bg-background/95 backdrop-blur-md flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-card rounded-2xl border border-destructive/40 shadow-2xl p-6 sm:p-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/40 mx-auto flex items-center justify-center text-rose-600">
              <ShieldAlert className="h-8 w-8" />
            </div>
            <h2 className="text-xl font-bold font-headline text-foreground">
              পূর্ণ-পর্দা (ফুলস্ক্রিন) বাধ্যতামূলক
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground font-body leading-relaxed">
              আপনি পূর্ণ-পর্দা মোড থেকে বের হয়ে গেছেন। এই ঘটনাটি নিয়ম ভঙ্গ হিসেবে নথিভুক্ত হয়েছে। পরীক্ষা চালিয়ে যেতে অনুগ্রহ করে পুনরায় পূর্ণ-পর্দায় ফিরে যান।
            </p>
            <Button
              onClick={onEnterFullscreen}
              className="w-full h-11 rounded-2xl bg-primary text-primary-foreground font-bold font-headline gap-2 cursor-pointer"
            >
              <Maximize2 className="h-4 w-4" />
              <span>পূর্ণ-পর্দায় ফিরে যান</span>
            </Button>
          </div>
        </div>
      )}

      {/* Uncrowded Two-Tier Sticky Top Header (z-40) */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-white/[0.06] bg-white/85 dark:bg-card/90 backdrop-blur-xl shadow-xs">
        {/* Tier 1: Compact Single Row (Fits cleanly down to 360px phones) */}
        <div
          className={cn(
            "mx-auto px-3 sm:px-6 h-[56px] sm:h-[62px] flex items-center justify-between gap-2 sm:gap-4",
            isOneByOne ? "max-w-6xl" : "max-w-3xl",
          )}
        >
          <div className="min-w-0 flex-1">
            <h1 className="font-bold text-xs sm:text-base font-headline text-foreground truncate leading-tight">
              {session.exam.title}
            </h1>
            <div className="flex items-center gap-2 mt-0.5 text-[10px] sm:text-xs text-muted-foreground font-body">
              <span>
                উত্তর:{" "}
                <strong className="text-foreground font-headline tabular-nums">
                  {toBengaliDigits(answeredCount)}/{toBengaliDigits(totalQ)}
                </strong>
              </span>
              <span className="hidden sm:inline opacity-40">•</span>
              <span className="hidden sm:inline">
                বাকি:{" "}
                <strong className="text-foreground font-headline tabular-nums">
                  {toBengaliDigits(unansweredCount)}টি
                </strong>
              </span>
              <span className="opacity-40">•</span>
              {syncStatus === "saving" ? (
                <span className="inline-flex items-center gap-1 text-primary font-semibold">
                  <Loader2 className="w-2.5 h-2.5 animate-spin" />
                  <span>সংরক্ষণ...</span>
                </span>
              ) : syncStatus === "error" ? (
                <button
                  type="button"
                  onClick={onRetrySync}
                  className="inline-flex items-center gap-1 text-rose-600 font-bold underline cursor-pointer"
                >
                  <RefreshCw className="w-2.5 h-2.5" />
                  <span>পুনঃচেষ্টা</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                  <CheckCircle2 className="w-2.5 h-2.5" />
                  <span>সংরক্ষিত</span>
                </span>
              )}
              {session.exam.negativeMarking && (
                <span className="hidden md:inline text-rose-600 dark:text-rose-400 font-semibold">
                  • ভুল: -{toBengaliDigits(session.exam.negativeMarkPerWrong)}
                </span>
              )}
            </div>
          </div>

          {/* Right Controls (Strictly single-line compact pills) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {session.exam.maxTabSwitches > 0 && (
              <Badge
                variant={tabSwitchCount > 0 ? "destructive" : "outline"}
                className="rounded-xl px-2 py-1 text-[11px] sm:text-xs font-bold font-headline gap-1 shrink-0"
                title="পর্দা পরিবর্তনের সতর্কতা"
              >
                <ShieldAlert className="h-3 w-3 shrink-0" />
                <span className="hidden sm:inline">সতর্কতা:</span>
                <span>
                  {toBengaliDigits(tabSwitchCount)}/
                  {toBengaliDigits(session.exam.maxTabSwitches)}
                </span>
              </Badge>
            )}

            <Badge
              variant="outline"
              className={cn(
                "rounded-xl font-mono text-xs sm:text-sm font-bold px-2.5 sm:px-3 py-1 gap-1 border shrink-0 tabular-nums",
                isCriticalTime
                  ? "bg-rose-600 text-white border-rose-600 animate-pulse"
                  : isWarningTime
                  ? "bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-700"
                  : "bg-indigo-50/70 text-primary border-primary/25 dark:bg-primary/10",
              )}
            >
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <span>{formatSecondsBn(remainingSeconds)}</span>
            </Badge>

            <Button
              size="sm"
              onClick={() => setConfirmOpen(true)}
              disabled={isSubmitting}
              className="h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-xl bg-primary hover:bg-primary/95 text-primary-foreground font-bold font-headline text-xs gap-1.5 cursor-pointer shadow-xs shrink-0"
            >
              {isSubmitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span className="hidden xs:inline">জমা দিন</span>
              <span className="xs:hidden">জমা</span>
            </Button>
          </div>
        </div>

        {/* Tier 2: Mobile Quick-Jump Number Strip in ONE_BY_ONE Mode */}
        {isOneByOne && (
          <div className="lg:hidden border-t border-slate-100 dark:border-white/[0.04] bg-muted/20 px-3 py-1.5 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            {session.questions.map((q, idx) => {
              const isAnswered = Boolean(answers[q.id])
              const isFlag = Boolean(flagged[q.id])
              const isCurrent = idx === currentIdx
              const isLockedBack =
                session.exam.noBacktracking && idx < currentIdx

              return (
                <button
                  key={q.id}
                  ref={(el) => {
                    quickStripRefs.current[idx] = el
                  }}
                  type="button"
                  disabled={isLockedBack}
                  onClick={() => jumpToQuestionByIndex(idx)}
                  className={cn(
                    "h-7 min-w-[30px] px-2 rounded-lg text-[11px] font-bold font-headline border transition-all shrink-0 flex items-center justify-center gap-0.5 cursor-pointer",
                    isLockedBack && "opacity-35 cursor-not-allowed",
                    isCurrent
                      ? "bg-primary text-primary-foreground border-primary shadow-xs scale-105"
                      : isFlag
                      ? "bg-amber-100 border-amber-400 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
                      : isAnswered
                      ? "bg-emerald-100 border-emerald-400 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200"
                      : "bg-card border-border/60 text-muted-foreground",
                  )}
                >
                  {isLockedBack && <Lock className="w-2.5 h-2.5" />}
                  <span>{toBengaliDigits(q.number)}</span>
                </button>
              )
            })}
          </div>
        )}

        {/* Slim Progress Indicator */}
        <div className="w-full h-[2.5px] bg-muted/60 overflow-hidden">
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        {/* Smooth Live Timer Progress Bar */}
        <div className="h-1 w-full bg-slate-200/70 dark:bg-white/[0.06] overflow-hidden">
          <div
            className={cn(
              "h-full transition-all duration-1000 ease-linear",
              isCriticalTime
                ? "bg-gradient-to-r from-rose-600 to-rose-400"
                : isWarningTime
                ? "bg-gradient-to-r from-amber-500 to-amber-300"
                : "bg-gradient-to-r from-[#2e268c] via-indigo-500 to-[#12b886]",
            )}
            style={{ width: `${timerPct}%` }}
          />
        </div>
      </header>

      {/* Main Workspace */}
      {session.exam.questionDisplayMode === "ALL_AT_ONCE" ? (
        <div className="flex-1 max-w-3xl w-full mx-auto px-3 sm:px-6 py-5 sm:py-8 pb-24 space-y-5">
          {session.questions.map((q) => (
            <div key={q.id} id={`exam-q-${q.id}`}>
              <ExamQuestionCard
                question={q}
                totalQuestions={totalQ}
                selectedOption={answers[q.id]}
                isFlagged={Boolean(flagged[q.id])}
                isSaving={savingQuestionId === q.id}
                disableCopyPaste={session.exam.disableCopyPaste}
                fontScale={fontScale}
                onCycleFontScale={onCycleFontScale}
                eliminatedMap={eliminatedOptions[q.id]}
                onToggleEliminateOption={(opt) =>
                  onToggleEliminateOption(q.id, opt)
                }
                onSelectOption={(opt) => onSelectOption(q.id, opt)}
                onClearOption={() => onClearOption(q.id)}
                onToggleFlag={() => onToggleFlag(q.id)}
              />
            </div>
          ))}

          {/* Desktop Footer Action Card */}
          <div className="hidden md:block pt-2 pb-6 space-y-3">
            <Button
              size="lg"
              onClick={() => setConfirmOpen(true)}
              disabled={isSubmitting}
              className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#2e268c] via-[#3446c8] to-[#12b886] hover:brightness-110 text-white font-bold font-headline text-sm sm:text-base gap-2 cursor-pointer shadow-lg shadow-indigo-500/20 transition-all active:scale-[0.99]"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span>পরীক্ষা জমা দিন</span>
            </Button>
            <p className="text-center text-xs text-muted-foreground font-body">
              {unansweredCount === 0
                ? "সব প্রশ্নের উত্তর দেওয়া হয়েছে। জমা দিতে প্রস্তুত!"
                : `মোট ${toBengaliDigits(totalQ)}টি প্রশ্নের মধ্যে ${toBengaliDigits(unansweredCount)}টি প্রশ্নের উত্তর এখনো দেওয়া হয়নি।`}
            </p>
          </div>

          {/* Mobile Floating Summary Dock in ALL_AT_ONCE mode */}
          <div className="md:hidden fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] left-3 right-3 z-40 bg-card/95 backdrop-blur-xl border border-slate-200/80 dark:border-white/[0.08] shadow-2xl rounded-2xl p-2 flex items-center justify-between gap-2">
            <Sheet open={paletteSheetOpen} onOpenChange={setPaletteSheetOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 px-3 rounded-xl font-bold font-headline text-xs gap-1.5 border-primary/30 text-primary bg-primary/[0.05] flex-1"
                >
                  <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    প্রশ্ন তালিকা ({toBengaliDigits(answeredCount)}/
                    {toBengaliDigits(totalQ)})
                  </span>
                </Button>
              </SheetTrigger>
              <SheetContent
                side="bottom"
                className="rounded-t-3xl p-5 bg-card font-solaiman max-h-[82vh] overflow-y-auto"
              >
                <SheetHeader className="pb-3 border-b border-border/50 mb-4 text-left">
                  <SheetTitle className="text-base font-bold font-headline">
                    প্রশ্ন তালিকা ({toBengaliDigits(answeredCount)}/
                    {toBengaliDigits(totalQ)})
                  </SheetTitle>
                </SheetHeader>
                {renderPaletteBody(true)}
              </SheetContent>
            </Sheet>

            <Button
              type="button"
              onClick={() => setConfirmOpen(true)}
              disabled={isSubmitting}
              className="h-10 px-5 rounded-xl bg-primary text-primary-foreground font-bold font-headline text-xs gap-1.5 shrink-0 shadow-xs"
            >
              <Send className="w-3.5 h-3.5" />
              <span>জমা দিন</span>
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex-1 max-w-6xl w-full mx-auto p-3 sm:p-6 pb-24 lg:pb-8 grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          {/* Active Question Card */}
          <div className="lg:col-span-3 space-y-3">
            {currentQ && (
              <ExamQuestionCard
                question={currentQ}
                totalQuestions={totalQ}
                selectedOption={answers[currentQ.id]}
                isFlagged={Boolean(flagged[currentQ.id])}
                isSaving={savingQuestionId === currentQ.id}
                disableCopyPaste={session.exam.disableCopyPaste}
                fontScale={fontScale}
                onCycleFontScale={onCycleFontScale}
                eliminatedMap={eliminatedOptions[currentQ.id]}
                onToggleEliminateOption={(opt) =>
                  onToggleEliminateOption(currentQ.id, opt)
                }
                onSelectOption={(opt) => onSelectOption(currentQ.id, opt)}
                onClearOption={() => onClearOption(currentQ.id)}
                onToggleFlag={() => onToggleFlag(currentQ.id)}
                onSwipeNext={() => {
                  if (currentIdx < totalQ - 1) onChangeIdx(currentIdx + 1)
                }}
                onSwipePrev={() => {
                  if (!session.exam.noBacktracking && currentIdx > 0) {
                    onChangeIdx(currentIdx - 1)
                  }
                }}
                footer={
                  <div className="hidden lg:flex items-center justify-between pt-4 mt-2 border-t border-slate-100 dark:border-white/[0.06]">
                    {!session.exam.noBacktracking ? (
                      <Button
                        type="button"
                        variant="outline"
                        disabled={currentIdx === 0}
                        onClick={() => onChangeIdx(Math.max(0, currentIdx - 1))}
                        className="h-10 px-4 rounded-xl font-bold font-headline text-xs gap-1.5 cursor-pointer"
                      >
                        <ChevronLeft className="h-4 w-4" />
                        <span>পূর্ববর্তী প্রশ্ন</span>
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground font-body flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5" />
                        <span>পূর্ববর্তী প্রশ্নে ফিরে যাওয়া অনুমোদিত নয়</span>
                      </span>
                    )}

                    {currentIdx < totalQ - 1 ? (
                      <Button
                        type="button"
                        onClick={() =>
                          onChangeIdx(Math.min(totalQ - 1, currentIdx + 1))
                        }
                        className="h-10 px-5 rounded-xl bg-primary text-primary-foreground font-bold font-headline text-xs gap-1.5 cursor-pointer"
                      >
                        <span>পরবর্তী প্রশ্ন</span>
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        onClick={() => setConfirmOpen(true)}
                        disabled={isSubmitting}
                        className="h-10 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold font-headline text-xs gap-1.5 cursor-pointer"
                      >
                        <Send className="h-4 w-4" />
                        <span>পরীক্ষা জমা দিন</span>
                      </Button>
                    )}
                  </div>
                }
              />
            )}

            {/* Subtle Desktop Keyboard Hint */}
            <p className="hidden lg:block text-[11px] text-muted-foreground text-center font-body">
              দ্রুত কী-বোর্ড ব্যবহার: ১–৪ উত্তর নির্বাচন •{" "}
              {!session.exam.noBacktracking ? "← / → প্রশ্ন পরিবর্তন" : "→ পরবর্তী প্রশ্ন"} • F চিহ্নিত করুন
            </p>
          </div>

          {/* Desktop Right Sticky Filterable Question Palette */}
          <aside className="hidden lg:block sticky top-20 space-y-4">
            <div className="bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.06] shadow-xs p-5 space-y-4">
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-white/[0.06]">
                <h2 className="text-sm font-bold font-headline text-foreground">
                  প্রশ্ন তালিকা
                </h2>
                <span className="text-xs font-bold text-primary font-headline">
                  {toBengaliDigits(answeredCount)}/{toBengaliDigits(totalQ)}
                </span>
              </div>

              {renderPaletteBody()}

              <Button
                type="button"
                onClick={() => setConfirmOpen(true)}
                disabled={isSubmitting}
                className="w-full h-10 rounded-xl bg-primary text-primary-foreground font-bold font-headline text-xs gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>পরীক্ষা জমা দিন</span>
              </Button>
            </div>
          </aside>

          {/* Mobile Sticky Bottom Navigation Dock */}
          <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-card/95 backdrop-blur-xl border-t border-slate-200/80 dark:border-white/[0.08] px-3 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))] flex items-center justify-between gap-2 shadow-2xl">
            <Button
              type="button"
              variant="outline"
              disabled={session.exam.noBacktracking || currentIdx === 0}
              onClick={() => onChangeIdx(Math.max(0, currentIdx - 1))}
              className="h-10 px-3 rounded-xl font-bold font-headline text-xs gap-1 shrink-0"
              title={
                session.exam.noBacktracking
                  ? "পূর্ববর্তী প্রশ্নে যাওয়া বন্ধ"
                  : "পূর্ববর্তী প্রশ্ন"
              }
            >
              {session.exam.noBacktracking ? (
                <Lock className="w-3.5 h-3.5" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
              <span className="hidden xs:inline">পূর্ববর্তী</span>
            </Button>

            <Sheet open={paletteSheetOpen} onOpenChange={setPaletteSheetOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 px-3 rounded-xl font-bold font-headline text-xs gap-1.5 border-primary/30 text-primary bg-primary/[0.05] flex-1 max-w-[170px]"
                >
                  <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {toBengaliDigits(currentIdx + 1)} / {toBengaliDigits(totalQ)}
                  </span>
                </Button>
              </SheetTrigger>
              <SheetContent
                side="bottom"
                className="rounded-t-3xl p-5 bg-card font-solaiman max-h-[82vh] overflow-y-auto"
              >
                <SheetHeader className="pb-3 border-b border-border/50 mb-4 text-left">
                  <SheetTitle className="text-base font-bold font-headline">
                    প্রশ্ন তালিকা ({toBengaliDigits(answeredCount)}/
                    {toBengaliDigits(totalQ)})
                  </SheetTitle>
                </SheetHeader>
                {renderPaletteBody(true)}
              </SheetContent>
            </Sheet>

            {currentIdx < totalQ - 1 ? (
              <Button
                type="button"
                onClick={() => onChangeIdx(Math.min(totalQ - 1, currentIdx + 1))}
                className="h-10 px-4 rounded-xl bg-primary text-primary-foreground font-bold font-headline text-xs gap-1 shrink-0"
              >
                <span>পরবর্তী</span>
                <ChevronRight className="w-4 h-4" />
              </Button>
            ) : (
              <Button
                type="button"
                onClick={() => setConfirmOpen(true)}
                disabled={isSubmitting}
                className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold font-headline text-xs gap-1 shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>জমা দিন</span>
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Actionable Submit Confirmation Dialog */}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className="font-solaiman max-w-md rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold font-headline flex items-center gap-2 text-foreground">
              <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
              পরীক্ষা জমা দেওয়ার নিশ্চিতকরণ
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3 pt-2 text-xs text-muted-foreground font-body">
                {/* 3 Clickable Summary Chips */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/40 text-center">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mx-auto mb-1" />
                    <div className="text-base font-bold font-headline text-emerald-700 dark:text-emerald-300">
                      {toBengaliDigits(answeredCount)}টি
                    </div>
                    <div className="text-[10px] text-emerald-700/80 dark:text-emerald-400">
                      উত্তর দিয়েছেন
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={flaggedCount === 0}
                    onClick={() => jumpToFirstByStatus("flagged")}
                    className={cn(
                      "p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/40 text-center transition-all",
                      flaggedCount > 0 &&
                        "cursor-pointer hover:ring-2 hover:ring-amber-400/50",
                    )}
                  >
                    <Flag className="w-4 h-4 text-amber-600 mx-auto mb-1" />
                    <div className="text-base font-bold font-headline text-amber-700 dark:text-amber-300">
                      {toBengaliDigits(flaggedCount)}টি
                    </div>
                    <div className="text-[10px] text-amber-700/80 dark:text-amber-400 underline decoration-dotted">
                      {flaggedCount > 0 ? "চিহ্নিত দেখুন" : "চিহ্নিত"}
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={unansweredCount === 0}
                    onClick={() => jumpToFirstByStatus("unanswered")}
                    className={cn(
                      "p-2.5 rounded-xl bg-muted/50 border border-border/60 text-center transition-all",
                      unansweredCount > 0 &&
                        "cursor-pointer hover:ring-2 hover:ring-primary/40",
                    )}
                  >
                    <HelpCircle className="w-4 h-4 text-muted-foreground mx-auto mb-1" />
                    <div className="text-base font-bold font-headline text-foreground">
                      {toBengaliDigits(unansweredCount)}টি
                    </div>
                    <div className="text-[10px] text-muted-foreground underline decoration-dotted">
                      {unansweredCount > 0 ? "বাকি দেখুন" : "বাকি নেই"}
                    </div>
                  </button>
                </div>

                <p className="leading-relaxed">
                  একবার জমা দিলে আর কোনো উত্তর পরিবর্তন করা যাবে না। আপনি কি নিশ্চিতভাবে পরীক্ষাটি জমা দিতে চান?
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-2">
            <AlertDialogCancel
              disabled={isSubmitting}
              className="h-9 rounded-xl text-xs font-semibold cursor-pointer font-headline"
            >
              ফিরে যান
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isSubmitting}
              onClick={() => {
                setConfirmOpen(false)
                onRequestSubmit()
              }}
              className="h-9 rounded-xl text-xs font-bold bg-primary hover:bg-primary/95 text-primary-foreground cursor-pointer font-headline gap-1.5"
            >
              {isSubmitting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span>হ্যাঁ, জমা দিন</span>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
