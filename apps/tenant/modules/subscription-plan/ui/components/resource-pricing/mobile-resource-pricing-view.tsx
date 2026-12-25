"use client"

import React, { useState } from "react"
import Link from "next/link"
import {
  Coins,
  Calculator,
  Search,
  Plus,
  Minus,
  RotateCcw,
  FileText,
  X,
  ChevronUp,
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

interface MobileResourcePricingViewProps {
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

export const MobileResourcePricingView: React.FC<
  MobileResourcePricingViewProps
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
  const [isDockExpanded, setIsDockExpanded] = useState(false)
  const hasSufficientBalance = creditBalance >= totalCredits
  const deficit = Math.max(0, totalCredits - creditBalance)

  return (
    <div className="space-y-4 w-full min-w-0 pb-24">
      {/* 1. Compact Mobile Header */}
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-lg font-bold text-foreground truncate tracking-normal">
            ক্রেডিট মূল্যতালিকা
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5 tabular-nums truncate">
            {isBalanceLoading
              ? "ব্যালেন্স লোড হচ্ছে..."
              : `ব্যালেন্স: ${toBengaliDigits(creditBalance)} ক্রেডিট`}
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

      {/* Limit-First Hybrid Overage Quick Card */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-primary/20 bg-primary/[0.03] p-3 text-xs">
        <div className="rounded-xl bg-card border border-border/60 p-2.5">
          <p className="text-muted-foreground">অতিরিক্ত পেপার</p>
          <p className="font-bold text-foreground tabular-nums mt-0.5">১০ ক্রেডিট</p>
        </div>
        <div className="rounded-xl bg-card border border-border/60 p-2.5">
          <p className="text-muted-foreground">অতিরিক্ত OMR</p>
          <p className="font-bold text-foreground tabular-nums mt-0.5">০.৫ / খাতা</p>
        </div>
        <div className="rounded-xl bg-card border border-border/60 p-2.5">
          <p className="text-muted-foreground">অনলাইন এক্সাম</p>
          <p className="font-bold text-foreground tabular-nums mt-0.5">২০ ক্রেডিট</p>
        </div>
        <div className="rounded-xl bg-card border border-border/60 p-2.5">
          <p className="text-muted-foreground">AI পেপার</p>
          <p className="font-bold text-foreground tabular-nums mt-0.5">২৫ ক্রেডিট</p>
        </div>
      </div>

      {/* 2. Search + Horizontally Scrollable Category Filter Chips */}
      <div className="space-y-2.5 min-w-0">
        <div className="relative">
          <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="প্রশ্ন প্রকার খুঁজুন..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-8.5 pr-8 h-9 rounded-xl bg-card border-border/70 text-xs"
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

        <div
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 touch-pan-x"
          role="tablist"
        >
          {CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onCategoryChange(cat)}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                  isActive
                    ? "bg-primary/15 text-primary border-primary/30"
                    : "bg-card text-muted-foreground border-border/70"
                }`}
              >
                <span>{getCategoryLabel(cat)}</span>
                <span className="tabular-nums">
                  ({toBengaliDigits(categoryCounts[cat])})
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* 3. Flat Hairline Rate List */}
      <section className="rounded-2xl border border-border/70 bg-card overflow-hidden">
        {isPricingLoading ? (
          <div className="divide-y divide-border/50">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="px-4 py-3.5 flex items-center justify-between gap-3 animate-pulse"
              >
                <div className="space-y-1.5">
                  <div className="h-4 w-32 bg-muted rounded" />
                  <div className="h-3 w-24 bg-muted/70 rounded" />
                </div>
                <div className="h-8 w-16 bg-muted rounded-lg" />
              </div>
            ))}
          </div>
        ) : filteredQuestionTypes.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-1.5">
            <HelpCircle className="size-7 mx-auto text-muted-foreground/40" />
            <p className="text-xs font-semibold text-foreground">
              কোনো প্রশ্ন প্রকার পাওয়া যায়নি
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
                  className={`px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                    count > 0 ? "bg-primary/[0.03]" : ""
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground truncate">
                      {item.nameBn}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5 tabular-nums">
                      <span>মান: {toBengaliDigits(item.mark)}</span>
                      <span>•</span>
                      <span className="font-semibold text-amber-700 dark:text-amber-300">
                        {toBengaliDigits(unitCost)} ক্রেডিট
                      </span>
                    </div>
                  </div>

                  {count > 0 ? (
                    <div className="inline-flex items-center gap-1 bg-muted/60 p-0.5 rounded-lg border border-border/70 shrink-0">
                      <button
                        type="button"
                        onClick={() => onUpdateCount(item.id, -1)}
                        className="size-7 rounded-md bg-card flex items-center justify-center text-muted-foreground cursor-pointer"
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
                        className="size-7 rounded-md bg-primary text-primary-foreground flex items-center justify-center cursor-pointer"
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
                      className="h-8 px-2.5 rounded-lg text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      <Plus className="size-3.5 mr-1 text-primary" />
                      <span>যোগ</span>
                    </Button>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* 4. Floating Mobile Calculator Dock (positioned above MobileBottomNav) */}
      <aside
        aria-label="মোবাইল ক্রেডিট হিসাব"
        className="fixed bottom-[72px] inset-x-3 z-40 rounded-2xl border border-primary/35 bg-card/95 backdrop-blur-md shadow-lg overflow-hidden"
      >
        {/* Expandable Selected Breakdown */}
        {isDockExpanded && totalQuestions > 0 && (
          <div className="border-b border-border/60 max-h-48 overflow-y-auto divide-y divide-border/50">
            {estimateRows.map(({ item, count, unitCost, subtotal }) => (
              <div
                key={item.id}
                className="px-3.5 py-2 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-foreground truncate">
                    {item.nameBn}
                  </p>
                  <p className="text-muted-foreground tabular-nums">
                    {toBengaliDigits(count)} × {toBengaliDigits(unitCost)} ={" "}
                    {toBengaliDigits(subtotal)} ক্রেডিট
                  </p>
                </div>

                <div className="inline-flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onUpdateCount(item.id, -1)}
                    className="size-6 rounded-md border border-border/70 bg-background flex items-center justify-center cursor-pointer"
                    aria-label="কমান"
                  >
                    <Minus className="size-3" />
                  </button>
                  <span className="w-5 text-center font-bold tabular-nums">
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

        {/* Compact Dock Bar */}
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              if (totalQuestions > 0) setIsDockExpanded((prev) => !prev)
            }}
            className={`flex items-center gap-2 min-w-0 flex-1 text-left ${
              totalQuestions > 0 ? "cursor-pointer" : "cursor-default"
            }`}
          >
            <span className="size-8 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
              <Calculator className="size-4" />
            </span>
            <div className="min-w-0">
              {totalQuestions > 0 ? (
                <>
                  <p className="text-xs font-bold text-foreground tabular-nums truncate">
                    {toBengaliDigits(totalQuestions)}টি প্রশ্ন •{" "}
                    <span className="text-primary">
                      {toBengaliDigits(totalCredits)} ক্রেডিট
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {hasSufficientBalance
                      ? "পর্যাপ্ত ব্যালেন্স রয়েছে"
                      : `ঘাটতি: ${toBengaliDigits(deficit)} ক্রেডিট`}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-xs font-bold text-foreground truncate">
                    লাইভ ক্রেডিট ক্যালকুলেটর
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    হিসাব করতে তালিকা থেকে + যোগ চাপুন
                  </p>
                </>
              )}
            </div>
            {totalQuestions > 0 && (
              <ChevronUp
                className={`size-4 text-muted-foreground shrink-0 transition-transform ${
                  isDockExpanded ? "rotate-180" : ""
                }`}
              />
            )}
          </button>

          {totalQuestions > 0 && (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onResetCalculator()
                  setIsDockExpanded(false)
                }}
                className="size-8 rounded-lg border border-border/70 text-muted-foreground hover:text-destructive flex items-center justify-center cursor-pointer"
                aria-label="রিসেট"
              >
                <RotateCcw className="size-3.5" />
              </button>

              {hasSufficientBalance ? (
                <Button
                  asChild
                  size="sm"
                  className="h-8 px-3 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  <Link href="/question-papers/create">
                    <FileText className="size-3.5 mr-1" />
                    <span>তৈরি করুন</span>
                  </Link>
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  onClick={onOpenRechargeModal}
                  className="h-8 px-3 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  <Coins className="size-3.5 mr-1" />
                  <span>রিচার্জ</span>
                </Button>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  )
}
