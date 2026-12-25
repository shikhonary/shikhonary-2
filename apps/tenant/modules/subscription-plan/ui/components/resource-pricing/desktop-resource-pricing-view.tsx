"use client"

import React from "react"
import Link from "next/link"
import {
  Coins,
  Calculator,
  Search,
  Plus,
  Minus,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  FileText,
  TrendingUp,
  X,
  HelpCircle,
} from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { toBengaliDigits } from "@/modules/subscription-plan/utils"
import {
  getCategoryLabel,
  type QuestionTypePricingItem,
  type PricingCategory,
  type SelectedEstimateRow,
} from "./pricing-helpers"

interface DesktopResourcePricingViewProps {
  creditBalance: number
  isBalanceLoading?: boolean
  isPricingLoading?: boolean
  filteredQuestionTypes: QuestionTypePricingItem[]
  categoryCounts: Record<PricingCategory, number>
  activeCategory: PricingCategory
  onCategoryChange: (cat: PricingCategory) => void
  searchQuery: string
  onSearchChange: (value: string) => void
  calculatorCounts: Record<string, number>
  estimateRows: SelectedEstimateRow[]
  totalQuestions: number
  totalCredits: number
  onUpdateCount: (id: string, delta: number) => void
  onResetCalculator: () => void
  onOpenRechargeModal: () => void
}

const CATEGORIES: PricingCategory[] = ["all", "creative", "objective", "grammar"]

export const DesktopResourcePricingView: React.FC<
  DesktopResourcePricingViewProps
