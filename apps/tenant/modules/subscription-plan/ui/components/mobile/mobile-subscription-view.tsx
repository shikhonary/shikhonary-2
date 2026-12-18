"use client"

import React, { useState } from "react"
import {
  Plus,
  Coins,
  FileText,
  Sparkles,
  Layers,
  Globe,
  Users,
  GraduationCap,
  HardDrive,
  Download,
  CheckCircle2,
  Clock,
  ArrowDownLeft,
  ArrowUpRight,
  AlertTriangle,
} from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import {
  toBengaliDigits,
  formatBengaliPrice,
  formatBengaliDate,
  formatPaymentMethod,
  formatInvoiceStatus,
  formatTxType,
} from "@/modules/subscription-plan/utils"
import { getSubscriptionStatusSummary } from "../shared/subscription-status-helpers"
import { BillingCycleToggle } from "../plans-grid/billing-cycle-toggle"
import { SubscriptionPlanCard } from "../plans-grid/subscription-plan-card"
import type { CreditTransactionItem } from "../desktop/desktop-usage-billing-ledger"
import type {
  TenantSubscriptionDetails,
  SubscriptionPlanItem,
  BillingCycle,
  InvoiceItem,
} from "@/modules/subscription-plan/types"

interface MobileSubscriptionViewProps {
  subscriptionDetails?: TenantSubscriptionDetails | null
  plans: SubscriptionPlanItem[]
  invoices: InvoiceItem[]
  creditTransactions: CreditTransactionItem[]
  billingCycle: BillingCycle
  onBillingCycleChange: (cycle: BillingCycle) => void
  onSelectPlan: (plan: SubscriptionPlanItem) => void
  onOpenRechargeModal: () => void
  isLoading?: boolean
}

type MobileTab = "plans" | "quota" | "billing"
type BillingSubTab = "invoices" | "credits"

