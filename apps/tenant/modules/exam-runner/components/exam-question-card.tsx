"use client"

import { useRef, useState } from "react"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { QuestionAttachments } from "@workspace/ui/components/question-attachments"
import { RenderMath } from "@workspace/ui/components/render-math"
import { cn } from "@workspace/ui/lib/utils"
import {
  Ban,
  CheckCircle2,
  Eraser,
  Flag,
  Loader2,
  Type,
  ZoomIn,
} from "lucide-react"
import {
  type FontScale,
  OPTION_LETTERS,
  ROMAN_NUMERALS,
  type SanitizedQuestion,
  resolveQuestionMedia,
  toBengaliDigits,
} from "./exam-runner-shared"

interface ExamQuestionCardProps {
  question: SanitizedQuestion
  totalQuestions: number
  selectedOption: string | null | undefined
  isFlagged?: boolean
  isSaving?: boolean
  disableCopyPaste?: boolean
  fontScale?: FontScale
  onCycleFontScale?: () => void
  eliminatedMap?: Record<string, boolean>
  onToggleEliminateOption?: (option: string) => void
  onSelectOption: (option: string) => void
  onClearOption?: () => void
  onToggleFlag?: () => void
  onSwipeNext?: () => void
  onSwipePrev?: () => void
  footer?: React.ReactNode
}

const FONT_SCALE_CLASSES: Record<
  FontScale,
  { stem: string; body: string; option: string; label: string }
> = {
  sm: {
    stem: "text-sm sm:text-base",
    body: "text-xs sm:text-sm",
    option: "text-xs sm:text-sm",
    label: "ছোট",
  },
  md: {
    stem: "text-base sm:text-lg",
    body: "text-xs sm:text-sm",
    option: "text-xs sm:text-sm",
    label: "স্বাভাবিক",
  },
  lg: {
    stem: "text-lg sm:text-xl",
    body: "text-sm sm:text-base",
    option: "text-sm sm:text-base",
    label: "বড়",
  },
}

