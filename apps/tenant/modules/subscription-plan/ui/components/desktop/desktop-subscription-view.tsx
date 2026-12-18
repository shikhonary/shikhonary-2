"use client"

import React from "react"
import {
  Coins,
  Sparkles,
  CalendarClock,
  Crown,
  AlertTriangle,
  Plus,
} from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { toBengaliDigits } from "@/modules/subscription-plan/utils"
import { getSubscriptionStatusSummary } from "../shared/subscription-status-helpers"
import { BillingCycleToggle } from "../plans-grid/billing-cycle-toggle"
import { SubscriptionPlanCard } from "../plans-grid/subscription-plan-card"
import {
  DesktopUsageBillingLedger,
  type CreditTransactionItem,
} from "./desktop-usage-billing-ledger"
import type {
  TenantSubscriptionDetails,
  SubscriptionPlanItem,
  BillingCycle,
  InvoiceItem,
} from "@/modules/subscription-plan/types"

interface DesktopSubscriptionViewProps {
  subscriptionDetails?: TenantSubscriptionDetails | null
  plans: SubscriptionPlanItem[]
  invoices: InvoiceItem[]
  creditTransactions: CreditTransactionItem[]
  currentPlanId?: string
  billingCycle: BillingCycle
  onBillingCycleChange: (cycle: BillingCycle) => void
  onSelectPlan: (plan: SubscriptionPlanItem) => void
  onOpenRechargeModal: () => void
  isSubLoading?: boolean
  isPlansLoading?: boolean
  isInvoicesLoading?: boolean
  isCreditLoading?: boolean
}

export const DesktopSubscriptionView: React.FC<
  DesktopSubscriptionViewProps
