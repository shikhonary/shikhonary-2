"use client"

import { Users, Building2, CreditCard, BookOpen } from "lucide-react"
import { StatsCards, type StatCardItem } from "@/components/shared/stats-cards"
import { toBengaliDigits } from "@workspace/utils"

interface StatsGridProps {
  kpis?: {
    totalUsers: number
    newUsersInRange: number
    totalTenants: number
    activeTenants: number
    totalSubscriptions: number
    activeSubscriptions: number
    activeRevenue: number
    totalQuestions: number
    totalSubjects: number
    totalChapters: number
  }
  isLoading?: boolean
}

export function StatsGrid({ kpis, isLoading = false }: StatsGridProps) {
  const cards: StatCardItem[] = [
    {
      title: `মোট ব্যবহারকারী (+${toBengaliDigits(String(kpis?.newUsersInRange ?? 0))} নতুন)`,
      value: kpis?.totalUsers ?? 0,
      icon: Users,
      iconColor: "text-indigo-600 dark:text-primary",
      iconBg: "bg-indigo-50 dark:bg-primary/10 border border-indigo-100/80 dark:border-primary/20",
    },
    {
      title: `সক্রিয় প্রতিষ্ঠান (মোট ${toBengaliDigits(String(kpis?.totalTenants ?? 0))})`,
      value: kpis?.activeTenants ?? 0,
      icon: Building2,
      iconColor: "text-blue-600 dark:text-blue-400",
      iconBg: "bg-blue-50 dark:bg-blue-950/40 border border-blue-200/60 dark:border-blue-800/40",
    },
    {
      title: `সক্রিয় সাবস্ক্রিপশন (৳${toBengaliDigits((kpis?.activeRevenue ?? 0).toLocaleString())})`,
      value: kpis?.activeSubscriptions ?? 0,
      icon: CreditCard,
      iconColor: "text-emerald-600 dark:text-emerald-400",
      iconBg: "bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800/40",
    },
    {
      title: `মোট প্রশ্নব্যাংক (${toBengaliDigits(String(kpis?.totalSubjects ?? 0))} বিষয়)`,
      value: kpis?.totalQuestions ?? 0,
      icon: BookOpen,
      iconColor: "text-amber-600 dark:text-amber-400",
      iconBg: "bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-800/40",
    },
  ]

  return (
    <StatsCards
      cards={cards}
      isLoading={isLoading}
      ariaLabel="ড্যাশবোর্ড প্রধান পরিসংখ্যান"
    />
  )
}
