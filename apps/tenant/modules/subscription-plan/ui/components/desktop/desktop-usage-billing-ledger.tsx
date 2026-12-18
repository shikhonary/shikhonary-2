"use client"

import React, { useState } from "react"
import {
  FileText,
  Sparkles,
  Layers,
  Globe,
  Coins,
  Users,
  GraduationCap,
  HardDrive,
  Receipt,
  Download,
  CheckCircle2,
  Clock,
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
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
import type {
  TenantSubscriptionDetails,
  InvoiceItem,
} from "@/modules/subscription-plan/types"

export interface CreditTransactionItem {
  id: string
  type: string
  amount: number
  balance: number
  description: string
  createdAt: string | Date
}

interface DesktopUsageBillingLedgerProps {
  subscriptionDetails?: TenantSubscriptionDetails | null
  invoices: InvoiceItem[]
  creditTransactions: CreditTransactionItem[]
  isInvoicesLoading?: boolean
  isCreditLoading?: boolean
  onOpenRechargeModal: () => void
}

type LedgerTab = "usage" | "invoices" | "credits"

export const DesktopUsageBillingLedger: React.FC<
  DesktopUsageBillingLedgerProps
> = ({
  subscriptionDetails,
  invoices,
  creditTransactions,
  isInvoicesLoading,
  isCreditLoading,
  onOpenRechargeModal,
}) => {
  const [activeTab, setActiveTab] = useState<LedgerTab>("usage")

  const plan = subscriptionDetails?.subscription?.plan
  const creditBalance =
    subscriptionDetails?.quotas?.credits?.balance ??
    subscriptionDetails?.usage?.credits ??
    0
  const lifetimeSpent = subscriptionDetails?.quotas?.credits?.usedTotal ?? 0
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
    remaining: Math.max(
      0,
      (plan?.defaultTeacherLimit ?? 10) -
        (subscriptionDetails?.usage?.teachers ?? 1)
    ),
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
    remaining: plan?.defaultStudentLimit ?? 1000,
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
    remaining: Math.max(
      0,
      (plan?.defaultStorageLimit ?? 500) -
        (subscriptionDetails?.usage?.storageMB ?? 25)
    ),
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

  const creditCategories = [
    {
      title: "প্রশ্নপত্র ও পিকার",
      subtitle: `${toBengaliDigits(subscriptionDetails?.usage?.exams ?? 0)}টি প্রশ্নপত্র তৈরি`,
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
      subtitle: `${toBengaliDigits(subscriptionDetails?.usage?.onlineExams ?? 0)}টি পরীক্ষা হোস্ট`,
      icon: Globe,
      creditsSpent: breakdown.onlineExam,
    },
  ]

  const capacityMeters = [
    {
      title: "শিক্ষক ও স্টাফ আসন",
      subtitle: "প্রতিষ্ঠান টিম ক্যাপাসিটি",
      icon: Users,
      ...teachersCap,
    },
    {
      title: "শিক্ষার্থী ধারণক্ষমতা",
      subtitle: "কোচিং ম্যানেজমেন্ট মডিউল",
      icon: GraduationCap,
      ...studentsCap,
    },
    {
      title: "ক্লাউড ফাইল স্টোরেজ",
      subtitle: "নথি ও মিডিয়া সংরক্ষণ",
      icon: HardDrive,
      ...storageCap,
    },
  ]

  const tabs: { id: LedgerTab; label: string; count?: number; icon: React.ElementType }[] = [
    { id: "usage", label: "কোটা ও ব্যবহার", icon: BarChart3 },
    { id: "invoices", label: "ইনভয়েস", count: invoices.length, icon: Receipt },
    {
      id: "credits",
      label: "ক্রেডিট লেনদেন",
      count: creditTransactions.length,
      icon: Coins,
    },
  ]

  return (
    <section className="rounded-2xl border border-border/70 bg-card overflow-hidden">
      {/* Unified Ledger Tab Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 border-b border-border/60 bg-muted/20">
        <div className="flex items-center gap-1" role="tablist">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`relative inline-flex items-center gap-2 px-3.5 py-3.5 text-sm font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon
                  className={`size-4 ${isActive ? "text-primary" : "text-muted-foreground"}`}
                />
                <span>{tab.label}</span>
                {typeof tab.count === "number" && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-medium tabular-nums ${
                      isActive
                        ? "bg-primary/15 text-primary"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {toBengaliDigits(tab.count)}
                  </span>
                )}
                {isActive && (
                  <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-primary" />
                )}
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-3 py-2.5 text-xs text-muted-foreground">
          <span>
            অবশিষ্ট ক্রেডিট:{" "}
            <strong className="text-foreground font-semibold tabular-nums">
              {toBengaliDigits(creditBalance)}
            </strong>
          </span>
          <span className="text-border">•</span>
          <span>
            মোট ব্যয়:{" "}
            <strong className="text-foreground font-semibold tabular-nums">
              {toBengaliDigits(lifetimeSpent)}
            </strong>
          </span>
        </div>
      </div>

      {/* Tab 1: Quota & Usage (2-column flat hairline layout, zero nested cards) */}
      {activeTab === "usage" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 lg:divide-x divide-y lg:divide-y-0 divide-border/60">
          {/* Left: Module Credit Breakdown */}
          <div className="divide-y divide-border/60">
            <div className="px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-foreground">
                  মডিউলভিত্তিক ক্রেডিট ব্যয়
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  কোন ফিচারে কত ক্রেডিট ব্যবহৃত হয়েছে
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onOpenRechargeModal}
                className="h-8 px-2.5 text-xs font-semibold text-primary hover:text-primary cursor-pointer"
              >
                রিচার্জ করুন
              </Button>
            </div>

            {creditCategories.map((cat) => {
              const Icon = cat.icon
              return (
                <div
                  key={cat.title}
                  className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-muted/20 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="size-9 rounded-xl bg-muted/60 border border-border/50 flex items-center justify-center shrink-0 text-primary">
                      <Icon className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {cat.title}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {cat.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-sm font-bold text-foreground tabular-nums block">
                      {toBengaliDigits(cat.creditsSpent)}
                    </span>
                    <span className="text-xs text-muted-foreground">ক্রেডিট</span>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Right: Institution Capacity Meters */}
          <div className="divide-y divide-border/60">
            <div className="px-6 py-4">
              <h3 className="text-sm font-bold text-foreground">
                প্রতিষ্ঠানের ধারণক্ষমতা ও কোটা
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                বর্তমান প্ল্যান অনুযায়ী শিক্ষক, শিক্ষার্থী ও স্টোরেজ ব্যবহার
              </p>
            </div>

            {capacityMeters.map((meter) => {
              const Icon = meter.icon
              const pct = Math.min(100, Math.max(0, meter.percentage || 0))
              return (
                <div key={meter.title} className="px-6 py-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="size-8 rounded-lg bg-muted/60 border border-border/50 flex items-center justify-center shrink-0 text-muted-foreground">
                        <Icon className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {meter.title}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {meter.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0 text-xs">
                      <strong className="text-sm font-bold text-foreground tabular-nums">
                        {toBengaliDigits(meter.used)}
                      </strong>
                      <span className="text-muted-foreground tabular-nums">
                        {" "}
                        / {toBengaliDigits(meter.limit)} {meter.unit}
                      </span>
                    </div>
                  </div>

                  <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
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
          </div>
        </div>
      )}

      {/* Tab 2: Invoices */}
      {activeTab === "invoices" && (
        <div>
          {isInvoicesLoading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-12 rounded-xl bg-muted/40 animate-pulse"
                />
              ))}
            </div>
          ) : invoices.length === 0 ? (
            <div className="py-12 px-6 text-center text-muted-foreground space-y-2">
              <FileText className="size-8 mx-auto text-muted-foreground/40" />
              <p className="text-sm font-medium text-foreground">
                কোনো ইনভয়েস পাওয়া যায়নি
              </p>
              <p className="text-xs text-muted-foreground">
                সাবস্ক্রিপশন বা ক্রেডিট প্যাকেজ ক্রয়ের পর ইনভয়েস এখানে যুক্ত হবে।
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-border/60 bg-muted/15 text-muted-foreground font-semibold">
                    <th className="py-3 pl-6 pr-3">ইনভয়েস নম্বর</th>
                    <th className="py-3 px-3">বিলিং পিরিয়ড</th>
                    <th className="py-3 px-3">পেমেন্ট মাধ্যম</th>
                    <th className="py-3 px-3 text-right">মোট পরিমাণ</th>
                    <th className="py-3 px-3 text-center">স্ট্যাটাস</th>
                    <th className="py-3 pl-3 pr-6 text-right">রসিদ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {invoices.map((inv) => {
                    const statusInfo = formatInvoiceStatus(inv.status)
                    return (
                      <tr
                        key={inv.id}
                        className="hover:bg-muted/20 transition-colors"
                      >
                        <td className="py-3.5 pl-6 pr-3 font-mono font-medium text-foreground">
                          {toBengaliDigits(inv.invoiceNumber)}
                        </td>
                        <td className="py-3.5 px-3 text-muted-foreground">
                          {formatBengaliDate(inv.periodStart)} –{" "}
                          {formatBengaliDate(inv.periodEnd)}
                        </td>
                        <td className="py-3.5 px-3 text-foreground">
                          {formatPaymentMethod(inv.paymentMethod)}
                        </td>
                        <td className="py-3.5 px-3 text-right font-bold text-foreground tabular-nums">
                          {formatBengaliPrice(inv.amount)}
                        </td>
                        <td className="py-3.5 px-3 text-center">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusInfo.color}`}
                          >
                            {statusInfo.isPaid ? (
                              <CheckCircle2 className="size-3" />
                            ) : (
                              <Clock className="size-3" />
                            )}
                            <span>{statusInfo.label}</span>
                          </span>
                        </td>
                        <td className="py-3.5 pl-3 pr-6 text-right">
                          {inv.pdfUrl ? (
                            <Button
                              asChild
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2.5 text-xs font-semibold cursor-pointer"
                            >
                              <a
                                href={inv.pdfUrl}
                                target="_blank"
                                rel="noreferrer"
                              >
                                <Download className="size-3.5 mr-1" />
                                <span>ডাউনলোড</span>
                              </a>
                            </Button>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              উপলব্ধ নয়
                            </span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Credit Transactions */}
      {activeTab === "credits" && (
        <div>
          {isCreditLoading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-12 rounded-xl bg-muted/40 animate-pulse"
                />
              ))}
            </div>
          ) : creditTransactions.length === 0 ? (
            <div className="py-12 px-6 text-center text-muted-foreground space-y-2">
              <Coins className="size-8 mx-auto text-muted-foreground/40" />
              <p className="text-sm font-medium text-foreground">
                কোনো ক্রেডিট লেনদেন নেই
              </p>
              <p className="text-xs text-muted-foreground">
                ক্রেডিট রিচার্জ বা ফিচার ব্যবহারের হিসাব এখানে দেখা যাবে।
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {creditTransactions.map((tx) => {
                const isCreditIn = tx.amount > 0
                return (
                  <div
                    key={tx.id}
                    className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-muted/20 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`size-9 rounded-xl flex items-center justify-center shrink-0 border ${
                          isCreditIn
                            ? "bg-primary/10 border-primary/20 text-primary"
                            : "bg-muted/60 border-border/60 text-muted-foreground"
                        }`}
                      >
                        {isCreditIn ? (
                          <ArrowDownLeft className="size-4" />
                        ) : (
                          <ArrowUpRight className="size-4" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {tx.description}
                        </p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                          <span>{formatTxType(tx.type)}</span>
                          <span>•</span>
                          <span>{formatBengaliDate(tx.createdAt)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`text-sm font-bold tabular-nums block ${
                          isCreditIn ? "text-primary" : "text-foreground"
                        }`}
                      >
                        {isCreditIn
                          ? `+${toBengaliDigits(tx.amount)}`
                          : toBengaliDigits(tx.amount)}{" "}
                        ক্রেডিট
                      </span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        ব্যালেন্স: {toBengaliDigits(tx.balance)}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
