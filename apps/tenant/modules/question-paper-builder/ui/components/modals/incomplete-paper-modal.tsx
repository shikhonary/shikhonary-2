"use client"

import React from "react"
import Link from "next/link"
import { ModalShell } from "@/components/ui/modal-shell"
import { Button } from "@workspace/ui/components/button"
import { AlertTriangle, ArrowRight } from "lucide-react"
import { toBengaliDigits } from "@/modules/subscription-plan/utils"

export interface IncompletePaperModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  paperId: string
  actionType?: "download" | "generate-sets"
  incompleteDistributions: Array<{
    distributionId: string
    subjectName?: string
    questionTypeName?: string
    questionTypeNameBn?: string | null
    questionTypeLabel?: string | null
    targetCount: number
    addedCount: number
    questionsToAttempt?: number
    marksPerQuestion?: number
  }>
}

export const IncompletePaperModal: React.FC<IncompletePaperModalProps> = ({
  open,
  onOpenChange,
  paperId,
  actionType = "download",
  incompleteDistributions,
}) => {
  const totalTarget = incompleteDistributions.reduce(
    (acc, d) => acc + (d.targetCount || 0),
    0
  )
  const totalAdded = incompleteDistributions.reduce(
    (acc, d) => acc + (d.addedCount || 0),
    0
  )
  const totalMissing = Math.max(0, totalTarget - totalAdded)
  const isDownload = actionType === "download"
  const firstIncompleteDistId = incompleteDistributions[0]?.distributionId

  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      tone="warning"
      icon={<AlertTriangle className="size-4.5" />}
      title={
        isDownload
          ? "প্রশ্নপত্র সম্পূর্ণ করা আবশ্যক"
          : "সেট তৈরি করতে প্রশ্নপত্র সম্পূর্ণ করুন"
      }
      description={
        isDownload
          ? "PDF ডাউনলোডের আগে সব সেকশনের নির্ধারিত প্রশ্ন যোগ করা আবশ্যক"
          : "মাল্টিপল সেট তৈরি ও শাফলিংয়ের আগে প্রতিটি সেকশনের প্রশ্ন যোগ করুন"
      }
      bodyClassName="p-0"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="w-full sm:w-auto h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            বন্ধ করুন
          </Button>
          {firstIncompleteDistId && (
            <Button
              asChild
              className="w-full sm:w-auto h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
            >
              <Link
                href={`/question-papers/${paperId}/distributions/${firstIncompleteDistId}/pick`}
                onClick={() => onOpenChange(false)}
              >
                <span>প্রশ্ন বাছাই সম্পন্ন করুন</span>
                <ArrowRight className="size-3.5 ml-1.5" />
              </Link>
            </Button>
          )}
        </>
      }
    >
      <div className="divide-y divide-border/60">
        {/* Flat 3-Cell Summary Strip */}
        <div className="grid grid-cols-3 divide-x divide-border/60 bg-muted/15 text-center">
          <div className="py-3 px-3">
            <span className="text-xs text-muted-foreground block">
              বাকি সেকশন
            </span>
            <span className="text-base font-bold text-amber-600 dark:text-amber-400 tabular-nums">
              {toBengaliDigits(incompleteDistributions.length)}টি
            </span>
          </div>
          <div className="py-3 px-3">
            <span className="text-xs text-muted-foreground block">
              যুক্ত হয়েছে
            </span>
            <span className="text-base font-bold text-foreground tabular-nums">
              {toBengaliDigits(totalAdded)}টি
            </span>
          </div>
          <div className="py-3 px-3">
            <span className="text-xs text-muted-foreground block">ঘাটতি</span>
            <span className="text-base font-bold text-destructive tabular-nums">
              {toBengaliDigits(totalMissing)}টি
            </span>
          </div>
        </div>

        {/* Flat Hairline List of Incomplete Sections */}
        <div className="divide-y divide-border/50">
          {incompleteDistributions.map((dist, idx) => {
            const missing = Math.max(0, dist.targetCount - dist.addedCount)
            return (
              <div
                key={dist.distributionId || idx}
                className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-muted/20 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">
                    {dist.questionTypeNameBn ||
                      dist.questionTypeName ||
                      dist.questionTypeLabel ||
                      "প্রশ্ন সেকশন"}
                  </p>
                  <p className="text-xs text-muted-foreground truncate tabular-nums">
                    {dist.subjectName ? `${dist.subjectName} • ` : ""}
                    যুক্ত: {toBengaliDigits(dist.addedCount)}/
                    {toBengaliDigits(dist.targetCount)}টি
                    {missing > 0
                      ? ` (বাকি ${toBengaliDigits(missing)}টি)`
                      : ""}
                  </p>
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 px-3 rounded-lg text-xs font-semibold shrink-0 cursor-pointer"
                  asChild
                >
                  <Link
                    href={`/question-papers/${paperId}/distributions/${dist.distributionId}/pick`}
                    onClick={() => onOpenChange(false)}
                  >
                    <span>যোগ করুন</span>
                    <ArrowRight className="size-3 ml-1" />
                  </Link>
                </Button>
              </div>
            )
          })}
        </div>
      </div>
    </ModalShell>
  )
}
