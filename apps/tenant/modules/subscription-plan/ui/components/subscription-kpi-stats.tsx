"use client"

import React from "react"
import {
  Coins,
  FileSpreadsheet,
  Users,
  Clock,
  Lock,
} from "lucide-react"
import { KpiStatsSkeleton } from "@/components/skeletons/benchmark-skeletons"
import { toBengaliDigits, naturalizePlanName } from "@/modules/subscription-plan/utils"
import type { TenantSubscriptionDetails } from "@/modules/subscription-plan/types"

interface SubscriptionKpiStatsProps {
  subscriptionDetails?: TenantSubscriptionDetails | null
  isLoading?: boolean
  onOpenRechargeModal?: () => void
}

export const SubscriptionKpiStats: React.FC<SubscriptionKpiStatsProps> = ({
  subscriptionDetails,
  isLoading,
  onOpenRechargeModal,
}) => {
  const sub = subscriptionDetails?.subscription
  const plan = sub?.plan
  const remainingDays = subscriptionDetails?.remainingDays ?? 0
  const quotas = subscriptionDetails?.quotas
  const hasValidSub = subscriptionDetails?.hasValidSubscription ?? (sub?.status === "ACTIVE" || sub?.status === "TRIALING")

  const creditBalance =
    quotas?.credits?.balance ?? subscriptionDetails?.usage?.credits ?? 0
  const periodCreditsUsed =
    subscriptionDetails?.creditBreakdown?.totalPeriodUsed ?? quotas?.credits?.usedThisPeriod ?? 0

  const teachersUsed = subscriptionDetails?.capacity?.teachers?.used ?? subscriptionDetails?.usage?.teachers ?? 1
  const teacherLimit = subscriptionDetails?.capacity?.teachers?.limit ?? plan?.defaultTeacherLimit ?? 10
  const studentLimit = subscriptionDetails?.capacity?.students?.limit ?? plan?.defaultStudentLimit ?? 1000
  const examsCreated = subscriptionDetails?.usage?.exams ?? 0

  const stats = [
    {
      title: "বর্তমান প্ল্যান ও মেয়াদ",
      value: naturalizePlanName(plan?.displayName) || "শিক্ষক প্যাক",
      subValue: hasValidSub
        ? `বাকি ${toBengaliDigits(remainingDays)} দিন • ${
            sub?.billingCycle === "YEARLY" ? "বার্ষিক বিলিং" : "মাসিক বিলিং"
          }`
        : "সাবস্ক্রিপশন নবায়ন প্রয়োজন",
      icon: Clock,
      color: "text-indigo-600 dark:text-indigo-400",
      bg: "bg-indigo-500/10 dark:bg-indigo-500/20",
      border: "border-indigo-500/20",
    },
    {
      title: hasValidSub ? "মেয়াদহীন ক্রেডিট ওয়ালেট" : "সংরক্ষিত ক্রেডিট (লকড)",
      value: `${toBengaliDigits(creditBalance)} ক্রেডিট`,
      subValue: hasValidSub
        ? "মেয়াদহীন • সক্রিয় প্ল্যানে ব্যবহারযোগ্য"
        : "নিরাপদে সংরক্ষিত • ব্যবহার করতে প্ল্যান সচল করুন",
      icon: hasValidSub ? Coins : Lock,
      color: hasValidSub
        ? "text-amber-600 dark:text-amber-400"
        : "text-rose-600 dark:text-rose-400",
      bg: hasValidSub
        ? "bg-amber-500/10 dark:bg-amber-500/20"
        : "bg-rose-500/10 dark:bg-rose-500/20",
      border: hasValidSub ? "border-amber-500/20" : "border-rose-500/25",
    },
    {
      title: "চলতি মেয়াদে ক্রেডিট খরচ",
      value: `${toBengaliDigits(periodCreditsUsed)} ক্রেডিট`,
      subValue: `মোট তৈরি প্রশ্নপত্র: ${toBengaliDigits(examsCreated)}টি`,
      icon: FileSpreadsheet,
      color: "text-emerald-600 dark:text-emerald-400",
      bg: "bg-emerald-500/10 dark:bg-emerald-500/20",
      border: "border-emerald-500/20",
    },
    {
      title: "টিম ও কোচিং ক্যাপাসিটি",
      value: `${toBengaliDigits(teachersUsed)} / ${toBengaliDigits(teacherLimit)} জন`,
      subValue: `শিক্ষার্থী স্লট: ${toBengaliDigits(studentLimit)} জন`,
      icon: Users,
      color: "text-purple-600 dark:text-purple-400",
      bg: "bg-purple-500/10 dark:bg-purple-500/20",
      border: "border-purple-500/20",
    },
  ]

  if (isLoading) {
    return <KpiStatsSkeleton count={4} />
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat, idx) => {
        const Icon = stat.icon
        return (
          <div
            key={idx}
            className={`relative overflow-hidden rounded-2xl bg-card border ${stat.border} p-4 sm:p-5 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-muted-foreground font-body truncate">
                  {stat.title}
                </p>
                <h3
                  className="text-lg sm:text-xl font-bold font-headline text-foreground mt-1 truncate"
                  style={{ fontFamily: '"SolaimanLipi", "Kalpurush", sans-serif' }}
                >
                  {stat.value}
                </h3>
              </div>
              <div
                className={`w-10 h-10 rounded-xl ${stat.bg} ${stat.color} flex items-center justify-center shrink-0`}
              >
                <Icon className="w-5 h-5" />
              </div>
            </div>

            <div className="pt-2 border-t border-border/40 mt-3 flex items-center justify-between gap-2">
              <p className="text-[11px] text-muted-foreground font-body truncate flex items-center gap-1.5 flex-1 min-w-0">
                <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60 shrink-0" />
                <span className="truncate">{stat.subValue}</span>
              </p>
              {idx === 1 && onOpenRechargeModal && (
                <button
                  type="button"
                  onClick={onOpenRechargeModal}
                  className="px-2 py-0.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 text-[10px] font-bold border border-amber-500/30 shrink-0 transition-all cursor-pointer active:scale-95"
                >
                  + রিচার্জ
                </button>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