export const MobileSubscriptionView: React.FC<MobileSubscriptionViewProps> = ({
  subscriptionDetails,
  plans,
  invoices,
  creditTransactions,
  billingCycle,
  onBillingCycleChange,
  onSelectPlan,
  onOpenRechargeModal,
  isLoading,
}) => {
  const [activeTab, setActiveTab] = useState<MobileTab>("plans")
  const [billingSubTab, setBillingSubTab] = useState<BillingSubTab>("invoices")

  const summary = getSubscriptionStatusSummary(subscriptionDetails)
  const currentPlanId = subscriptionDetails?.subscription?.planId
  const plan = subscriptionDetails?.subscription?.plan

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
    percentage: Math.min(
      100,
      Math.round(
        ((subscriptionDetails?.usage?.teachers ?? 1) /
          Math.max(1, plan?.defaultTeacherLimit ?? 10)) *
          100
      )
    ),
    unit: "জন",
  }

  const studentsCap = subscriptionDetails?.capacity?.students || {
    used: subscriptionDetails?.usage?.students ?? 0,
    limit: plan?.defaultStudentLimit ?? 1000,
    percentage: Math.min(
      100,
      Math.round(
        ((subscriptionDetails?.usage?.students ?? 0) /
          Math.max(1, plan?.defaultStudentLimit ?? 1000)) *
          100
      )
    ),
    unit: "জন",
  }

  const storageCap = subscriptionDetails?.capacity?.storageMB || {
    used: subscriptionDetails?.usage?.storageMB ?? 25,
    limit: plan?.defaultStorageLimit ?? 500,
    percentage: Math.min(
      100,
      Math.round(
        ((subscriptionDetails?.usage?.storageMB ?? 25) /
          Math.max(1, plan?.defaultStorageLimit ?? 500)) *
          100
      )
    ),
    unit: "MB",
  }

  const capacityMeters = [
    { title: "শিক্ষক ও স্টাফ", icon: Users, ...teachersCap },
    { title: "শিক্ষার্থী সীমা", icon: GraduationCap, ...studentsCap },
    { title: "ক্লাউড স্টোরেজ", icon: HardDrive, ...storageCap },
  ]

  const creditCategories = [
    {
      title: "প্রশ্নপত্র ও পিকার",
      subtitle: `${toBengaliDigits(subscriptionDetails?.usage?.exams ?? 0)}টি প্রশ্নপত্র`,
      icon: FileText,
      creditsSpent: breakdown.questionPapers,
    },
    {
      title: "AI অ্যাসিস্ট্যান্ট",
      subtitle: "স্বয়ংক্রিয় প্রশ্ন ও বিন্যাস",
      icon: Sparkles,
      creditsSpent: breakdown.aiAssistant,
    },
    {
      title: "OMR খাতা মূল্যায়ন",
      subtitle: `${toBengaliDigits(subscriptionDetails?.usage?.omrScans ?? 0)}টি খাতা স্ক্যান`,
      icon: Layers,
      creditsSpent: breakdown.omr,
    },
    {
      title: "অনলাইন পরীক্ষা",
      subtitle: `${toBengaliDigits(subscriptionDetails?.usage?.onlineExams ?? 0)}টি পরীক্ষা`,
      icon: Globe,
      creditsSpent: breakdown.onlineExam,
    },
  ]

  const statusDotClass =
    summary.statusTone === "active"
      ? "bg-primary"
      : summary.statusTone === "trial"
      ? "bg-sky-500"
      : summary.statusTone === "warning"
      ? "bg-amber-500"
      : "bg-destructive"

  return (
    <div className="space-y-4 pb-6 w-full min-w-0">
      {/* 1. Compact Mobile Header (no sticky collision with DashboardHeader) */}
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold text-foreground truncate tracking-normal">
              সাবস্ক্রিপশন
            </h1>
            {!isLoading && (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold bg-muted/70 text-foreground border border-border/60 shrink-0">
                <span className={`size-1.5 rounded-full ${statusDotClass}`} />
                <span>{summary.statusLabel}</span>
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-0.5 truncate">
            প্ল্যান, ক্রেডিট ও বিলিং ব্যবস্থাপনা
          </p>
        </div>

        <Button
          type="button"
          size="sm"
          onClick={onOpenRechargeModal}
          className="h-9 px-3 rounded-xl font-semibold text-xs shrink-0 cursor-pointer"
        >
          <Plus className="size-3.5 mr-1" />
          <span>রিচার্জ</span>
        </Button>
      </header>

      {/* Conditional Credit Lock Alert */}
      {!isLoading && !summary.hasValidSubscription && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-start gap-2.5">
          <AlertTriangle className="size-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-foreground">
              {summary.creditBalance > 0
                ? `${toBengaliDigits(summary.creditBalance)} ক্রেডিট সংরক্ষিত আছে`
                : "সাবস্ক্রিপশন নবায়ন প্রয়োজন"}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
              সকল ফিচার সচল রাখতে নিচ থেকে একটি প্ল্যান চালু করুন।
            </p>
          </div>
        </div>
      )}

      {/* Conditional Referral Bonus Strip */}
      {subscriptionDetails?.pendingReferralBonus && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-start gap-2.5">
          <Sparkles className="size-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-foreground">
              প্রথম সাবস্ক্রিপশনে +
              {toBengaliDigits(
                subscriptionDetails.pendingReferralBonus.bonusCredits || 100
              )}{" "}
              বোনাস ক্রেডিট!
            </p>
            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
              {subscriptionDetails.pendingReferralBonus.referrerName}-এর আমন্ত্রণে
              যেকোনো পেইড প্ল্যানে বোনাস পাবেন।
            </p>
          </div>
        </div>
      )}

      {/* 2. Compact Unified 2×2 Status Grid (~58px/row, gap-px hairline) */}
      {isLoading ? (
        <div className="grid grid-cols-2 gap-px rounded-2xl border border-border/70 bg-border/60 overflow-hidden">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-card px-3.5 py-3 space-y-1.5 animate-pulse">
              <div className="h-3 w-16 bg-muted rounded" />
              <div className="h-4 w-20 bg-muted rounded" />
            </div>
          ))}
        </div>
      ) : (
        <section className="grid grid-cols-2 gap-px rounded-2xl border border-border/70 bg-border/60 overflow-hidden">
          <div className="bg-card px-3.5 py-2.5">
            <span className="text-xs text-muted-foreground block">
              বর্তমান প্ল্যান
            </span>
            <span className="text-sm font-bold text-foreground truncate block mt-0.5">
              {summary.planName}
            </span>
          </div>

          <div className="bg-card px-3.5 py-2.5">
            <span className="text-xs text-muted-foreground block">
              বাকি মেয়াদ
            </span>
            <span className="text-sm font-bold text-foreground tabular-nums block mt-0.5">
              {summary.hasValidSubscription
                ? `${toBengaliDigits(summary.daysRemaining)} দিন`
                : "মেয়াদোত্তীর্ণ"}
            </span>
          </div>

          <div className="bg-card px-3.5 py-2.5">
            <span className="text-xs text-muted-foreground block">
              ক্রেডিট ব্যালেন্স
            </span>
            <span className="text-sm font-bold text-primary tabular-nums block mt-0.5">
              {toBengaliDigits(summary.creditBalance)} ক্রেডিট
            </span>
          </div>

          <div className="bg-card px-3.5 py-2.5">
            <span className="text-xs text-muted-foreground block">
              টিম ও প্রশ্নপত্র
            </span>
            <span className="text-sm font-bold text-foreground tabular-nums block mt-0.5">
              {toBengaliDigits(summary.teachersUsed)}/{toBengaliDigits(summary.teachersLimit)} •{" "}
              {toBengaliDigits(summary.totalPapers)}টি
            </span>
          </div>
        </section>
      )}

      {/* 3. 3-Tab Segmented Switcher */}
      <div
        className="grid grid-cols-3 p-1 rounded-xl bg-muted/60 border border-border/70"
        role="tablist"
      >
        {(
          [
            { id: "plans", label: "প্ল্যানসমূহ" },
            { id: "quota", label: "কোটা" },
            { id: "billing", label: "বিলিং" },
          ] as { id: MobileTab; label: string }[]
        ).map((tab) => {
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                isActive
                  ? "bg-card text-foreground shadow-xs border border-border/60"
                  : "text-muted-foreground border border-transparent"
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Tab 1: Plans */}
      {activeTab === "plans" && (
        <div className="space-y-4">
          <div className="flex justify-center">
            <BillingCycleToggle
              value={billingCycle}
              onChange={onBillingCycleChange}
            />
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-72 rounded-2xl bg-card border border-border/70 p-5 animate-pulse space-y-3"
                >
                  <div className="h-5 w-28 bg-muted rounded" />
                  <div className="h-8 w-24 bg-muted rounded" />
                  <div className="h-14 w-full bg-muted/60 rounded-xl" />
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {plans.map((p) => (
                <SubscriptionPlanCard
                  key={p.id}
                  plan={p}
                  billingCycle={billingCycle}
                  isCurrentPlan={p.id === currentPlanId}
                  onSelectPlan={onSelectPlan}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Quota & Module Usage (single flat hairline surface) */}
      {activeTab === "quota" && (
        <div className="rounded-2xl border border-border/70 bg-card divide-y divide-border/60 overflow-hidden">
          <div className="px-4 py-3 bg-muted/20">
            <h2 className="text-xs font-bold text-foreground">
              প্রতিষ্ঠানের ধারণক্ষমতা
            </h2>
          </div>

          {capacityMeters.map((meter) => {
            const Icon = meter.icon
            const pct = Math.min(100, Math.max(0, meter.percentage || 0))
            return (
              <div key={meter.title} className="px-4 py-3 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-2 font-semibold text-foreground">
                    <Icon className="size-3.5 text-muted-foreground" />
                    <span>{meter.title}</span>
                  </span>
                  <span className="tabular-nums text-muted-foreground">
                    <strong className="text-foreground">
                      {toBengaliDigits(meter.used)}
                    </strong>{" "}
                    / {toBengaliDigits(meter.limit)} {meter.unit}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      pct >= 90
                        ? "bg-destructive"
                        : pct >= 75
                        ? "bg-amber-500"
                        : "bg-primary"
                    }`}
                    style={{ width: `${Math.max(pct, 2)}%` }}
                  />
                </div>
              </div>
            )
          })}

          <div className="px-4 py-3 bg-muted/20 flex items-center justify-between">
            <h2 className="text-xs font-bold text-foreground">
              মডিউলভিত্তিক ক্রেডিট ব্যয়
            </h2>
            <span className="text-xs text-muted-foreground tabular-nums">
              মোট {toBengaliDigits(summary.lifetimeCreditsUsed)} ক্রেডিট
            </span>
          </div>

          {creditCategories.map((cat) => {
            const Icon = cat.icon
            return (
              <div
                key={cat.title}
                className="px-4 py-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className="size-4 text-primary shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground truncate">
                      {cat.title}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {cat.subtitle}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold text-foreground tabular-nums shrink-0">
                  {toBengaliDigits(cat.creditsSpent)} ক্রেডিট
                </span>
              </div>
            )
          })}
        </div>
      )}

      {/* Tab 3: Billing (Invoices + Credit Transactions in one flat surface) */}
      {activeTab === "billing" && (
        <div className="rounded-2xl border border-border/70 bg-card overflow-hidden">
          <div className="grid grid-cols-2 border-b border-border/60 bg-muted/20">
            <button
              type="button"
              onClick={() => setBillingSubTab("invoices")}
              className={`py-3 text-xs font-semibold transition-colors cursor-pointer border-b-2 ${
                billingSubTab === "invoices"
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground"
              }`}
            >
              ইনভয়েস ({toBengaliDigits(invoices.length)})
            </button>
            <button
              type="button"
              onClick={() => setBillingSubTab("credits")}
              className={`py-3 text-xs font-semibold transition-colors cursor-pointer border-b-2 ${
                billingSubTab === "credits"
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground"
              }`}
            >
              ক্রেডিট লেনদেন ({toBengaliDigits(creditTransactions.length)})
            </button>
          </div>

          {billingSubTab === "invoices" ? (
            invoices.length === 0 ? (
              <div className="py-10 px-4 text-center space-y-1.5">
                <FileText className="size-7 mx-auto text-muted-foreground/40" />
                <p className="text-xs font-medium text-foreground">
                  কোনো ইনভয়েস পাওয়া যায়নি
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border/50">
                {invoices.map((inv) => {
                  const statusInfo = formatInvoiceStatus(inv.status)
                  return (
                    <div key={inv.id} className="px-4 py-3.5 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-mono font-semibold text-foreground truncate">
                            {toBengaliDigits(inv.invoiceNumber)}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {formatBengaliDate(inv.periodStart)} –{" "}
                            {formatBengaliDate(inv.periodEnd)}
                          </p>
                        </div>
                        <span className="text-sm font-bold text-foreground tabular-nums shrink-0">
                          {formatBengaliPrice(inv.amount)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${statusInfo.color}`}
                          >
                            {statusInfo.isPaid ? (
                              <CheckCircle2 className="size-3" />
                            ) : (
                              <Clock className="size-3" />
                            )}
                            <span>{statusInfo.label}</span>
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {formatPaymentMethod(inv.paymentMethod)}
                          </span>
                        </div>

                        {inv.pdfUrl && (
                          <a
                            href={inv.pdfUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-primary"
                          >
                            <Download className="size-3.5" />
                            <span>রসিদ</span>
                          </a>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )
          ) : creditTransactions.length === 0 ? (
            <div className="py-10 px-4 text-center space-y-1.5">
              <Coins className="size-7 mx-auto text-muted-foreground/40" />
              <p className="text-xs font-medium text-foreground">
                কোনো ক্রেডিট লেনদেন নেই
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {creditTransactions.map((tx) => {
                const isCreditIn = tx.amount > 0
                return (
                  <div
                    key={tx.id}
                    className="px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`size-7 rounded-lg flex items-center justify-center shrink-0 border ${
                          isCreditIn
                            ? "bg-primary/10 border-primary/20 text-primary"
                            : "bg-muted/60 border-border/60 text-muted-foreground"
                        }`}
                      >
                        {isCreditIn ? (
                          <ArrowDownLeft className="size-3.5" />
                        ) : (
                          <ArrowUpRight className="size-3.5" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">
                          {tx.description}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {formatTxType(tx.type)} •{" "}
                          {formatBengaliDate(tx.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`text-xs font-bold tabular-nums block ${
                          isCreditIn ? "text-primary" : "text-foreground"
                        }`}
                      >
                        {isCreditIn
                          ? `+${toBengaliDigits(tx.amount)}`
                          : toBengaliDigits(tx.amount)}
                      </span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {toBengaliDigits(tx.balance)}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
