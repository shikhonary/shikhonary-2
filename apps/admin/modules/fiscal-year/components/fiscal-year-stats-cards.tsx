"use client"

import * as React from "react"
import { Calendar, CheckCircle2, Archive } from "lucide-react"
import { StatsCards, type StatCardItem } from "@/components/shared/stats-cards"

interface FiscalYearStatsCardsProps {
  totalCount?: number
  currentCount?: number
  archivedCount?: number
  isLoading?: boolean
}

export function FiscalYearStatsCards({
  totalCount = 0,
  currentCount = 0,
  archivedCount = 0,
  isLoading = false,
}: FiscalYearStatsCardsProps) {
  const cards: StatCardItem[] = [
    {
      title: "মোট অর্থবছর",
      value: totalCount,
      icon: Calendar,
      iconColor: "text-indigo-600 dark:text-primary",
      iconBg: "bg-indigo-50 dark:bg-primary/10 border border-indigo-100/80 dark:border-primary/20",
    },
    {
      title: "বর্তমান সক্রিয় বছর",
      value: currentCount,
      icon: CheckCircle2,
      iconColor: "text-emerald-600 dark:text-emerald-400",
      iconBg: "bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800/40",
    },
    {
      title: "আর্কাইভড বছর",
      value: archivedCount,
      icon: Archive,
      iconColor: "text-amber-600 dark:text-amber-400",
      iconBg: "bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-800/40",
    },
  ]

  return (
    <StatsCards
      cards={cards}
      isLoading={isLoading}
      ariaLabel="অর্থবছর পরিসংখ্যান ওভারভিউ"
    />
  )
}
