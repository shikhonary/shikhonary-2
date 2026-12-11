"use client"

import { BookOpen, CheckCircle2, AlertCircle, BarChart2 } from "lucide-react"
import { StatsCards, type StatCardItem } from "@/components/shared/stats-cards"

interface SeenComprehensionStatsCardsProps {
  stats?: {
    total: number
    active: number
    inactive: number
    byDifficulty?: Record<string, number>
  }
  isLoading: boolean
}

export function SeenComprehensionStatsCards({
  stats,
  isLoading,
}: SeenComprehensionStatsCardsProps) {
  const hardCount = stats?.byDifficulty?.HARD ?? stats?.byDifficulty?.hard ?? 0

  const cards: StatCardItem[] = [
    {
      title: "মোট Seen Comprehension",
      value: stats?.total ?? 0,
      icon: BookOpen,
      iconColor: "text-primary",
      iconBg: "bg-primary/10",
    },
    {
      title: "সক্রিয় প্যাসেজ",
      value: stats?.active ?? 0,
      icon: CheckCircle2,
      iconColor: "text-emerald-600",
      iconBg: "bg-emerald-50",
    },
    {
      title: "নিষ্ক্রিয় প্যাসেজ",
      value: stats?.inactive ?? 0,
      icon: AlertCircle,
      iconColor: "text-slate-600",
      iconBg: "bg-slate-100",
    },
    {
      title: "কঠিন প্রশ্ন",
      value: hardCount,
      icon: BarChart2,
      iconColor: "text-amber-600",
      iconBg: "bg-amber-50",
    },
  ]

  return <StatsCards cards={cards} isLoading={isLoading} />
}
