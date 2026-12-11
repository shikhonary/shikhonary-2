"use client"

import { StatsCards, type StatCardItem } from "@/components/shared"
import { BookOpen, CheckCircle, XCircle, AlertTriangle } from "lucide-react"

interface WordMeaningStatsCardsProps {
  totalCount?: number
  activeCount?: number
  inactiveCount?: number
  hardCount?: number
  isLoading?: boolean
}

export function WordMeaningStatsCards({
  totalCount = 0,
  activeCount = 0,
  inactiveCount = 0,
  hardCount = 0,
  isLoading,
}: WordMeaningStatsCardsProps) {
  const cards: StatCardItem[] = [
    {
      title: "মোট শব্দার্থ",
      value: totalCount,
      icon: BookOpen,
      iconColor: "text-indigo-600 dark:text-primary",
      iconBg: "bg-indigo-50 dark:bg-primary/10",
    },
    {
      title: "অ্যাক্টিভ শব্দার্থ",
      value: activeCount,
      icon: CheckCircle,
      iconColor: "text-emerald-600 dark:text-emerald-400",
      iconBg: "bg-emerald-50 dark:bg-emerald-500/10",
    },
    {
      title: "ইনঅ্যাক্টিভ শব্দার্থ",
      value: inactiveCount,
      icon: XCircle,
      iconColor: "text-amber-600 dark:text-amber-400",
      iconBg: "bg-amber-50 dark:bg-amber-500/10",
    },
    {
      title: "কঠিন স্তর (Hard)",
      value: hardCount,
      icon: AlertTriangle,
      iconColor: "text-rose-600 dark:text-rose-400",
      iconBg: "bg-rose-50 dark:bg-rose-500/10",
    },
  ]

  return <StatsCards cards={cards} isLoading={isLoading} />
}
