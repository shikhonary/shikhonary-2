"use client"

import { ClipboardList, CheckCircle2, AlertCircle, Shield } from "lucide-react"
import { StatsCards, type StatCardItem } from "@/components/shared/stats-cards"

interface RightFormOfVerbStatsCardsProps {
  stats?: {
    totalCount?: number
    total?: number
    activeCount?: number
    inactiveCount?: number
    active?: number
    inactive?: number
    hardCount?: number
    hard?: number
    difficultyCounts?: {
      EASY?: number
      MEDIUM?: number
      HARD?: number
    }
    byDifficulty?: {
      EASY?: number
      MEDIUM?: number
      HARD?: number
    }
  }
  isLoading?: boolean
}

export function RightFormOfVerbStatsCards({ stats, isLoading = false }: RightFormOfVerbStatsCardsProps) {
  const totalValue = stats?.totalCount ?? stats?.total ?? 0
  const activeValue = stats?.activeCount ?? stats?.active ?? 0
  const inactiveValue = stats?.inactiveCount ?? stats?.inactive ?? 0
  const hardValue =
    stats?.difficultyCounts?.HARD ??
    stats?.byDifficulty?.HARD ??
    stats?.hardCount ??
    stats?.hard ??
    0

  const cards: StatCardItem[] = [
    {
      title: "মোট Right Form of Verbs",
      value: totalValue,
      icon: ClipboardList,
      iconColor: "text-indigo-600 dark:text-primary",
      iconBg: "bg-indigo-50 dark:bg-primary/10 border border-indigo-100/80 dark:border-primary/20",
    },
    {
      title: "অ্যাক্টিভ প্রশ্ন",
      value: activeValue,
      icon: CheckCircle2,
      iconColor: "text-emerald-600 dark:text-emerald-400",
      iconBg: "bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800/40",
    },
    {
      title: "ইনঅ্যাক্টিভ প্রশ্ন",
      value: inactiveValue,
      icon: AlertCircle,
      iconColor: "text-amber-600 dark:text-amber-400",
      iconBg: "bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-800/40",
    },
    {
      title: "কঠিন প্রশ্ন",
      value: hardValue,
      icon: Shield,
      iconColor: "text-purple-600 dark:text-purple-400",
      iconBg: "bg-purple-50 dark:bg-purple-950/40 border border-purple-200/60 dark:border-purple-800/40",
    },
  ]

  return (
    <StatsCards
      cards={cards}
      isLoading={isLoading}
      ariaLabel="মোট Right Form of Verbs পরিসংখ্যান ওভারভিউ"
    />
  )
}
