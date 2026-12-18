"use client"

import React from "react"
import { GraduationCap, BookOpen, Database } from "lucide-react"
import { toBengaliDigits } from "@/modules/subscription-plan/utils"

interface ClassesStatsProps {
  totalClasses?: number
  totalSubjects?: number
  totalQuestions?: number
  isLoading?: boolean
  isQuestionsLoading?: boolean
}

export const ClassesStats: React.FC<ClassesStatsProps> = ({
  totalClasses = 0,
  totalSubjects = 0,
  totalQuestions = 0,
  isLoading,
  isQuestionsLoading,
}) => {
  return (
    <section
      aria-label="প্রশ্ন ব্যাংক পরিসংখ্যান"
      className="grid grid-cols-3 divide-x divide-border/60 rounded-2xl border border-border/70 bg-card overflow-hidden"
    >
      <div className="p-5 space-y-1">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <GraduationCap className="size-3.5 text-primary" />
          <span>মোট শ্রেণি</span>
        </div>
        {isLoading ? (
          <div className="h-7 w-16 bg-muted rounded animate-pulse" />
        ) : (
          <p className="text-xl font-bold text-foreground tabular-nums tracking-normal">
            {toBengaliDigits(totalClasses)}টি
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          প্রাথমিক, নিম্ন মাধ্যমিক ও মাধ্যমিক
        </p>
      </div>

      <div className="p-5 space-y-1">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <BookOpen className="size-3.5 text-sky-500" />
          <span>পাঠ্য বিষয়</span>
        </div>
        {isLoading ? (
          <div className="h-7 w-16 bg-muted rounded animate-pulse" />
        ) : (
          <p className="text-xl font-bold text-foreground tabular-nums tracking-normal">
            {toBengaliDigits(totalSubjects)}টি
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          জাতীয় শিক্ষাক্রম অনুসারী বিষয়সমূহ
        </p>
      </div>

      <div className="p-5 space-y-1">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Database className="size-3.5 text-amber-500" />
          <span>মোট প্রশ্ন</span>
        </div>
        {isQuestionsLoading ? (
          <div className="h-7 w-20 bg-muted rounded animate-pulse" />
        ) : (
          <p className="text-xl font-bold text-primary tabular-nums tracking-normal">
            {toBengaliDigits(totalQuestions)}টি
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          সৃজনশীল, বহুনির্বাচনি ও সংক্ষিপ্ত
        </p>
      </div>
    </section>
  )
}