> = ({
  subscriptionDetails,
  plans,
  invoices,
  creditTransactions,
  currentPlanId,
  billingCycle,
  onBillingCycleChange,
  onSelectPlan,
  onOpenRechargeModal,
  isSubLoading,
  isPlansLoading,
  isInvoicesLoading,
  isCreditLoading,
}) => {
  const summary = getSubscriptionStatusSummary(subscriptionDetails)

  const statusBadgeClasses =
    summary.statusTone === "active"
      ? "bg-primary/15 text-primary border-primary/25"
      : summary.statusTone === "trial"
      ? "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/25"
      : summary.statusTone === "warning"
      ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25"
      : "bg-destructive/15 text-destructive border-destructive/25"

  return (
    <div className="space-y-7 max-w-7xl mx-auto w-full min-w-0">
      {/* 1. Editorial Header */}
      <header className="flex items-end justify-between gap-4 pb-1">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl font-bold text-foreground tracking-normal">
              সাবস্ক্রিপশন ও বিলিং
            </h1>
            {!isSubLoading && (
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusBadgeClasses}`}
              >
                <span className="size-1.5 rounded-full bg-current" />
                <span>{summary.statusLabel}</span>
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            প্ল্যান পরিবর্তন, AI ক্রেডিট রিচার্জ, কোটা এবং ইনভয়েস ব্যবস্থাপনা
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            type="button"
            onClick={onOpenRechargeModal}
            className="h-10 px-4 rounded-xl font-semibold text-xs cursor-pointer"
          >
            <Plus className="size-4 mr-1.5" />
            <span>ক্রেডিট রিচার্জ</span>
          </Button>
        </div>
      </header>

      {/* Conditional Expired / Credit Lock Notice */}
      {!isSubLoading && !summary.hasValidSubscription && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <AlertTriangle className="size-5 text-amber-600 dark:text-amber-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-bold text-foreground">
                {summary.creditBalance > 0
                  ? `সাবস্ক্রিপশন সক্রিয় নেই — আপনার ${toBengaliDigits(summary.creditBalance)} ক্রেডিট নিরাপদে সংরক্ষিত আছে`
                  : "সাবস্ক্রিপশন নবায়ন প্রয়োজন"}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                নিচের যেকোনো একটি সক্রিয় প্ল্যান চালু করলে আপনার সংরক্ষিত ক্রেডিট ও সকল ফিচার পুনরায় সচল হবে।
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Conditional Pending Referral Offer Banner */}
      {subscriptionDetails?.pendingReferralBonus && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Sparkles className="size-4" />
            </div>
            <div className="min-w-0">
              <h4 className="font-bold text-sm text-foreground">
                রেফারেল অফার: প্রথম সাবস্ক্রিপশনে{" "}
                {toBengaliDigits(
                  subscriptionDetails.pendingReferralBonus.bonusCredits || 100
                )}{" "}
                বোনাস ক্রেডিট!
              </h4>
              <p className="text-xs text-muted-foreground mt-0.5">
                {subscriptionDetails.pendingReferralBonus.referrerName}-এর
                আমন্ত্রণে যুক্ত থাকায় প্রথম পেইড প্ল্যানে সাবস্ক্রিপশন করলেই বোনাস
                ক্রেডিট ওয়ালেটে যুক্ত হবে।
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-700 dark:text-amber-300 shrink-0">
            +
            {toBengaliDigits(
              subscriptionDetails.pendingReferralBonus.bonusCredits || 100
            )}{" "}
            বোনাস
          </span>
        </div>
      )}

      {/* 2. Unified 3-Cell Hairline Status Strip */}
      {isSubLoading ? (
        <div className="grid grid-cols-3 gap-px rounded-2xl border border-border/70 bg-border/60 overflow-hidden">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-card p-5 space-y-2 animate-pulse">
              <div className="h-3 w-20 bg-muted rounded" />
              <div className="h-6 w-28 bg-muted rounded" />
              <div className="h-3 w-24 bg-muted/70 rounded" />
            </div>
          ))}
        </div>
      ) : (
        <section className="grid grid-cols-3 divide-x divide-border/60 rounded-2xl border border-border/70 bg-card overflow-hidden">
          {/* Cell 1: Current Plan */}
          <div className="p-5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Crown className="size-3.5 text-primary" />
              <span>বর্তমান প্ল্যান</span>
            </div>
            <p className="text-lg font-bold text-foreground truncate tracking-normal">
              {summary.planName}
            </p>
            <p className="text-xs text-muted-foreground">
              {summary.billingCycleLabel} বিলিং সাইকেল
            </p>
          </div>

          {/* Cell 2: Expiry & Renewal */}
          <div className="p-5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <CalendarClock className="size-3.5 text-muted-foreground" />
              <span>মেয়াদ ও নবায়ন</span>
            </div>
            <p className="text-lg font-bold text-foreground tabular-nums tracking-normal">
              {summary.hasValidSubscription
                ? `বাকি ${toBengaliDigits(summary.daysRemaining)} দিন`
                : "মেয়াদোত্তীর্ণ"}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              মেয়াদ: {summary.periodEndLabel}
            </p>
          </div>

          {/* Cell 3: Credit Balance */}
          <div className="p-5 space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Coins className="size-3.5 text-amber-500" />
                <span>AI ক্রেডিট ব্যালেন্স</span>
              </span>
              <button
                type="button"
                onClick={onOpenRechargeModal}
                className="text-xs font-semibold text-primary hover:underline cursor-pointer"
              >
                রিচার্জ
              </button>
            </div>
            <p className="text-lg font-bold text-foreground tabular-nums tracking-normal">
              {toBengaliDigits(summary.creditBalance)}{" "}
              <span className="text-xs font-medium text-muted-foreground">
                ক্রেডিট
              </span>
            </p>
            <p className="text-xs text-muted-foreground">
              সর্বমোট ব্যয়: {toBengaliDigits(summary.lifetimeCreditsUsed)} ক্রেডিট
            </p>
          </div>
        </section>
      )}

      {/* 3. Plan Comparison Deck */}
      <section className="space-y-5">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h2 className="text-lg font-bold text-foreground tracking-normal">
              সাবস্ক্রিপশন প্ল্যানসমূহ
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              প্রতিষ্ঠানের চাহিদা অনুযায়ী সঠিক প্ল্যান নির্বাচন করুন এবং যেকোনো
              সময় আপগ্রেড করুন
            </p>
          </div>

          <BillingCycleToggle
            value={billingCycle}
            onChange={onBillingCycleChange}
          />
        </div>

        {isPlansLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-[460px] rounded-2xl bg-card border border-border/70 p-6 animate-pulse space-y-4"
              >
                <div className="h-6 w-32 bg-muted rounded" />
                <div className="h-9 w-28 bg-muted rounded" />
                <div className="h-16 w-full bg-muted/60 rounded-xl" />
                <div className="space-y-2.5 pt-4">
                  {[1, 2, 3, 4].map((j) => (
                    <div key={j} className="h-4 w-full bg-muted/50 rounded" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
            {plans.map((plan) => (
              <SubscriptionPlanCard
                key={plan.id}
                plan={plan}
                billingCycle={billingCycle}
                isCurrentPlan={plan.id === currentPlanId}
                onSelectPlan={onSelectPlan}
              />
            ))}
          </div>
        )}
      </section>

      {/* 4. Unified Flat Usage & Billing Ledger (Quota | Invoices | Credit Transactions) */}
      <DesktopUsageBillingLedger
        subscriptionDetails={subscriptionDetails}
        invoices={invoices}
        creditTransactions={creditTransactions}
        isInvoicesLoading={isInvoicesLoading}
        isCreditLoading={isCreditLoading}
        onOpenRechargeModal={onOpenRechargeModal}
      />
    </div>
  )
}
