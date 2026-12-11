"use client"

import React from "react"
import { FileText, Sparkles, Layers, Globe, Coins, Users, GraduationCap, HardDrive, Lock, ShieldCheck } from "lucide-react"
import { toBengaliDigits } from "@/modules/subscription-plan/utils"
import type { TenantSubscriptionDetails } from "@/modules/subscription-plan/types"

interface ResourceQuotaMetersProps {
  subscriptionDetails?: TenantSubscriptionDetails | null
}

export const ResourceQuotaMeters: React.FC<ResourceQuotaMetersProps> = ({
  subscriptionDetails,
}) => {
  const quotas = subscriptionDetails?.quotas
  const plan = subscriptionDetails?.subscription?.plan
  const sub = subscriptionDetails?.subscription
  const hasValidSub =
    subscriptionDetails?.hasValidSubscription ??
    (sub?.status === "ACTIVE" || sub?.status === "TRIALING")

  const creditBalance = quotas?.credits?.balance ?? subscriptionDetails?.usage?.credits ?? 0
  const lifetimeSpent = quotas?.credits?.usedTotal ?? 0
  const breakdown = subscriptionDetails?.creditBreakdown || {
    questionPapers: 0,
    aiAssistant: 0,
    omr: 0,
    onlineExam: 0,
    other: 0,
    totalPeriodUsed: 0,
  }

  const teachersCap = subscriptionDetails?.capacity?.teachers || {
    used: subscriptionDetails?.usage?.teachers ?? 1,
    limit: plan?.defaultTeacherLimit ?? 10,
    remaining: Math.max(0, (plan?.defaultTeacherLimit ?? 10) - (subscriptionDetails?.usage?.teachers ?? 1)),
    percentage: 0,
    unit: "জন",
  }

  const studentsCap = subscriptionDetails?.capacity?.students || {
    used: subscriptionDetails?.usage?.students ?? 0,
    limit: plan?.defaultStudentLimit ?? 1000,
    remaining: plan?.defaultStudentLimit ?? 1000,
    percentage: 0,
    unit: "জন",
  }

  const storageCap = subscriptionDetails?.capacity?.storageMB || {
    used: subscriptionDetails?.usage?.storageMB ?? 25,
    limit: plan?.defaultStorageLimit ?? 500,
    remaining: Math.max(0, (plan?.defaultStorageLimit ?? 500) - (subscriptionDetails?.usage?.storageMB ?? 25)),
    percentage: 5,
    unit: "MB",
  }

  const creditCategories = [
    {
      title: "প্রশ্নপত্র ও পিকার",
      subtitle: `${toBengaliDigits(subscriptionDetails?.usage?.exams ?? 0)}টি প্রশ্নপত্র তৈরি`,
      icon: FileText,
      creditsSpent: breakdown.questionPapers,
      color: "text-indigo-600 dark:text-indigo-400",
      bg: "bg-indigo-500/10",
    },
    {
      title: "AI অ্যাসিস্ট্যান্ট",
      subtitle: "স্বয়ংক্রিয় প্রশ্ন ও বিন্যাস",
      icon: Sparkles,
      creditsSpent: breakdown.aiAssistant,
      color: "text-purple-600 dark:text-purple-400",
      bg: "bg-purple-500/10",
    },
    {
      title: "OMR খাতা মূল্যায়ন",
      subtitle: `${toBengaliDigits(subscriptionDetails?.usage?.omrScans ?? 0)}টি খাতা স্ক্যান`,
      icon: Layers,
      creditsSpent: breakdown.omr,
      color: "text-emerald-600 dark:text-emerald-400",
      bg: "bg-emerald-500/10",
    },
    {
      title: "অনলাইন পরীক্ষা",
      subtitle: `${toBengaliDigits(subscriptionDetails?.usage?.onlineExams ?? 0)}টি পরীক্ষা হোস্ট`,
      icon: Globe,
      creditsSpent: breakdown.onlineExam,
      color: "text-blue-600 dark:text-blue-400",
      bg: "bg-blue-500/10",
    },
  ]

  const capacityMeters = [
    {
      title: "শিক্ষক ও স্টাফ আসন",
      subtitle: "বর্তমান প্রতিষ্ঠান টিম ক্যাপাসিটি",
      icon: Users,
      ...teachersCap,
      color: "bg-indigo-600",
      textColor: "text-indigo-600 dark:text-indigo-400",
    },
    {
      title: "শিক্ষার্থী ধারণক্ষমতা",
      subtitle: "কোচিং ম্যানেজমেন্ট মডিউলের জন্য নির্ধারিত",
      icon: GraduationCap,
      ...studentsCap,
      color: "bg-emerald-600",
      textColor: "text-emerald-600 dark:text-emerald-400",
    },
    {
      title: "ক্লাউড ফাইল স্টোরেজ",
      subtitle: "নথি ও মিডিয়া সংরক্ষণ ক্ষমতা",
      icon: HardDrive,
      ...storageCap,
      color: "bg-sky-600",
      textColor: "text-sky-600 dark:text-sky-400",
    },
  ]

  return (
    <div className="space-y-6">
      {/* 1. Credit Wallet Policy & Breakdown Card */}
      <div className="rounded-2xl md:rounded-3xl bg-card border border-border/60 p-4 sm:p-6 md:p-8 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-border/50 gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-bold font-headline text-foreground">
              মডিউলভিত্তিক ক্রেডিট ব্যবহার (লিমিটমুক্ত)
            </h3>
            <p className="text-xs text-muted-foreground font-body mt-0.5">
              ওয়ালেট ক্রেডিটের কোনো মেয়াদ নেই — সক্রিয় সাবস্ক্রিপশন থাকা অবস্থায় যেকোনো ফিচারে স্বাধীনভাবে ব্যবহার করা যায়
            </p>
          </div>

          <div
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold shrink-0 ${
              hasValidSub
                ? "bg-amber-500/10 border-amber-500/20 text-amber-800 dark:text-amber-300"
                : "bg-rose-500/10 border-rose-500/25 text-rose-700 dark:text-rose-300"
            }`}
          >
            {hasValidSub ? (
              <Coins className="w-4 h-4 text-amber-600 shrink-0" />
            ) : (
              <Lock className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>
              {hasValidSub ? "কার্যকর ব্যালেন্স: " : "সংরক্ষিত (লকড): "}
              <strong
                className="font-solaiman text-sm"
                style={{ fontFamily: '"SolaimanLipi", "Kalpurush", sans-serif' }}
              >
                {toBengaliDigits(creditBalance)}
              </strong>
            </span>
          </div>
        </div>

        {/* Subscription-locked notice if inactive */}
        <div
          className={`p-3.5 rounded-2xl border flex items-start sm:items-center justify-between gap-3 text-xs font-body ${
            hasValidSub
              ? "bg-emerald-500/5 border-emerald-500/20 text-emerald-800 dark:text-emerald-300"
              : "bg-rose-500/5 border-rose-500/25 text-rose-800 dark:text-rose-200"
          }`}
        >
          <div className="flex items-start sm:items-center gap-2.5">
            {hasValidSub ? (
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5 sm:mt-0" />
            ) : (
              <Lock className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5 sm:mt-0" />
            )}
            <span>
              {hasValidSub
                ? `আপনার সাবস্ক্রিপশন সক্রিয় রয়েছে। ওয়ালেটের ${toBengaliDigits(creditBalance)} ক্রেডিট মেয়াদহীন এবং সম্পূর্ণ ব্যবহারযোগ্য (এ পর্যন্ত মোট খরচ: ${toBengaliDigits(lifetimeSpent)} ক্রেডিট)।`
                : `আপনার ${toBengaliDigits(creditBalance)} ক্রেডিট নিরাপদে সংরক্ষিত আছে (কখনো নষ্ট হবে না)। পুনরায় ক্রেডিট ব্যবহার করতে সাবস্ক্রিপশন সচল করুন।`}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 md:gap-4">
          {creditCategories.map((cat, idx) => {
            const Icon = cat.icon
            return (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-muted/20 border border-border/50 space-y-2.5 flex flex-col justify-between"
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-9 h-9 rounded-xl ${cat.bg} ${cat.color} flex items-center justify-center shrink-0`}
                  >
                    <Icon className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs sm:text-sm font-bold font-headline text-foreground truncate">
                      {cat.title}
                    </h4>
                    <p className="text-[11px] text-muted-foreground font-body truncate">
                      {cat.subtitle}
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-border/40 flex items-center justify-between text-xs font-body">
                  <span className="text-muted-foreground">এই মেয়াদে খরচ:</span>
                  <strong
                    className="font-solaiman font-bold text-foreground text-sm"
                    style={{ fontFamily: '"SolaimanLipi", "Kalpurush", sans-serif' }}
                  >
                    {toBengaliDigits(cat.creditsSpent)} ক্রেডিট
                  </strong>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* 2. Institution & Coaching Capacity Card */}
      <div className="rounded-2xl md:rounded-3xl bg-card border border-border/60 p-4 sm:p-6 md:p-8 shadow-xs space-y-5">
        <div className="pb-3 border-b border-border/50">
          <h3 className="text-base sm:text-lg font-bold font-headline text-foreground">
            প্রতিষ্ঠান ও কোচিং ক্যাপাসিটি
          </h3>
          <p className="text-xs text-muted-foreground font-body mt-0.5">
            বর্তমান প্ল্যান অনুযায়ী শিক্ষক/স্টাফ, শিক্ষার্থী ধারণক্ষমতা ও স্টোরেজ সীমা
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
          {capacityMeters.map((meter, idx) => {
            const Icon = meter.icon
            return (
              <div
                key={idx}
                className="p-4 sm:p-5 rounded-2xl bg-muted/20 border border-border/40 space-y-3"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl bg-muted/60 ${meter.textColor} flex items-center justify-center shrink-0`}
                    >
                      <Icon className="w-4.5 h-4.5" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold font-headline text-foreground truncate">
                        {meter.title}
                      </h4>
                      <p className="text-[11px] text-muted-foreground font-body truncate">
                        {meter.subtitle}
                      </p>
                    </div>
                  </div>
                  <span
                    className="text-xs font-bold text-muted-foreground font-solaiman px-2 py-0.5 rounded-md bg-muted/50 border border-border/30 shrink-0"
                    style={{ fontFamily: '"SolaimanLipi", "Kalpurush", sans-serif' }}
                  >
                    {toBengaliDigits(meter.percentage)}%
                  </span>
                </div>

                <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${meter.color}`}
                    style={{ width: `${meter.percentage}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-xs font-body pt-0.5">
                  <span className="text-muted-foreground">
                    ব্যবহৃত:{" "}
                    <strong className="text-foreground font-solaiman">
                      {toBengaliDigits(meter.used)} {meter.unit}
                    </strong>
                  </span>
                  <span className="text-muted-foreground">
                    সীমা:{" "}
                    <strong className="text-foreground font-solaiman">
                      {toBengaliDigits(meter.limit)} {meter.unit}
                    </strong>
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
