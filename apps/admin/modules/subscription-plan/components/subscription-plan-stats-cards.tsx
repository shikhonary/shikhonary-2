"use client"

import * as React from "react"
import { Layers, CheckCircle2, Sparkles } from "lucide-react"
import { StatsCards, type StatCardItem } from "@/components/shared/stats-cards"

interface SubscriptionPlanStatsCardsProps {
  totalCount?: number
  activeCount?: number
  popularCount?: number
  isLoading?: boolean
}

export function SubscriptionPlanStatsCards({
  totalCount = 0,
  activeCount = 0,
  popularCount = 0,
  isLoading = false,
}: SubscriptionPlanStatsCardsProps) {
  const cards: StatCardItem[] = [
    {
      title: "মোট প্ল্যান",
      value: totalCount,
      icon: Layers,
      iconColor: "text-indigo-600 dark:text-primary",
      iconBg: "bg-indigo-50 dark:bg-primary/10 border border-indigo-100/80 dark:border-primary/20",
    },
    {
      title: "সক্রিয় প্ল্যান",
      value: activeCount,
      icon: CheckCircle2,
      iconColor: "text-emerald-600 dark:text-emerald-400",
      iconBg: "bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800/40",
    },
    {
      title: "জনপ্রিয় প্ল্যান",
      value: popularCount,
      icon: Sparkles,
      iconColor: "text-amber-600 dark:text-amber-400",
      iconBg: "bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-800/40",
    },
  ]

  return (
    <StatsCards
      cards={cards}
      isLoading={isLoading}
      ariaLabel="সাবস্ক্রিপশন প্ল্যান পরিসংখ্যান ওভারভিউ"
    />
  )
}
