"use client"

import React from "react"
import Link from "next/link"
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Loader2,
  Shuffle,
  Split,
  ArrowLeftRight,
  Plus,
} from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { toBengaliDigits } from "@/modules/subscription-plan/utils"

interface PickerStudioHeaderProps {
  paperId: string
  title: string
  isExchangeMode: boolean
  isAlternativeMode: boolean
  orLabel: string
  masterNumberParam?: string | null
  subSectionQuestionsCount: number
  effectiveTargetCount: number
  selectedCount: number
  isAssigning: boolean
  isAddingAlternative: boolean
  isReplacing: boolean
  isRandomSelecting: boolean
  isRandomDisabled: boolean
  onRandomSelect: () => void
  onOpenCustomQuestionModal: () => void
  canCreateCustom: boolean
  hasPrev: boolean
  hasNext: boolean
  onPrev: () => void
  onNext: () => void
}

export const PickerStudioHeader: React.FC<PickerStudioHeaderProps> = ({
  paperId,
  title,
  isExchangeMode,
  isAlternativeMode,
  orLabel,
  masterNumberParam,
  subSectionQuestionsCount,
  effectiveTargetCount,
  selectedCount,
  isAssigning,
  isAddingAlternative,
  isReplacing,
  isRandomSelecting,
  isRandomDisabled,
  onRandomSelect,
  onOpenCustomQuestionModal,
  canCreateCustom,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
}) => {
  const progressPct =
    effectiveTargetCount > 0
      ? Math.min(
          100,
          Math.round((subSectionQuestionsCount / effectiveTargetCount) * 100)
        )
      : 0

  return (
    <header className="shrink-0 bg-card border-b border-border/60 z-30">
      <div className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-5 h-14 flex items-center justify-between gap-2.5 min-w-0">
        {/* Left: Back + Title */}
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <Link
            href={`/question-papers/${paperId}/builder`}
            className="size-9 rounded-xl border border-border/70 bg-background hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground shrink-0 transition-colors"
            title="বিল্ডারে ফিরে যান"
            aria-label="বিল্ডারে ফিরে যান"
          >
            <ArrowLeft className="size-4" />
          </Link>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <Link
                href={`/question-papers/${paperId}/builder`}
                className="hidden md:inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground font-medium shrink-0"
              >
                <span>বিল্ডার</span>
                <ChevronRight className="size-3.5 text-muted-foreground/60" />
              </Link>
              <h1
                className="text-sm sm:text-base font-bold text-foreground truncate tracking-normal"
                title={title}
              >
                {title}
              </h1>
            </div>

            {/* Mobile compact status sub-line */}
            <div className="flex md:hidden items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
              {isAssigning || isAddingAlternative || isReplacing ? (
                <span className="inline-flex items-center gap-1">
                  <Loader2 className="size-3 animate-spin text-primary" />
                  <span>
                    {isReplacing ? "পরিবর্তন হচ্ছে..." : "যুক্ত হচ্ছে..."}
                  </span>
                </span>
              ) : isExchangeMode ? (
                <span className="text-amber-600 dark:text-amber-400 font-medium">
                  {masterNumberParam
                    ? `প্রশ্ন ${toBengaliDigits(masterNumberParam)} `
                    : ""}
                  পরিবর্তন মোড
                </span>
              ) : isAlternativeMode ? (
                <span className="text-primary font-medium">
                  ১টি বিকল্প ({orLabel}) সিলেক্ট করুন
                </span>
              ) : (
                <span>
                  যুক্ত: {toBengaliDigits(subSectionQuestionsCount)}/
                  {toBengaliDigits(effectiveTargetCount)}টি
                  {selectedCount > 0 && (
                    <strong className="text-primary ml-1">
                      (+{toBengaliDigits(selectedCount)})
                    </strong>
                  )}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Center: Desktop Target Progress / Mode Pill */}
        {!isAlternativeMode && !isExchangeMode ? (
          <div className="hidden md:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-muted/40 border border-border/60 text-xs shrink-0">
            <span className="text-muted-foreground">টার্গেট:</span>
            <strong className="text-foreground tabular-nums">
              {toBengaliDigits(subSectionQuestionsCount)}/
              {toBengaliDigits(effectiveTargetCount)}টি
            </strong>
            <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            {selectedCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-primary/15 text-primary font-semibold tabular-nums">
                +{toBengaliDigits(selectedCount)}
              </span>
            )}
          </div>
        ) : isExchangeMode ? (
          <div className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25 text-xs font-semibold shrink-0">
            <ArrowLeftRight className="size-3.5" />
            <span>
              {masterNumberParam
                ? `প্রশ্ন নং ${toBengaliDigits(masterNumberParam)} `
                : ""}
              পরিবর্তন মোড
            </span>
          </div>
        ) : (
          <div className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/15 text-primary border border-primary/25 text-xs font-semibold shrink-0">
            <Split className="size-3.5" />
            <span>১টি বিকল্প ({orLabel}) সিলেক্ট করুন</span>
          </div>
        )}

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          {canCreateCustom && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onOpenCustomQuestionModal}
              className="h-9 px-2.5 sm:px-3 rounded-xl text-xs font-semibold cursor-pointer"
              title="নিজস্ব প্রশ্ন যোগ করুন"
            >
              <Plus className="size-3.5 sm:mr-1 text-primary" />
              <span className="hidden sm:inline">নিজস্ব প্রশ্ন</span>
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRandomSelect}
            disabled={isRandomDisabled}
            className="h-9 px-2.5 sm:px-3 rounded-xl text-xs font-semibold cursor-pointer"
            title={
              selectedCount > 0 && !isExchangeMode && !isAlternativeMode
                ? "পুনরায় র‍্যান্ডম সিলেক্ট করুন"
                : "র‍্যান্ডম সিলেক্ট করুন"
            }
          >
            {isRandomSelecting ? (
              <Loader2 className="size-3.5 sm:mr-1 text-primary animate-spin" />
            ) : (
              <Shuffle className="size-3.5 sm:mr-1 text-primary" />
            )}
            <span className="hidden sm:inline">
              {selectedCount > 0 && !isExchangeMode && !isAlternativeMode
                ? "পুনরায় র‍্যান্ডম"
                : "র‍্যান্ডম"}
            </span>
          </Button>

          {/* Desktop Section Prev/Next */}
          {!isAlternativeMode && !isExchangeMode && (hasPrev || hasNext) && (
            <div className="hidden md:inline-flex items-center rounded-xl border border-border/70 bg-background overflow-hidden divide-x divide-border/60">
              <button
                type="button"
                disabled={!hasPrev}
                onClick={onPrev}
                className="h-9 px-2.5 inline-flex items-center gap-1 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                title="পূর্ববর্তী সেকশন"
              >
                <ArrowLeft className="size-3.5" />
                <span className="hidden lg:inline">পূর্ববর্তী</span>
              </button>
              <button
                type="button"
                disabled={!hasNext}
                onClick={onNext}
                className="h-9 px-2.5 inline-flex items-center gap-1 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                title="পরবর্তী সেকশন"
              >
                <span className="hidden lg:inline">পরবর্তী</span>
                <ArrowRight className="size-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Slim Progress Bar */}
      {!isAlternativeMode && !isExchangeMode && effectiveTargetCount > 0 && (
        <div className="md:hidden w-full h-[2.5px] bg-muted/60 overflow-hidden">
          <div
            className={cn("h-full bg-primary transition-all duration-300")}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}
    </header>
  )
}
