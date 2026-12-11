"use client"

import * as React from "react"
import { Shield, ShieldCheck, Lock } from "lucide-react"
import { StatsCards, type StatCardItem } from "@/components/shared/stats-cards"

interface RoleStatsCardsProps {
  totalCount?: number
  adminAccessCount?: number
  systemCount?: number
  isLoading?: boolean
}

export function RoleStatsCards({
  totalCount = 0,
  adminAccessCount = 0,
  systemCount = 0,
  isLoading = false,
}: RoleStatsCardsProps) {
  const cards: StatCardItem[] = [
    {
      title: "মোট রোল",
      value: totalCount,
      icon: Shield,
      iconColor: "text-indigo-600 dark:text-primary",
      iconBg: "bg-indigo-50 dark:bg-primary/10 border border-indigo-100/80 dark:border-primary/20",
    },
    {
      title: "অ্যাডমিন অ্যাক্সেস",
      value: adminAccessCount,
      icon: ShieldCheck,
      iconColor: "text-emerald-600 dark:text-emerald-400",
      iconBg: "bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800/40",
    },
    {
      title: "সিস্টেম রোল",
      value: systemCount,
      icon: Lock,
      iconColor: "text-amber-600 dark:text-amber-400",
      iconBg: "bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-800/40",
    },
  ]

  return (
    <StatsCards
      cards={cards}
      isLoading={isLoading}
      ariaLabel="রোল পরিসংখ্যান ওভারভিউ"
    />
  )
}
