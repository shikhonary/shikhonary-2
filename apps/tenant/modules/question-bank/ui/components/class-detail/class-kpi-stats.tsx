"use client"

import React from "react"
import { BookOpen, Layers, Database } from "lucide-react"
import { toBengaliDigits } from "@/modules/subscription-plan/utils"

interface ClassKpiStatsProps {
  totalSubjects?: number
  totalChapters?: number
  totalQuestions?: number
  isLoading?: boolean
}

export const ClassKpiStats: React.FC<ClassKpiStatsProps> = ({
  totalSubjects = 0,
  totalChapters = 0,
  totalQuestions = 0,
  isLoading,
}) => {
  return (
    <section
      aria-label="শ্রেণি পরিসংখ্যান"
      className="grid grid-cols-3 divide-x divide-border/60 rounded-2xl border border-border/70 bg-card overflow-hidden"
    >
      <div className="p-5 space-y-1">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <BookOpen className="size-3.5 text-primary" />
          <span>পাঠ্য বিষয়</span>
        </div>
        {isLoading ? (
          <div className="h-7 w-16 bg-muted rounded animate-pulse" />
        ) : (
          <p className="text-xl font-bold text-foreground tabular-nums tracking-normal">
            {toBengaliDigits(totalSubjects)}টি
          </p>
        )}
        <p className="text-xs text-muted-foreground">এই শ্রেণির সকল বিষয়</p>
      </div>

      <div className="p-5 space-y-1">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Layers className="size-3.5 text-sky-500" />
          <span>মোট অধ্যায়</span>
        </div>
        {isLoading ? (
          <div className="h-7 w-16 bg-muted rounded animate-pulse" />
        ) : (
          <p className="text-xl font-bold text-foreground tabular-nums tracking-normal">
            {toBengaliDigits(totalChapters)}টি
          </p>
        )}
        <p className="text-xs text-muted-foreground">অধ্যায়ভিত্তিক বিন্যাস</p>
      </div>

      <div className="p-5 space-y-1">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Database className="size-3.5 text-amber-500" />
          <span>সংরক্ষিত প্রশ্ন</span>
        </div>
        {isLoading ? (
          <div className="h-7 w-20 bg-muted rounded animate-pulse" />
        ) : (
          <p className="text-xl font-bold text-primary tabular-nums tracking-normal">
            {toBengaliDigits(totalQuestions)}টি
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          বোর্ড ও অনুশীলনী প্রশ্নভাণ্ডার
        </p>
      </div>
    </section>
  )
}
