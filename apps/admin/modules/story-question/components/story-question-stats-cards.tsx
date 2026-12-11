"use client"

import { BookText, CheckCircle2, XCircle, BarChart3 } from "lucide-react"
import { StatsCards, type StatCardItem } from "@/components/shared/stats-cards"

interface StoryQuestionStatsCardsProps {
  totalCount?: number
  activeCount?: number
  inactiveCount?: number
  mediumCount?: number
  isLoading?: boolean
}

export function StoryQuestionStatsCards({
  totalCount = 0,
  activeCount = 0,
  inactiveCount = 0,
  mediumCount = 0,
  isLoading = false,
}: StoryQuestionStatsCardsProps) {
  const cards: StatCardItem[] = [
    {
      title: "মোট গল্পের প্রশ্ন",
      value: totalCount,
      icon: BookText,
      iconColor: "text-amber-600 dark:text-amber-400",
      iconBg: "bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-800/40",
    },
    {
      title: "অ্যাক্টিভ প্রশ্ন",
      value: activeCount,
      icon: CheckCircle2,
      iconColor: "text-emerald-600 dark:text-emerald-400",
      iconBg: "bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800/40",
    },
    {
      title: "ইনঅ্যাক্টিভ প্রশ্ন",
      value: inactiveCount,
      icon: XCircle,
      iconColor: "text-slate-600 dark:text-slate-400",
      iconBg: "bg-slate-100 dark:bg-white/[0.06] border border-slate-200/60 dark:border-white/[0.08]",
    },
    {
      title: "মাঝারি (Medium)",
      value: mediumCount,
      icon: BarChart3,
      iconColor: "text-indigo-600 dark:text-primary",
      iconBg: "bg-indigo-50 dark:bg-primary/10 border border-indigo-100/80 dark:border-primary/20",
    },
  ]

  return (
    <StatsCards
      cards={cards}
      isLoading={isLoading}
      ariaLabel="মোট গল্পের প্রশ্ন পরিসংখ্যান ওভারভিউ"
    />
  )
}
