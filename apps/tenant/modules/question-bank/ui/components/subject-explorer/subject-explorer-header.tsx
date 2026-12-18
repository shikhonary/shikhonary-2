"use client"

import React from "react"
import Link from "next/link"
import { ChevronRight, FileText, Plus } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { toBengaliDigits } from "@/modules/subscription-plan/utils"
import type { SubjectDetailsData } from "../../../types"

interface SubjectExplorerHeaderProps {
  classId: string
  subjectId: string
  data?: SubjectDetailsData | null
  isLoading?: boolean
  bookmarkedCount?: number
  onCreateCustomQuestion?: () => void
}

export const SubjectExplorerHeader: React.FC<SubjectExplorerHeaderProps> = ({
  classId,
  data,
  isLoading,
  onCreateCustomQuestion,
}) => {
  if (isLoading || !data) {
    return (
      <div className="space-y-2.5 animate-pulse">
        <div className="h-3.5 w-52 bg-muted rounded" />
        <div className="flex items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="h-7 w-48 bg-muted rounded" />
            <div className="h-4 w-64 bg-muted/70 rounded" />
          </div>
          <div className="flex items-center gap-2">
            <div className="h-10 w-32 bg-muted rounded-xl" />
            <div className="h-10 w-36 bg-muted rounded-xl" />
          </div>
        </div>
      </div>
    )
  }

  const { class: cls, subject, totalQuestions, totalChapters } = data

  return (
    <div className="space-y-2.5">
      {/* Breadcrumb */}
      <nav
        aria-label="ব্রেডক্রাম্ব"
        className="flex items-center gap-1.5 text-xs text-muted-foreground flex-wrap"
      >
        <Link
          href="/question-bank"
          className="hover:text-foreground font-medium transition-colors"
        >
          প্রশ্ন ব্যাংক
        </Link>
        <ChevronRight className="size-3.5 text-muted-foreground/60" />
        <Link
          href={`/question-bank/${classId}`}
          className="hover:text-foreground font-medium transition-colors"
        >
          {cls?.nameBn || "শ্রেণি"}
        </Link>
        <ChevronRight className="size-3.5 text-muted-foreground/60" />
        <span className="font-semibold text-foreground truncate">
          {subject.nameBn}
        </span>
      </nav>

      {/* Editorial Header */}
      <header className="flex items-end justify-between gap-4 pb-1">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl font-bold text-foreground truncate tracking-normal">
              {subject.nameBn}
            </h1>
            {subject.code && (
              <span className="px-2 py-0.5 rounded-md bg-muted text-muted-foreground text-xs font-mono">
                {subject.code}
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground tabular-nums">
            {cls?.nameBn ? `${cls.nameBn} • ` : ""}
            {toBengaliDigits(totalChapters)}টি অধ্যায় •{" "}
            {toBengaliDigits(totalQuestions)}টি সংরক্ষিত প্রশ্ন
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            variant="outline"
            asChild
            className="h-10 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            <Link href="/question-papers/create">
              <FileText className="size-4 mr-1.5 text-primary" />
              <span>প্রশ্নপত্র তৈরি</span>
            </Link>
          </Button>

          {onCreateCustomQuestion && (
            <Button
              type="button"
              onClick={onCreateCustomQuestion}
              className="h-10 px-4 rounded-xl text-xs font-semibold cursor-pointer"
            >
              <Plus className="size-4 mr-1.5" />
              <span>নিজস্ব প্রশ্ন যোগ</span>
            </Button>
          )}
        </div>
      </header>
    </div>
  )
}