export function ExamQuestionCard({
  question: q,
  totalQuestions,
  selectedOption,
  isFlagged = false,
  isSaving = false,
  disableCopyPaste = false,
  fontScale = "md",
  onCycleFontScale,
  eliminatedMap = {},
  onToggleEliminateOption,
  onSelectOption,
  onClearOption,
  onToggleFlag,
  onSwipeNext,
  onSwipePrev,
  footer,
}: ExamQuestionCardProps) {
  const [zoomOpen, setZoomOpen] = useState(false)
  const touchStartRef = useRef<{ x: number; y: number } | null>(null)

  const { contextText, mediaAttachments } = resolveQuestionMedia(q)
  const scale = FONT_SCALE_CLASSES[fontScale]

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!onSwipeNext && !onSwipePrev) return
    const t = e.touches[0]
    if (!t) return
    touchStartRef.current = { x: t.clientX, y: t.clientY }
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return
    const t = e.changedTouches[0]
    if (!t) return
    const dx = t.clientX - touchStartRef.current.x
    const dy = t.clientY - touchStartRef.current.y
    touchStartRef.current = null

    // Trigger only on intentional horizontal swipe
    if (Math.abs(dx) > 70 && Math.abs(dy) < 40) {
      if (dx < 0 && onSwipeNext) {
        onSwipeNext()
      } else if (dx > 0 && onSwipePrev) {
        onSwipePrev()
      }
    }
  }

  return (
    <>
      <article
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.06] shadow-xs overflow-hidden flex font-solaiman"
      >
        {/* Left accent strip on mobile */}
        <div
          className={cn(
            "w-[3px] flex-shrink-0 md:hidden transition-colors",
            isFlagged
              ? "bg-amber-500"
              : selectedOption
              ? "bg-emerald-500"
              : "bg-primary/80",
          )}
        />

        <div className="flex-1 min-w-0 flex flex-col">
          {/* Card Header */}
          <div className="px-3.5 sm:px-6 py-2.5 sm:py-3 border-b border-slate-100 dark:border-white/[0.06] bg-slate-50/60 dark:bg-white/[0.02] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap min-w-0">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-primary/10 text-primary font-bold text-xs font-headline border border-primary/20">
                প্রশ্ন {toBengaliDigits(q.number)} / {toBengaliDigits(totalQuestions)}
              </span>
              <span className="text-[11px] sm:text-xs text-muted-foreground font-body font-medium">
                ({toBengaliDigits(q.marks)} নম্বর)
              </span>
              {isSaving && (
                <span className="inline-flex items-center gap-1 text-[11px] text-primary font-body">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span className="hidden sm:inline">সংরক্ষিত হচ্ছে...</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {onCycleFontScale && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={onCycleFontScale}
                  title={`লেখার আকার পরিবর্তন (${scale.label})`}
                  className="h-8 px-2 rounded-xl text-xs font-bold font-headline text-muted-foreground hover:text-foreground gap-1 cursor-pointer"
                >
                  <Type className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline text-[11px]">
                    {scale.label}
                  </span>
                </Button>
              )}

              {selectedOption && onClearOption && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={onClearOption}
                  title="নির্বাচিত উত্তর মুছে ফেলুন"
                  className="h-8 px-2 sm:px-2.5 rounded-xl text-xs font-bold font-headline text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 gap-1 cursor-pointer"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">উত্তর মুছুন</span>
                </Button>
              )}

              {onToggleFlag && (
                <Button
                  type="button"
                  size="sm"
                  variant={isFlagged ? "default" : "ghost"}
                  onClick={onToggleFlag}
                  title={
                    isFlagged
                      ? "চিহ্নিত অবস্থা বাতিল করুন"
                      : "পর্যালোচনার জন্য চিহ্নিত করুন"
                  }
                  className={cn(
                    "h-8 px-2 sm:px-2.5 rounded-xl text-xs font-bold font-headline gap-1.5 cursor-pointer",
                    isFlagged
                      ? "bg-amber-500 hover:bg-amber-600 text-white"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {isFlagged ? "চিহ্নিত" : "চিহ্নিত করুন"}
                  </span>
                </Button>
              )}
            </div>
          </div>

          {/* Card Body */}
          <div
            className={cn(
              "p-3.5 sm:p-6 space-y-4 font-body",
              disableCopyPaste && "select-none",
            )}
          >
            {/* 1. Stimulus / Text Attachment (উদ্দীপক) */}
            {contextText && (
              <div
                className={cn(
                  "text-foreground/90 bg-muted/30 dark:bg-white/[0.02] p-3 sm:p-3.5 rounded-r-xl border-l-2 border-primary whitespace-pre-wrap leading-relaxed",
                  scale.body,
                )}
              >
                <span className="font-bold text-primary block mb-1 text-[11px] font-headline">
                  উদ্দীপক:
                </span>
                <RenderMath text={contextText.trim()} isMath={q.isMath} />
              </div>
            )}

            {/* 2. Image / Table / Media Attachments with Lightbox Zoom */}
            {mediaAttachments.length > 0 && (
              <div className="space-y-2 rounded-xl border border-slate-200/70 dark:border-white/[0.06] bg-muted/15 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-primary text-[11px] font-headline">
                    {!contextText && q.mcqType === "COMBINED"
                      ? "উদ্দীপক (চিত্র / ছক):"
                      : "সংযুক্ত চিত্র / তথ্যছক:"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoomOpen(true)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-card border border-border/60 text-[11px] font-bold font-headline text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                  >
                    <ZoomIn className="w-3 h-3" />
                    <span>বড় করে দেখুন</span>
                  </button>
                </div>
                <div
                  onClick={() => setZoomOpen(true)}
                  className={cn(
                    "cursor-zoom-in",
                    disableCopyPaste && "[&_img]:pointer-events-none",
                  )}
                >
                  <QuestionAttachments
                    attachments={mediaAttachments}
                    isMath={q.isMath}
                    imageClassName="max-h-52"
                  />
                </div>
              </div>
            )}

            {/* 3. Question Stem */}
            <div
              className={cn(
                "font-bold text-foreground leading-relaxed font-headline",
                scale.stem,
              )}
            >
              <RenderMath text={q.question} isMath={q.isMath} />
            </div>

            {/* 4. Multiple-type Statements (i. ii. iii.) */}
            {Array.isArray(q.statements) && q.statements.length > 0 && (
              <div
                className={cn(
                  "space-y-1.5 pl-3.5 border-l-2 border-primary/50 py-2 bg-muted/20 dark:bg-white/[0.02] rounded-r-xl pr-3 text-foreground/90",
                  scale.body,
                )}
              >
                {q.statements.map((stmt, sIdx) => (
                  <div key={sIdx} className="flex items-start gap-2">
                    <span className="font-mono font-bold text-primary shrink-0">
                      {ROMAN_NUMERALS[sIdx] || `${sIdx + 1}.`}
                    </span>
                    <div className="flex-1 leading-relaxed">
                      <RenderMath text={stmt} isMath={q.isMath} />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* 5. Tactile OMR Option Cards */}
            <div className="space-y-2.5 pt-1">
              {q.options.map((opt, idx) => {
                const isSelected = selectedOption === opt
                const isEliminated = Boolean(eliminatedMap[opt])
                const letter = OPTION_LETTERS[idx] ?? toBengaliDigits(idx + 1)

                return (
                  <div
                    key={idx}
                    className={cn(
                      "w-full min-h-[48px] rounded-xl border transition-all flex items-stretch overflow-hidden",
                      isSelected
                        ? "border-primary bg-primary/[0.07] ring-2 ring-primary/20 shadow-2xs"
                        : isEliminated
                        ? "border-border/40 bg-muted/20 opacity-55"
                        : "border-slate-200/80 dark:border-white/[0.08] bg-card hover:bg-muted/35 hover:border-primary/40",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectOption(opt)}
                      className="flex-1 min-w-0 text-left p-3 sm:p-3.5 flex items-start gap-3 cursor-pointer active:scale-[0.998]"
                    >
                      {/* Circular OMR Bubble */}
                      <span
                        className={cn(
                          "w-6 h-6 rounded-full border-2 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 font-headline transition-all",
                          isSelected
                            ? "bg-primary text-primary-foreground border-primary shadow-xs"
                            : "bg-background text-foreground border-slate-300 dark:border-white/25",
                        )}
                      >
                        {letter}
                      </span>

                      <div
                        className={cn(
                          "flex-1 leading-relaxed text-foreground pt-0.5 min-w-0 break-words",
                          scale.option,
                          isEliminated && !isSelected && "line-through text-muted-foreground",
                        )}
                      >
                        <RenderMath text={opt} isMath={q.isMath} />
                      </div>

                      {isSelected && (
                        <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-1" />
                      )}
                    </button>

                    {/* Local Option Elimination Button (বিকল্প বাদ দিন) */}
                    {onToggleEliminateOption && !isSelected && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          onToggleEliminateOption(opt)
                        }}
                        title={
                          isEliminated
                            ? "বাদ দেওয়া বিকল্প ফিরিয়ে আনুন"
                            : "ভুল বিকল্প হিসেবে চিহ্নিত করুন"
                        }
                        className={cn(
                          "px-2.5 sm:px-3 border-l border-border/40 flex items-center justify-center shrink-0 cursor-pointer transition-colors",
                          isEliminated
                            ? "bg-rose-50/70 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400"
                            : "text-muted-foreground/60 hover:text-rose-600 hover:bg-muted/40",
                        )}
                      >
                        <Ban className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )
              })}
            </div>

            {footer}
          </div>
        </div>
      </article>

      {/* Attachment Zoom Lightbox Dialog */}
      {mediaAttachments.length > 0 && (
        <Dialog open={zoomOpen} onOpenChange={setZoomOpen}>
          <DialogContent className="max-w-3xl w-[94vw] max-h-[88vh] overflow-y-auto rounded-2xl font-solaiman p-4 sm:p-6">
            <DialogHeader className="pb-3 border-b border-border/50">
              <DialogTitle className="text-sm sm:text-base font-bold font-headline">
                প্রশ্ন #{toBengaliDigits(q.number)} — সংযুক্ত চিত্র ও ছক
              </DialogTitle>
            </DialogHeader>
            <div
              className={cn(
                "py-2",
                disableCopyPaste && "select-none [&_img]:pointer-events-none",
              )}
            >
              <QuestionAttachments
                attachments={mediaAttachments}
                isMath={q.isMath}
                imageClassName="max-h-[65vh] mx-auto"
              />
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}
