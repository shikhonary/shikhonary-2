"use client"

import React from "react"
import Link from "next/link"
import { ArrowLeftRight, Loader2, Save, Split } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { toBengaliDigits } from "@/modules/subscription-plan/utils"

interface PickerSelectionDockProps {
  paperId: string
  isExchangeMode: boolean
  isAlternativeMode: boolean
  isSingleType: boolean
  selectedCount: number
  totalDraftedQuestions: number
  otherDraftsCount: number
  otherDraftsQuestionCount: number
  maxSelectable: number
  isPublished: boolean
  isReplacing: boolean
  isAddingAlternative: boolean
  isAssigning: boolean
  isSavingDrafts: boolean
  onSaveExchange: () => void
  onSaveAlternative: () => void
  onSaveBulk: () => void
}

export const PickerSelectionDock: React.FC<PickerSelectionDockProps> = ({
  paperId,
  isExchangeMode,
  isAlternativeMode,
  isSingleType,
  selectedCount,
  totalDraftedQuestions,
  otherDraftsCount,
  otherDraftsQuestionCount,
  maxSelectable,
  isPublished,
  isReplacing,
  isAddingAlternative,
  isAssigning,
  isSavingDrafts,
  onSaveExchange,
  onSaveAlternative,
  onSaveBulk,
}) => {
  const isVisible =
    isExchangeMode || isAlternativeMode
      ? selectedCount > 0
      : totalDraftedQuestions > 0

  if (!isVisible) return null

  const activeCount =
    isExchangeMode || isAlternativeMode ? selectedCount : totalDraftedQuestions

  return (
    <aside
      aria-label="নির্বাচিত প্রশ্ন অ্যাকশন বার"
      className="fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] inset-x-3 md:left-1/2 md:right-auto md:-translate-x-1/2 bg-card/95 backdrop-blur-xl border border-primary/35 shadow-xl rounded-2xl md:rounded-full px-3.5 py-2.5 md:px-5 md:py-2.5 flex flex-col md:flex-row items-center gap-2.5 md:gap-4 z-50 select-none"
    >
      <div className="flex items-center justify-between md:justify-start w-full md:w-auto gap-2 flex-wrap text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
          <span className="px-2 py-0.5 rounded-full bg-primary/15 text-primary font-bold tabular-nums">
            {toBengaliDigits(activeCount)}টি
          </span>
          <span>
            {isSingleType && !isAlternativeMode && !isExchangeMode
              ? "মূল প্রশ্ন নির্বাচিত"
              : "প্রশ্ন নির্বাচিত"}
          </span>
        </span>

        {!isExchangeMode && !isAlternativeMode && otherDraftsCount > 0 && (
          <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/25 text-xs font-semibold tabular-nums">
            অন্য সেকশন: {toBengaliDigits(otherDraftsCount)}টি (
            {toBengaliDigits(otherDraftsQuestionCount)})
          </span>
        )}

        <span className="text-muted-foreground tabular-nums">
          (প্রয়োজন: {toBengaliDigits(maxSelectable)}টি)
        </span>
      </div>

      {isExchangeMode ? (
        <div className="flex items-center gap-2 w-full md:w-auto">
          <Button
            variant="outline"
            size="sm"
            className="flex-1 md:flex-none rounded-xl md:rounded-full h-9 text-xs font-semibold px-4 cursor-pointer"
            asChild
          >
            <Link href={`/question-papers/${paperId}/builder`}>বাতিল</Link>
          </Button>
          <Button
            type="button"
            size="sm"
            className="flex-1 md:flex-none rounded-xl md:rounded-full h-9 text-xs font-semibold px-4 cursor-pointer shrink-0"
            disabled={isReplacing || isPublished || selectedCount === 0}
            onClick={onSaveExchange}
          >
            {isReplacing ? (
              <Loader2 className="size-3.5 mr-1.5 animate-spin" />
            ) : (
              <ArrowLeftRight className="size-3.5 mr-1.5" />
            )}
            <span>পরিবর্তন নিশ্চিত করুন</span>
          </Button>
        </div>
      ) : isAlternativeMode ? (
        <div className="flex items-center gap-2 w-full md:w-auto">
          <Button
            variant="outline"
            size="sm"
            className="flex-1 md:flex-none rounded-xl md:rounded-full h-9 text-xs font-semibold px-4 cursor-pointer"
            asChild
          >
            <Link href={`/question-papers/${paperId}/builder`}>বাতিল</Link>
          </Button>
          <Button
            type="button"
            size="sm"
            className="flex-1 md:flex-none rounded-xl md:rounded-full h-9 text-xs font-semibold px-4 cursor-pointer shrink-0"
            disabled={isAddingAlternative || isPublished || selectedCount === 0}
            onClick={onSaveAlternative}
          >
            {isAddingAlternative ? (
              <Loader2 className="size-3.5 mr-1.5 animate-spin" />
            ) : (
              <Split className="size-3.5 mr-1.5" />
            )}
            <span>বিকল্প হিসেবে যুক্ত করুন</span>
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          size="sm"
          className="w-full md:w-auto rounded-xl md:rounded-full h-9 text-xs font-semibold px-5 cursor-pointer shrink-0"
          disabled={
            isAssigning ||
            isSavingDrafts ||
            isPublished ||
            totalDraftedQuestions === 0
          }
          onClick={onSaveBulk}
        >
          {isAssigning || isSavingDrafts ? (
            <Loader2 className="size-3.5 mr-1.5 animate-spin" />
          ) : (
            <Save className="size-3.5 mr-1.5" />
          )}
          <span>
            {otherDraftsCount > 0
              ? "সব সেভ করে বিল্ডারে ফিরুন"
              : "সেভ করে বিল্ডারে ফিরুন"}
          </span>
        </Button>
      )}
    </aside>
  )
}