> = ({
  creditBalance,
  isBalanceLoading,
  isPricingLoading,
  filteredQuestionTypes,
  categoryCounts,
  activeCategory,
  onCategoryChange,
  searchQuery,
  onSearchChange,
  calculatorCounts,
  estimateRows,
  totalQuestions,
  totalCredits,
  onUpdateCount,
  onResetCalculator,
  onOpenRechargeModal,
}) => {
  const hasSufficientBalance = creditBalance >= totalCredits
  const deficit = Math.max(0, totalCredits - creditBalance)

  return (
    <div className="space-y-6 max-w-7xl mx-auto w-full min-w-0">
      {/* 1. Editorial Header */}
      <header className="flex items-end justify-between gap-4 pb-1">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold text-foreground tracking-normal">
              ক্রেডিট মূল্যতালিকা
            </h1>
            {!isBalanceLoading && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25 tabular-nums">
                <Coins className="size-3.5 text-amber-500" />
                <span>ব্যালেন্স: {toBengaliDigits(creditBalance)} ক্রেডিট</span>
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            মাসিক প্ল্যানের লিমিটের ভেতরে প্রশ্নপত্র, এডিট, OMR ও পরীক্ষা ফ্রি (০ ক্রেডিট) — লিমিট শেষ হলে শুধু অতিরিক্ত ও AI ব্যবহারে ক্রেডিট কাটে
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            variant="outline"
            asChild
            className="h-10 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            <Link href="/credits">
              <TrendingUp className="size-4 mr-1.5 text-primary" />
              <span>ক্রেডিট হিস্ট্রি</span>
            </Link>
          </Button>

          <Button
            type="button"
            onClick={onOpenRechargeModal}
            className="h-10 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            <Plus className="size-4 mr-1.5" />
            <span>ক্রেডিট রিচার্জ</span>
          </Button>
        </div>
      </header>

      {/* Limit-First Hybrid Overage Rate Strip */}
      <div className="grid grid-cols-4 gap-3 rounded-2xl border border-primary/20 bg-primary/[0.03] p-4">
        <div className="rounded-xl bg-card border border-border/60 p-3">
          <p className="text-xs text-muted-foreground">অতিরিক্ত প্রশ্নপত্র</p>
          <p className="text-base font-bold text-foreground tabular-nums mt-0.5">১০ ক্রেডিট <span className="text-xs font-normal text-muted-foreground">/ পেপার</span></p>
        </div>
        <div className="rounded-xl bg-card border border-border/60 p-3">
          <p className="text-xs text-muted-foreground">অতিরিক্ত OMR খাতা</p>
          <p className="text-base font-bold text-foreground tabular-nums mt-0.5">০.৫ ক্রেডিট <span className="text-xs font-normal text-muted-foreground">/ খাতা</span></p>
        </div>
        <div className="rounded-xl bg-card border border-border/60 p-3">
          <p className="text-xs text-muted-foreground">অতিরিক্ত অনলাইন এক্সাম</p>
          <p className="text-base font-bold text-foreground tabular-nums mt-0.5">২০ ক্রেডিট <span className="text-xs font-normal text-muted-foreground">/ পরীক্ষা</span></p>
        </div>
        <div className="rounded-xl bg-card border border-border/60 p-3">
          <p className="text-xs text-muted-foreground">অতিরিক্ত AI পেপার</p>
          <p className="text-base font-bold text-foreground tabular-nums mt-0.5">২৫ ক্রেডিট <span className="text-xs font-normal text-muted-foreground">/ পেপার</span></p>
        </div>
      </div>

      {/* 2. Studio Workspace: 8-Col Flat Rate Ledger + 4-Col Sticky Estimator */}
      <div className="grid grid-cols-12 gap-6 items-stretch">
        {/* Left: Flat Hairline Rate Ledger */}
        <section className="col-span-8 min-w-0">
          <div className="rounded-2xl border border-border/70 bg-card overflow-hidden">
            {/* Ledger Toolbar: Interactive Category Filter Pills + Search */}
            <div className="px-5 py-3.5 border-b border-border/60 bg-muted/20 flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-1.5 flex-wrap" role="tablist">
                {CATEGORIES.map((cat) => {
                  const isActive = activeCategory === cat
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => onCategoryChange(cat)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        isActive
                          ? "bg-card text-foreground border border-border/70 shadow-2xs"
                          : "text-muted-foreground hover:text-foreground border border-transparent"
                      }`}
                    >
                      <span>{getCategoryLabel(cat)}</span>
                      <span
                        className={`text-xs tabular-nums ${
                          isActive ? "text-primary" : "text-muted-foreground/80"
                        }`}
                      >
                        ({toBengaliDigits(categoryCounts[cat])})
                      </span>
                    </button>
                  )
                })}
              </div>

              <div className="relative w-56 shrink-0">
                <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="প্রশ্ন প্রকার খুঁজুন..."
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  className="pl-8 pr-7 h-9 rounded-xl bg-background border-border/70 text-xs"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchChange("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                    aria-label="খোঁজা মুছুন"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Table Column Header */}
            <div className="grid grid-cols-12 gap-3 px-5 py-2.5 border-b border-border/60 bg-muted/10 text-xs font-semibold text-muted-foreground">
              <div className="col-span-6">প্রশ্ন প্রকার</div>
              <div className="col-span-2 text-center">পূর্ণমান</div>
              <div className="col-span-2 text-right">রেট</div>
              <div className="col-span-2 text-right">হিসাব</div>
            </div>

            {/* Rows */}
            {isPricingLoading ? (
              <div className="divide-y divide-border/50">
                {Array.from({ length: 7 }).map((_, i) => (
                  <div
                    key={i}
                    className="px-5 py-3.5 flex items-center justify-between gap-4 animate-pulse"
                  >
                    <div className="space-y-1.5">
                      <div className="h-4 w-40 bg-muted rounded" />
                      <div className="h-3 w-24 bg-muted/70 rounded" />
                    </div>
                    <div className="h-7 w-20 bg-muted rounded-lg" />
                  </div>
                ))}
              </div>
            ) : filteredQuestionTypes.length === 0 ? (
              <div className="py-14 px-6 text-center space-y-1.5">
                <HelpCircle className="size-8 mx-auto text-muted-foreground/40" />
                <p className="text-sm font-semibold text-foreground">
                  কোনো প্রশ্ন প্রকার পাওয়া যায়নি
                </p>
                <p className="text-xs text-muted-foreground">
                  অন্য ক্যাটাগরি বা কিওয়ার্ড দিয়ে চেষ্টা করুন।
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border/50">
                {filteredQuestionTypes.map((item) => {
                  const unitCost = item.creditCost ?? 1
                  const count = calculatorCounts[item.id] || 0

                  return (
                    <div
                      key={item.id}
                      className={`grid grid-cols-12 gap-3 items-center px-5 py-3 transition-colors ${
                        count > 0
                          ? "bg-primary/[0.03]"
                          : "hover:bg-muted/20"
                      }`}
                    >
                      {/* Question Type */}
                      <div className="col-span-6 min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {item.nameBn}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {item.nameEn}
                        </p>
                      </div>

                      {/* Mark */}
                      <div className="col-span-2 text-center text-xs font-medium text-muted-foreground tabular-nums">
                        মান: {toBengaliDigits(item.mark)}
                      </div>

                      {/* Unit Credit Cost */}
                      <div className="col-span-2 text-right">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                          <Coins className="size-3.5 text-amber-500 shrink-0" />
                          <span>{toBengaliDigits(unitCost)} ক্রেডিট</span>
                        </span>
                      </div>

                      {/* Stepper / Add Button */}
                      <div className="col-span-2 flex justify-end">
                        {count > 0 ? (
                          <div className="inline-flex items-center gap-1 bg-muted/60 p-0.5 rounded-lg border border-border/70">
                            <button
                              type="button"
                              onClick={() => onUpdateCount(item.id, -1)}
                              className="size-7 rounded-md bg-card hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
                              aria-label="কমান"
                            >
                              <Minus className="size-3.5" />
                            </button>
                            <span className="w-6 text-center text-xs font-bold tabular-nums text-foreground">
                              {toBengaliDigits(count)}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateCount(item.id, 1)}
                              className="size-7 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 flex items-center justify-center cursor-pointer"
                              aria-label="বাড়ান"
                            >
                              <Plus className="size-3.5" />
                            </button>
                          </div>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => onUpdateCount(item.id, 1)}
                            className="h-8 px-3 rounded-lg text-xs font-semibold cursor-pointer"
                          >
                            <Plus className="size-3.5 mr-1 text-primary" />
                            <span>যোগ</span>
                          </Button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </section>

        {/* Right: Sticky Live Paper Cost Estimator */}
        <aside className="col-span-4 min-w-0">
          <div className="sticky top-20 z-20 space-y-3">
            {/* Single Flat Estimator Surface (zero card-inside-card nesting) */}
            <div className="rounded-2xl border border-border/70 bg-card divide-y divide-border/60 overflow-hidden">
              {/* Header */}
              <div className="px-5 py-3.5 flex items-center justify-between gap-2 bg-muted/20">
                <div className="flex items-center gap-2">
                  <Calculator className="size-4 text-primary" />
                  <h2 className="text-sm font-bold text-foreground">
                    লাইভ ক্রেডিট হিসাব
                  </h2>
                </div>
                {totalQuestions > 0 && (
                  <button
                    type="button"
                    onClick={onResetCalculator}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-destructive cursor-pointer transition-colors"
                  >
                    <RotateCcw className="size-3.5" />
                    <span>রিসেট</span>
                  </button>
                )}
              </div>

              {/* 2-Cell Hairline Totals Strip */}
              <div className="grid grid-cols-2 divide-x divide-border/60">
                <div className="px-5 py-3.5">
                  <span className="text-xs text-muted-foreground block">
                    মোট প্রশ্ন
                  </span>
                  <span className="text-xl font-bold text-foreground tabular-nums mt-0.5 block">
                    {toBengaliDigits(totalQuestions)}{" "}
                    <span className="text-xs font-medium text-muted-foreground">
                      টি
                    </span>
                  </span>
                </div>
                <div className="px-5 py-3.5 text-right">
                  <span className="text-xs text-muted-foreground block">
                    প্রয়োজনীয় ক্রেডিট
                  </span>
                  <span className="text-xl font-bold text-primary tabular-nums mt-0.5 block">
                    {toBengaliDigits(totalCredits)}{" "}
                    <span className="text-xs font-medium text-muted-foreground">
                      ক্রেডিট
                    </span>
                  </span>
                </div>
              </div>

              {/* Selected Items Breakdown */}
              {estimateRows.length === 0 ? (
                <div className="px-5 py-5 text-xs text-muted-foreground leading-relaxed">
                  বামের তালিকা থেকে যেকোনো প্রশ্ন প্রকারের পাশে{" "}
                  <strong className="text-foreground">+ যোগ</strong> চাপলে এখানে
                  তাৎক্ষণিক ক্রেডিট হিসাব দেখা যাবে।
                </div>
              ) : (
                <div className="divide-y divide-border/50 max-h-64 overflow-y-auto">
                  {estimateRows.map(({ item, count, unitCost, subtotal }) => (
                    <div
                      key={item.id}
                      className="px-5 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">
                          {item.nameBn}
                        </p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {toBengaliDigits(count)} × {toBengaliDigits(unitCost)}{" "}
                          = {toBengaliDigits(subtotal)} ক্রেডিট
                        </p>
                      </div>

                      <div className="inline-flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onUpdateCount(item.id, -1)}
                          className="size-6 rounded-md border border-border/70 bg-background hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
                          aria-label="কমান"
                        >
                          <Minus className="size-3" />
                        </button>
                        <span className="w-5 text-center text-xs font-bold tabular-nums">
                          {toBengaliDigits(count)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateCount(item.id, 1)}
                          className="size-6 rounded-md bg-primary text-primary-foreground flex items-center justify-center cursor-pointer"
                          aria-label="বাড়ান"
                        >
                          <Plus className="size-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Affordability Footer & Action */}
              <div className="px-5 py-4 space-y-3 bg-muted/10">
                {totalCredits > 0 ? (
                  hasSufficientBalance ? (
                    <>
                      <div className="flex items-center gap-2 text-xs font-medium text-primary">
                        <CheckCircle2 className="size-4 shrink-0" />
                        <span>
                          পর্যাপ্ত ব্যালেন্স রয়েছে (অবশিষ্ট থাকবে{" "}
                          {toBengaliDigits(creditBalance - totalCredits)} ক্রেডিট)
                        </span>
                      </div>
                      <Button
                        asChild
                        className="w-full h-10 rounded-xl text-xs font-semibold cursor-pointer"
                      >
                        <Link href="/question-papers/create">
                          <FileText className="size-4 mr-1.5" />
                          <span>প্রশ্নপত্র তৈরি করুন</span>
                        </Link>
                      </Button>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-2 text-xs font-medium text-amber-600 dark:text-amber-400">
                        <AlertCircle className="size-4 shrink-0" />
                        <span>
                          আরও {toBengaliDigits(deficit)} ক্রেডিট প্রয়োজন
                        </span>
                      </div>
                      <Button
                        type="button"
                        onClick={onOpenRechargeModal}
                        className="w-full h-10 rounded-xl text-xs font-semibold cursor-pointer"
                      >
                        <Coins className="size-4 mr-1.5" />
                        <span>ঘাটতি ক্রেডিট রিচার্জ করুন</span>
                      </Button>
                    </>
                  )
                ) : (
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    প্রশ্নপত্র সংরক্ষণ করার সময় কেবল ব্যবহৃত প্রশ্নের ভিত্তিতে
                    ক্রেডিট কর্তন হয়।
                  </p>
                )}
              </div>
            </div>

            {/* Compact 3-Line Credit Policy Footnote (replaces bulky second card) */}
            <div className="px-4 py-3 rounded-2xl border border-border/60 bg-muted/20 space-y-1.5 text-xs text-muted-foreground">
              <p>• ক্রয়কৃত ক্রেডিটের কোনো মেয়াদ নেই।</p>
              <p>• PDF ডাউনলোড বা OMR রিস্ক্যানে অতিরিক্ত চার্জ নেই।</p>
              <p>
                • বিকল্প (Or) প্রশ্নে সংশ্লিষ্ট টাইপের একক রেট প্রযোজ্য।{" "}
                <Link
                  href="/subscription"
                  className="text-primary font-semibold hover:underline"
                >
                  প্ল্যান দেখুন
                </Link>
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
