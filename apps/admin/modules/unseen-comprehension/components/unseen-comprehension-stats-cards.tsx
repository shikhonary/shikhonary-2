"use client"

import { BookOpenCheck, CheckCircle2, AlertCircle, Shield } from "lucide-react"
import { StatsCards, type StatCardItem } from "@/components/shared/stats-cards"

interface UnseenComprehensionStatsCardsProps {
  total?: number
  active?: number
  inactive?: number
  hardCount?: number
  isLoading?: boolean
}

export function UnseenComprehensionStatsCards({
  total = 0,
  active = 0,
  inactive = 0,
  hardCount = 0,
  isLoading = false,
}: UnseenComprehensionStatsCardsProps) {
  const cards: StatCardItem[] = [
    {
      title: "মোট আনসিন প্যাসেজ",
      value: total,
      icon: BookOpenCheck,
      iconColor: "text-indigo-600 dark:text-primary",
      iconBg: "bg-indigo-50 dark:bg-primary/10 border border-indigo-100/80 dark:border-primary/20",
    },
    {
      title: "অ্যাক্টিভ প্যাসেজ",
      value: active,
      icon: CheckCircle2,
      iconColor: "text-emerald-600 dark:text-emerald-400",
      iconBg: "bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800/40",
    },
    {
      title: "ইনঅ্যাক্টিভ প্যাসেজ",
      value: inactive,
      icon: AlertCircle,
      iconColor: "text-amber-600 dark:text-amber-400",
      iconBg: "bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-800/40",
    },
    {
      title: "কঠিন প্যাসেজ",
      value: hardCount,
      icon: Shield,
      iconColor: "text-purple-600 dark:text-purple-400",
      iconBg: "bg-purple-50 dark:bg-purple-950/40 border border-purple-200/60 dark:border-purple-800/40",
    },
  ]

  return (
    <StatsCards
      cards={cards}
      isLoading={isLoading}
      ariaLabel="মোট আনসিন কম্প্রিহেনশন পরিসংখ্যান ওভারভিউ"
    />
  )
}
