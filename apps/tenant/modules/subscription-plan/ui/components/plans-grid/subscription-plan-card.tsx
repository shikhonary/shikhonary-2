"use client"

import React from "react"
import { Check, Zap, Crown, CheckCircle2, Sparkles } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import {
  toBengaliDigits,
  formatBengaliPrice,
  naturalizePlanName,
  naturalizePlanDescription,
  normalizeTenantAcronyms,
} from "@/modules/subscription-plan/utils"
import { formatStorageLimit } from "@/modules/subscription-plan/ui/components/shared/subscription-status-helpers"
import type {
  SubscriptionPlanItem,
  BillingCycle,
} from "@/modules/subscription-plan/types"

interface SubscriptionPlanCardProps {
  plan: SubscriptionPlanItem
  billingCycle: BillingCycle
  isCurrentPlan: boolean
  onSelectPlan: (plan: SubscriptionPlanItem) => void
}

export const SubscriptionPlanCard: React.FC<SubscriptionPlanCardProps> = ({
  plan,
  billingCycle,
  isCurrentPlan,
  onSelectPlan,
}) => {
  const isPopular = plan.isPopular || plan.name === "academy"
  const price =
    billingCycle === "YEARLY" ? plan.yearlyPriceBDT : plan.monthlyPriceBDT
  const periodLabel = billingCycle === "YEARLY" ? "/ বছর" : "/ মাস"

  const qbFeatures = (plan.features as any)?.questionPaperBuilder || {}
  const bullets: string[] = (
    qbFeatures.bulletPointsBn || [
      "সকল শ্রেণি ও বিষয়ের সম্পূর্ণ প্রশ্নভাণ্ডার অ্যাক্সেস",
      "প্রশ্নপত্র তৈরি ও লেআউট নিয়ন্ত্রণ",
      "AI চ্যাটবট অ্যাসিস্ট্যান্ট দিয়ে প্রশ্ন সম্পাদনা",
      "OMR খাতা মূল্যায়ন ও অনলাইন পরীক্ষা",
    ]
  ).map(normalizeTenantAcronyms)

  const creditsIncluded =
    billingCycle === "YEARLY"
      ? (qbFeatures.creditsYearly ?? plan.defaultCreditLimit * 12)
      : (qbFeatures.creditsMonthly ?? plan.defaultCreditLimit)

  const teacherLimit = plan.defaultTeacherLimit || 10
  const studentLimit = plan.defaultStudentLimit || 1000
  const storageDisplay = formatStorageLimit(plan.defaultStorageLimit)

  return (
    <div
      className={`flex flex-col justify-between rounded-2xl border transition-colors bg-card overflow-hidden ${
        isCurrentPlan
          ? "border-primary/70 ring-1 ring-primary/25"
          : isPopular
          ? "border-primary/45 bg-primary/[0.02]"
          : "border-border/70 hover:border-border"
      }`}
    >
      <div className="divide-y divide-border/60">
        {/* Plan Header & Price */}
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-bold text-foreground tracking-normal">
                  {naturalizePlanName(plan.displayName)}
                </h3>
                {plan.name === "campus" && (
                  <Sparkles className="size-4 text-primary shrink-0" />
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed min-h-[36px] line-clamp-2">
                {naturalizePlanDescription(plan.name, plan.description)}
              </p>
            </div>

            {isCurrentPlan ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/15 text-primary text-xs font-semibold shrink-0">
                <CheckCircle2 className="size-3.5" />
                <span>বর্তমান</span>
              </span>
            ) : isPopular ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 text-xs font-semibold shrink-0">
                <Crown className="size-3.5" />
                <span>জনপ্রিয়</span>
              </span>
            ) : null}
          </div>

          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-bold text-foreground tabular-nums tracking-normal">
                {formatBengaliPrice(price)}
              </span>
              <span className="text-xs font-medium text-muted-foreground">
                {periodLabel}
              </span>
            </div>

            {billingCycle === "YEARLY" && price > 0 && (
              <p className="text-xs text-primary font-medium mt-1">
                মাসিক মাত্র{" "}
                {formatBengaliPrice(Math.round(plan.yearlyPriceBDT / 12))}/মাস
                (২ মাস সাশ্রয়)
              </p>
            )}
            <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 mt-1">
              এক দামেই সকল শ্রেণি ও বিষয় উন্মুক্ত
            </p>
          </div>

          {/* Credit Inclusion Strip */}
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 px-3.5 py-2 flex items-center gap-2">
            <Zap className="size-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <p className="text-xs font-semibold text-foreground">
              <span className="text-amber-700 dark:text-amber-300 tabular-nums">
                +{toBengaliDigits(creditsIncluded)} বোনাস ক্রেডিট
              </span>{" "}
              (ওভারেজ ও AI-এর জন্য)
            </p>
          </div>

          {/* Compact Inline Capacity Summary */}
          <p className="text-xs text-muted-foreground tabular-nums">
            {toBengaliDigits(teacherLimit)} শিক্ষক •{" "}
            {toBengaliDigits(studentLimit)} শিক্ষার্থী • {storageDisplay} স্টোরেজ
          </p>
        </div>

        {/* Feature Checklist */}
        <div className="p-5 sm:p-6 space-y-3">
          <p className="text-xs font-semibold text-muted-foreground">
            প্ল্যানের সুবিধাসমূহ
          </p>
          <ul className="space-y-2.5 text-xs text-foreground leading-relaxed">
            {bullets.map((bullet, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="size-4 rounded-full flex items-center justify-center shrink-0 mt-0.5 bg-primary/15 text-primary">
                  <Check className="size-2.5 stroke-[3]" />
                </span>
                <span>{toBengaliDigits(bullet)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Action Footer */}
      <div className="px-5 pb-5 sm:px-6 sm:pb-6 pt-1">
        {isCurrentPlan ? (
          <Button
            disabled
            variant="outline"
            className="w-full h-10 rounded-xl font-semibold text-xs border-primary/30 bg-primary/5 text-primary cursor-default"
          >
            <CheckCircle2 className="size-4 mr-1.5" />
            <span>বর্তমান প্ল্যান সক্রিয়</span>
          </Button>
        ) : (
          <Button
            onClick={() => onSelectPlan(plan)}
            variant={isPopular ? "default" : "outline"}
            className="w-full h-10 rounded-xl font-semibold text-xs cursor-pointer"
          >
            <Zap className="size-4 mr-1.5" />
            <span>এই প্ল্যানটি নির্বাচন করুন</span>
          </Button>
        )}
      </div>
    </div>
  )
}
