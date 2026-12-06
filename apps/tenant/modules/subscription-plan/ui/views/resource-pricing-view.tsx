"use client"

import React, { useState, useMemo } from "react"
import Link from "next/link"
import {
  Coins,
  Calculator,
  Search,
  Sparkles,
  Plus,
  Minus,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  Layers,
  TrendingUp,
  RotateCcw,
  FileText,
  HelpCircle,
  ShieldCheck,
  Clock,
  X,
  CreditCard,
  ChevronDown,
} from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Badge } from "@workspace/ui/components/badge"
import { cn } from "@workspace/ui/lib/utils"
import {
  useCreditBalance,
  useQuestionTypePricing,
} from "../../services/use-subscription"
import { CreditRechargeModal } from "../components/credits/credit-recharge-modal"
import { TrustAndSupportSection } from "../components/trust-and-support/trust-and-support-section"

interface QuestionTypePricingItem {
  id: string
  nameEn: string
  nameBn: string
  label?: string | null
  mark: number
  creditCost?: number
  position: number
  descriptionEn?: string | null
  descriptionBn?: string | null
}

const toBengaliDigits = (num?: number | string | null): string => {
  if (num === null || num === undefined || num === "") return "০"
  const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"]
  return num
    .toString()
    .split("")
    .map((char) => (/\d/.test(char) ? bengaliDigits[parseInt(char, 10)] : char))
    .join("")
}

export const ResourcePricingView: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState("")
  const [isMobileExpanded, setIsMobileExpanded] = useState(false)
  const [isRechargeModalOpen, setIsRechargeModalOpen] = useState(false)

  // Interactive Calculator state: map of questionTypeId -> count
  const [calculatorCounts, setCalculatorCounts] = useState<Record<string, number>>({})

  // Queries
  const { data: balanceData, isLoading: isBalanceLoading } = useCreditBalance()
  const { data: pricingData, isLoading: isPricingLoading } = useQuestionTypePricing()

  const creditBalance = balanceData?.creditBalance ?? 0
  const questionTypes: QuestionTypePricingItem[] = (pricingData as any) ?? []

  // Helper to categorize types
  const getCategory = (item: QuestionTypePricingItem): "creative" | "grammar" | "objective" => {
    const en = item.nameEn.toLowerCase()
    const bn = item.nameBn.toLowerCase()

    if (
      en.includes("creative") ||
      en.includes("cq") ||
      en.includes("essay") ||
      en.includes("paragraph") ||
      en.includes("letter") ||
      en.includes("application") ||
      en.includes("composition") ||
      en.includes("amplification") ||
      bn.includes("সৃজনশীল") ||
      bn.includes("রচনা") ||
      bn.includes("অনুচ্ছেদ") ||
      bn.includes("চিঠি") ||
      bn.includes("দরখাস্ত") ||
      bn.includes("ভাব-সম্প্রসারণ")
    ) {
      return "creative"
    }

    if (
      en.includes("grammar") ||
      en.includes("parts of speech") ||
      en.includes("punctuation") ||
      en.includes("verb") ||
      en.includes("tense") ||
      en.includes("synonym") ||
      en.includes("shuddho") ||
      bn.includes("ব্যাকরণ") ||
      bn.includes("বিরাম চিহ্ন") ||
      bn.includes("পদ")
    ) {
      return "grammar"
    }

    return "objective"
  }

  const getCategoryLabel = (cat: "creative" | "grammar" | "objective"): string => {
    switch (cat) {
      case "creative":
        return "সৃজনশীল ও রচনামূলক"
      case "grammar":
        return "ভাষা ও ব্যাকরণ"
      default:
        return "নৈর্ব্যক্তিক ও সংক্ষিপ্ত"
    }
  }

  // Filtered types by search query
  const filteredQuestionTypes = useMemo(() => {
    return questionTypes.filter((item) => {
      return (
        searchQuery.trim() === "" ||
        item.nameBn.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.nameEn.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.label && item.label.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    })
  }, [questionTypes, searchQuery])

  // KPI Calculations
  const creativeCount = useMemo(
    () => questionTypes.filter((q) => getCategory(q) === "creative").length,
    [questionTypes]
  )
  const grammarCount = useMemo(
    () => questionTypes.filter((q) => getCategory(q) === "grammar").length,
    [questionTypes]
  )
  const objectiveCount = useMemo(
    () => questionTypes.filter((q) => getCategory(q) === "objective").length,
    [questionTypes]
  )

  // Calculator computations
  const totalCalculatedCredits = useMemo(() => {
    let sum = 0
    for (const [id, count] of Object.entries(calculatorCounts)) {
      if (count > 0) {
        const item = questionTypes.find((q) => q.id === id)
        const cost = item?.creditCost ?? 1
        sum += count * cost
      }
    }
    return sum
  }, [calculatorCounts, questionTypes])

  const totalCalculatedQuestions = useMemo(() => {
    return Object.values(calculatorCounts).reduce((acc, c) => acc + (c > 0 ? c : 0), 0)
  }, [calculatorCounts])

  const handleUpdateCount = (id: string, delta: number) => {
    setCalculatorCounts((prev) => {
      const current = prev[id] || 0
      const next = Math.max(0, current + delta)
      if (next === 0) {
        const updated = { ...prev }
        delete updated[id]
        return updated
      }
      return { ...prev, [id]: next }
    })
  }

  const handleResetCalculator = () => {
    setCalculatorCounts({})
  }

  const stats = [
    {
      title: "বর্তমান ক্রেডিট ব্যালেন্স",
      value: `${toBengaliDigits(creditBalance)} ক্রেডিট`,
      subtitle: "প্রশ্নপত্র তৈরির জন্য ওয়ালেটে বিদ্যমান",
      icon: Coins,
      iconColor: "text-amber-600 dark:text-amber-400",
      iconBg: "bg-amber-50 dark:bg-amber-950/40 border border-amber-100 dark:border-amber-800/40",
    },
    {
      title: "মোট প্রশ্ন টাইপ",
      value: `${toBengaliDigits(questionTypes.length)} প্রকার`,
      subtitle: "সকল বোর্ড ও ক্লাসের জন্য রিসোর্স",
      icon: Layers,
      iconColor: "text-indigo-600 dark:text-indigo-400",
      iconBg: "bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-800/40",
    },
    {
      title: "রচনামূলক ও সৃজনশীল",
      value: `${toBengaliDigits(creativeCount)} প্রকার`,
      subtitle: "সৃজনশীল, অনুচ্ছেদ ও রচনা প্রশ্ন",
      icon: BookOpen,
      iconColor: "text-emerald-600 dark:text-emerald-400",
      iconBg: "bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-800/40",
    },
    {
      title: "নৈর্ব্যক্তিক ও ব্যাকরণ",
      value: `${toBengaliDigits(objectiveCount + grammarCount)} প্রকার`,
      subtitle: "MCQ, সংক্ষিপ্ত ও ব্যাকরণ টাইপ",
      icon: CheckCircle2,
      iconColor: "text-blue-600 dark:text-blue-400",
      iconBg: "bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-800/40",
    },
  ]

  return (
    <div className="w-full min-w-0 space-y-6 sm:space-y-8 font-solaiman">
      {/* ── 1. Page Header (Matching Refer/Team Header Concept) ── */}
      <header className="w-full min-w-0 flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-2 border-b border-border/50">
        <div className="flex items-center gap-3.5 min-w-0 max-w-full">
          <div className="shrink-0 w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-100/80 dark:border-amber-800/40 flex items-center justify-center text-amber-600 dark:text-amber-400 shadow-xs">
            <Coins className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.8]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold font-headline tracking-tight text-foreground leading-none">
                রিসোর্স ও ক্রেডিট মূল্যতালিকা
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40 shrink-0 font-headline">
                <Sparkles className="w-3 h-3 text-emerald-500" />
                <span>স্বচ্ছ ইউনিট ক্রেডিট রেট • কোনো লুকানো চার্জ নেই</span>
              </span>
            </div>
            <p className="mt-1.5 text-xs sm:text-[13px] text-muted-foreground font-body md:line-clamp-1 max-w-2xl">
              প্রশ্নব্যাংক ও AI প্রশ্ন তৈরির প্রতিটি প্রশ্ন প্রকারের জন্য নির্ধারিত ইউনিট ক্রেডিট রেট এবং প্রশ্নপত্রের আনুমানিক ক্রেডিট খরচ হিসাব করুন।
            </p>
          </div>
        </div>

        {/* Action Buttons Toolbar */}
        <div className="flex items-center gap-2 md:gap-3 shrink-0 w-full md:w-auto flex-nowrap md:flex-wrap">
          <Button
            variant="outline"
            asChild
            className="flex-1 md:flex-none h-10 md:h-11 px-2.5 md:px-4 rounded-xl md:rounded-2xl border-border bg-card hover:bg-muted text-xs md:text-sm font-bold font-headline text-foreground cursor-pointer flex items-center justify-center gap-1.5 md:gap-2 min-w-0"
          >
            <Link href="/credits" title="ক্রেডিট হিস্ট্রি ও বিস্তারিত">
              <TrendingUp className="w-3.5 h-3.5 md:w-4 md:h-4 text-primary shrink-0" />
              <span className="truncate">ক্রেডিট হিস্ট্রি</span>
            </Link>
          </Button>

          <Button
            onClick={() => setIsRechargeModalOpen(true)}
            className="flex-1 md:flex-none group relative h-10 md:h-11 px-2.5 md:px-5 rounded-xl md:rounded-2xl bg-primary hover:bg-primary/95 text-white font-bold text-xs md:text-sm shadow-md shadow-primary/25 transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 md:gap-2 min-w-0"
          >
            <Coins className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" />
            <span className="truncate">ক্রেডিট রিচার্জ করুন</span>
          </Button>
        </div>
      </header>

      {/* ── 2. KPI Metrics Cards (1:1 with Refer/Team KPI Cards) ── */}
      <section aria-label="রিসোর্স ও ক্রেডিট পরিসংখ্যান">
        {isPricingLoading || isBalanceLoading ? (
          <div>
            {/* Mobile Minimal Skeleton */}
            <div className="grid grid-cols-2 gap-2 sm:hidden">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="bg-card rounded-xl p-2.5 border border-slate-200/80 dark:border-white/[0.06] shadow-2xs flex items-center gap-2.5 animate-pulse"
                >
                  <div className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-white/10 shrink-0" />
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="h-2.5 w-14 bg-slate-200 dark:bg-white/10 rounded" />
                    <div className="h-4 w-10 bg-slate-200 dark:bg-white/10 rounded" />
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Skeleton */}
            <div className="hidden sm:grid grid-cols-2 lg:grid-cols-4 gap-4.5">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="bg-card rounded-2xl p-5 border border-slate-200/80 dark:border-white/[0.06] shadow-xs flex flex-col justify-between animate-pulse select-none"
                >
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <div className="h-3 w-20 bg-slate-200 dark:bg-white/10 rounded" />
                      <div className="h-7 w-24 bg-slate-200 dark:bg-white/10 rounded-md" />
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-white/10" />
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/[0.06]">
                    <div className="h-3 w-32 bg-slate-200 dark:bg-white/10 rounded" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* Mobile View: Ultra Minimal Compact 2x2 Grid */}
            <div className="grid grid-cols-2 gap-2 sm:hidden">
              {stats.map((card, idx) => {
                const Icon = card.icon
                return (
                  <div
                    key={idx}
                    className="bg-card rounded-xl p-2.5 border border-slate-200/80 dark:border-white/[0.06] shadow-2xs flex items-center gap-2.5 min-w-0"
                  >
                    <div
                      className={`w-8 h-8 rounded-lg ${card.iconBg} ${card.iconColor} flex items-center justify-center shrink-0`}
                    >
                      <Icon className="w-4 h-4 stroke-[2]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-medium text-slate-500 dark:text-muted-foreground truncate font-body leading-tight">
                        {card.title}
                      </p>
                      <p className="text-base font-bold font-headline text-slate-900 dark:text-foreground tracking-tight font-solaiman leading-tight mt-0.5">
                        {card.value}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Desktop & Tablet View: Full KPI Cards */}
            <div className="hidden sm:grid grid-cols-2 lg:grid-cols-4 gap-4.5">
              {stats.map((card, idx) => {
                const Icon = card.icon
                return (
                  <article
                    key={idx}
                    className="bg-card rounded-2xl p-5 border border-slate-200/80 dark:border-white/[0.06] shadow-xs hover:shadow-md transition-all duration-200 relative group flex flex-col justify-between"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-xs font-medium text-slate-500 dark:text-muted-foreground font-body">
                          {card.title}
                        </p>
                        <h3 className="text-2xl sm:text-3xl font-bold font-headline text-slate-900 dark:text-foreground mt-1.5 tracking-tight font-solaiman">
                          {card.value}
                        </h3>
                      </div>
                      <div
                        className={`w-10 h-10 rounded-xl ${card.iconBg} ${card.iconColor} flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-200`}
                      >
                        <Icon className="w-5 h-5 stroke-[1.8]" />
                      </div>
                    </div>

                    <p className="text-xs text-slate-500 dark:text-muted-foreground/80 mt-3 font-body font-normal border-t border-slate-100 dark:border-white/[0.06] pt-3 truncate">
                      {card.subtitle}
                    </p>
                  </article>
                )
              })}
            </div>
          </>
        )}
      </section>

      {/* ── 3. Main Content: Question Type Cards & Sticky Live Calculator ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Question Types Card Grid (8 Cols) */}
        <div className="lg:col-span-8 space-y-4 min-w-0">
          
          {/* ── Mobile Sticky Top Calculation Mini-Bar ── */}
          {totalCalculatedQuestions > 0 && (
            <aside
              aria-label="মোবাইল লাইভ ক্রেডিট ক্যালকুলেটর"
              className="lg:hidden sticky top-16 z-30 -mx-1 sm:mx-0 py-1 transition-all animate-in slide-in-from-top-2 duration-200"
            >
              <div className="bg-card/95 backdrop-blur-md border border-indigo-500/30 dark:border-indigo-400/30 rounded-2xl p-2.5 sm:p-3 shadow-md flex flex-col gap-2">
                {/* Main Sticky Summary Row */}
                <div className="flex items-center justify-between gap-2">
                  {/* Left: Icon & Counters */}
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-800/40 flex items-center justify-center shrink-0">
                      <Calculator className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-bold font-solaiman text-slate-900 dark:text-foreground">
                        <span>{toBengaliDigits(totalCalculatedQuestions)}টি প্রশ্ন</span>
                        <span className="text-muted-foreground">•</span>
                        <span className="text-indigo-600 dark:text-primary font-black">
                          {toBengaliDigits(totalCalculatedCredits)} ক্রেডিট
                        </span>
                      </div>
                      <p className="text-[10px] text-muted-foreground truncate font-solaiman">
                        {creditBalance >= totalCalculatedCredits
                          ? "পর্যাপ্ত ব্যালেন্স রয়েছে"
                          : `ঘাটতি: ${toBengaliDigits(totalCalculatedCredits - creditBalance)} ক্রেডিট`}
                      </p>
                    </div>
                  </div>

                  {/* Right: Expand/Collapse & Action buttons */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {/* Toggle Accordion */}
                    <button
                      type="button"
                      onClick={() => setIsMobileExpanded((prev) => !prev)}
                      className="h-8 px-2 rounded-xl bg-muted/60 hover:bg-muted text-[11px] font-bold font-headline text-muted-foreground hover:text-foreground flex items-center gap-0.5 cursor-pointer transition-colors"
                    >
                      <span>{isMobileExpanded ? "সংক্ষেপ" : "তালিকা"}</span>
                      <ChevronDown
                        className={cn(
                          "w-3 h-3 transition-transform duration-200",
                          isMobileExpanded && "rotate-180"
                        )}
                      />
                    </button>

                    {/* Quick Recharge Button (Only if deficit) */}
                    {creditBalance < totalCalculatedCredits && (
                      <Button
                        size="sm"
                        onClick={() => setIsRechargeModalOpen(true)}
                        className="h-8 px-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold font-solaiman gap-1 cursor-pointer shrink-0"
                      >
                        <Coins className="w-3.5 h-3.5 fill-slate-950" />
                        <span>রিচার্জ</span>
                      </Button>
                    )}

                    {/* Reset Button */}
                    <button
                      type="button"
                      onClick={handleResetCalculator}
                      className="w-7 h-7 rounded-lg text-muted-foreground hover:text-destructive hover:bg-muted flex items-center justify-center cursor-pointer transition-colors"
                      title="রিসেট করুন"
                    >
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Accordion Expanded Details */}
                {isMobileExpanded && (
                  <div className="pt-2 border-t border-border/50 space-y-2 animate-in fade-in-50 duration-150">
                    <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                      {Object.entries(calculatorCounts).map(([id, count]) => {
                        const item = questionTypes.find((q) => q.id === id)
                        if (!item || count <= 0) return null
                        const unitCost = item.creditCost ?? 1
                        const subtotal = count * unitCost

                        return (
                          <div
                            key={id}
                            className="flex items-center justify-between gap-2 p-1.5 rounded-lg bg-muted/40 border border-border/50 text-xs"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="font-bold text-foreground font-headline truncate text-[11px]">
                                {item.nameBn}
                              </p>
                              <p className="text-[10px] text-muted-foreground font-solaiman">
                                {toBengaliDigits(count)} × {toBengaliDigits(unitCost)} = {toBengaliDigits(subtotal)} ক্রেডিট
                              </p>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                onClick={() => handleUpdateCount(id, -1)}
                                className="w-5 h-5 rounded bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-foreground text-[10px] cursor-pointer"
                                title="কমান"
                              >
                                <Minus className="w-2.5 h-2.5" />
                              </button>
                              <span className="w-5 text-center text-xs font-bold font-solaiman">
                                {toBengaliDigits(count)}
                              </span>
                              <button
                                onClick={() => handleUpdateCount(id, 1)}
                                className="w-5 h-5 rounded bg-primary text-white flex items-center justify-center text-[10px] cursor-pointer"
                                title="বাড়ান"
                              >
                                <Plus className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            </aside>
          )}

          {/* Section Header & Search Input */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-1 border-b border-border/50">
            <div>
              <h2 className="font-headline font-bold text-base sm:text-lg text-slate-900 dark:text-foreground">
                প্রশ্ন প্রকারভিত্তিক ক্রেডিট রেট চার্ট
              </h2>
              <p className="text-xs text-muted-foreground font-body">
                সকল অনুমোদিত প্রশ্ন প্রকারের পূর্ণমান, ক্যাটাগরি ও ক্রেডিট রেট
              </p>
            </div>

            {/* Search Input */}
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="প্রশ্ন প্রকারের নাম খুঁজুন..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8.5 pr-7 h-9 rounded-xl bg-card border-border text-xs font-body w-full"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* ── Content View: Pure Responsive Card Grid (Desktop & Mobile) ── */}
          {isPricingLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="bg-card rounded-2xl p-4.5 border border-slate-200/80 dark:border-white/[0.06] shadow-xs animate-pulse space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-slate-200 dark:bg-white/10 shrink-0" />
                      <div className="space-y-1.5">
                        <div className="h-4 w-28 bg-slate-200 dark:bg-white/10 rounded" />
                        <div className="h-3 w-16 bg-slate-200 dark:bg-white/10 rounded" />
                      </div>
                    </div>
                    <div className="h-5 w-12 bg-slate-200 dark:bg-white/10 rounded-lg" />
                  </div>
                  <div className="h-8 w-full bg-slate-200 dark:bg-white/10 rounded-lg" />
                  <div className="pt-2 border-t border-slate-100 dark:border-white/[0.06] flex justify-between">
                    <div className="h-6 w-20 bg-slate-200 dark:bg-white/10 rounded-lg" />
                    <div className="h-6 w-16 bg-slate-200 dark:bg-white/10 rounded-lg" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredQuestionTypes.length === 0 ? (
            <div className="overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card shadow-xs py-14 px-6 text-center">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 mx-auto flex items-center justify-center mb-3 border border-indigo-100 dark:border-indigo-800/40">
                <HelpCircle className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-foreground font-headline">
                কোনো প্রশ্ন প্রকার পাওয়া যায়নি
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-muted-foreground max-w-sm mx-auto font-body">
                অন্য কোনো কিওয়ার্ড দিয়ে পুনরায় খুঁজুন।
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredQuestionTypes.map((item) => {
                const category = getCategory(item)
                const creditCost = item.creditCost ?? 1
                const inCalculator = calculatorCounts[item.id] || 0

                return (
                  <article
                    key={item.id}
                    className="group bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.06] p-4.5 shadow-xs hover:shadow-md hover:border-indigo-500/30 transition-all duration-200 flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      {/* Top Row: Icon + Title + Mark Badge */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={cn(
                              "w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border",
                              category === "creative"
                                ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800/40"
                                : category === "grammar"
                                ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-800/40"
                                : "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border-indigo-100 dark:border-indigo-800/40"
                            )}
                          >
                            {category === "creative" ? (
                              <BookOpen className="w-4.5 h-4.5 stroke-[1.8]" />
                            ) : category === "grammar" ? (
                              <FileText className="w-4.5 h-4.5 stroke-[1.8]" />
                            ) : (
                              <CheckCircle2 className="w-4.5 h-4.5 stroke-[1.8]" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-bold font-headline text-slate-900 dark:text-foreground text-sm group-hover:text-indigo-600 dark:group-hover:text-primary transition-colors truncate">
                              {item.nameBn}
                            </h4>
                            <p className="text-[11px] text-muted-foreground font-mono truncate">
                              {item.nameEn}
                            </p>
                          </div>
                        </div>

                        <Badge
                          variant="outline"
                          className="text-xs font-semibold font-solaiman px-2.5 py-0.5 rounded-lg shrink-0 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/40"
                        >
                          মান: {toBengaliDigits(item.mark)}
                        </Badge>
                      </div>

                      {/* Description & Category Pill */}
                      <div className="space-y-1.5">
                        <span className="inline-block text-[10px] font-semibold text-slate-600 dark:text-slate-300 bg-muted/70 px-2 py-0.5 rounded-md font-headline">
                          {getCategoryLabel(category)}
                        </span>
                        <p className="text-xs text-muted-foreground font-body line-clamp-2 leading-relaxed min-h-[32px]">
                          {item.descriptionBn || item.descriptionEn || "বিষয়ভিত্তিক প্রশ্নব্যাংক ও সৃজনশীল তৈরির রিসোর্স"}
                        </p>
                      </div>
                    </div>

                    {/* Footer: Credit Cost Badge & Calculator Stepper */}
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/40 text-amber-800 dark:text-amber-300 text-xs font-bold font-solaiman">
                        <Coins className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <span>{toBengaliDigits(creditCost)} ক্রেডিট</span>
                      </span>

                      {inCalculator > 0 ? (
                        <div className="inline-flex items-center gap-1.5 bg-muted/60 p-1 rounded-xl border border-border">
                          <button
                            onClick={() => handleUpdateCount(item.id, -1)}
                            className="w-6 h-6 rounded-lg bg-card border border-border flex items-center justify-center text-xs hover:bg-muted active:scale-95 transition-transform cursor-pointer"
                            title="কমিয়ে দিন"
                          >
                            <Minus className="w-3 h-3 text-muted-foreground" />
                          </button>
                          <span className="w-6 text-center text-xs font-bold font-solaiman">
                            {toBengaliDigits(inCalculator)}
                          </span>
                          <button
                            onClick={() => handleUpdateCount(item.id, 1)}
                            className="w-6 h-6 rounded-lg bg-primary text-white flex items-center justify-center text-xs hover:bg-primary/90 active:scale-95 transition-transform cursor-pointer"
                            title="বাড়িয়ে দিন"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleUpdateCount(item.id, 1)}
                          className="h-8 px-3 rounded-xl border-border bg-card hover:bg-muted text-xs font-bold font-headline text-foreground cursor-pointer shadow-2xs gap-1"
                        >
                          <Plus className="w-3.5 h-3.5 text-primary" />
                          <span>হিসাবে যোগ</span>
                        </Button>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>

        {/* ── Right Column: Sticky Live Calculator & Credit Policy Guide (4 Cols) ── */}
        <div className="lg:col-span-4 lg:sticky lg:top-20 z-20 space-y-4">
          
          {/* 1. Sticky Calculator Card (Matching Refer Studio Card Concept) */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card p-5 shadow-xs space-y-4">
            
            {/* Header */}
            <div className="flex items-center justify-between pb-2 border-b border-border/50">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/40 font-headline">
                  <Calculator className="w-3 h-3" />
                  <span>লাইভ ক্যালকুলেটর</span>
                </span>
              </div>

              {totalCalculatedQuestions > 0 && (
                <button
                  onClick={handleResetCalculator}
                  className="text-xs text-muted-foreground hover:text-destructive font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                  title="ক্যালকুলেটর রিসেট করুন"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>রিসেট</span>
                </button>
              )}
            </div>

            {/* Big Calculation Highlight Box (Refer Big Code Pill aesthetic) */}
            <div className="p-4 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200/60 dark:border-indigo-800/40 flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-muted-foreground font-headline block">
                  নির্বাচিত মোট প্রশ্ন
                </span>
                <div className="text-xl sm:text-2xl font-black font-solaiman text-slate-900 dark:text-foreground">
                  {toBengaliDigits(totalCalculatedQuestions)} <span className="text-xs font-bold text-muted-foreground">টি</span>
                </div>
              </div>

              <div className="h-9 w-[1px] bg-indigo-200 dark:bg-indigo-800/60" />

              <div className="space-y-0.5 text-right">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-muted-foreground font-headline block">
                  প্রয়োজনীয় মোট ক্রেডিট
                </span>
                <div className="text-xl sm:text-2xl font-black font-solaiman text-indigo-700 dark:text-primary">
                  {toBengaliDigits(totalCalculatedCredits)} <span className="text-xs font-bold">ক্রেডিট</span>
                </div>
              </div>
            </div>

            {/* Selected Questions Breakdown / Steppers */}
            {totalCalculatedQuestions === 0 ? (
              <div className="p-3.5 rounded-xl bg-muted/30 border border-dashed border-border/70 text-xs text-muted-foreground flex items-center gap-2.5 font-body">
                <HelpCircle className="w-4 h-4 text-muted-foreground/60 shrink-0" />
                <span>তালিকা থেকে যে কোনো প্রশ্নের পাশে <strong>'+ হিসাবে যোগ'</strong> বাটনে চাপ দিন।</span>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-[180px] overflow-y-auto pr-1">
                {Object.entries(calculatorCounts).map(([id, count]) => {
                  const item = questionTypes.find((q) => q.id === id)
                  if (!item || count <= 0) return null
                  const unitCost = item.creditCost ?? 1
                  const subtotal = count * unitCost

                  return (
                    <div
                      key={id}
                      className="flex items-center justify-between gap-2 p-2 rounded-xl bg-muted/40 border border-border/60 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-foreground font-headline truncate">
                          {item.nameBn}
                        </p>
                        <p className="text-[10px] text-muted-foreground font-solaiman">
                          {toBengaliDigits(count)} × {toBengaliDigits(unitCost)} = {toBengaliDigits(subtotal)} ক্রেডিট
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => handleUpdateCount(id, -1)}
                          className="w-5 h-5 rounded bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-foreground text-[10px] cursor-pointer"
                          title="কমান"
                        >
                          <Minus className="w-2.5 h-2.5" />
                        </button>
                        <span className="w-5 text-center text-xs font-bold font-solaiman">
                          {toBengaliDigits(count)}
                        </span>
                        <button
                          onClick={() => handleUpdateCount(id, 1)}
                          className="w-5 h-5 rounded bg-primary text-white flex items-center justify-center text-[10px] cursor-pointer"
                          title="বাড়ান"
                        >
                          <Plus className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {/* Affordability & Next Step Action */}
            <div className="pt-2 border-t border-border/50 space-y-2.5">
              {totalCalculatedCredits > 0 ? (
                creditBalance >= totalCalculatedCredits ? (
                  <>
                    <div className="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800/40 flex items-center gap-2 text-xs font-medium text-emerald-800 dark:text-emerald-300 font-headline">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>
                        পর্যাপ্ত ব্যালেন্স আছে (অবশিষ্ট: {toBengaliDigits(creditBalance - totalCalculatedCredits)} ক্রেডিট)
                      </span>
                    </div>
                    <Button
                      asChild
                      className="w-full h-10 rounded-xl bg-primary hover:bg-primary/95 text-white font-bold font-headline text-xs sm:text-sm gap-2 shadow-xs cursor-pointer active:scale-95 transition-all"
                    >
                      <Link href="/question-papers/create">
                        <FileText className="w-4 h-4" />
                        <span>প্রশ্নপত্র তৈরি করতে যান</span>
                      </Link>
                    </Button>
                  </>
                ) : (
                  <>
                    <div className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-800/40 flex items-center gap-2 text-xs font-medium text-amber-800 dark:text-amber-300 font-headline">
                      <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span>
                        ঘাটতি: {toBengaliDigits(totalCalculatedCredits - creditBalance)} ক্রেডিট প্রয়োজন
                      </span>
                    </div>
                    <Button
                      onClick={() => setIsRechargeModalOpen(true)}
                      className="w-full h-10 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold font-headline text-xs sm:text-sm gap-2 shadow-xs cursor-pointer active:scale-95 transition-all"
                    >
                      <Coins className="w-4 h-4 fill-slate-950" />
                      <span>ঘাটতি ক্রেডিট রিচার্জ করুন</span>
                    </Button>
                  </>
                )
              ) : (
                <div className="text-[11px] text-muted-foreground font-solaiman leading-relaxed">
                  প্রশ্নপত্র সংরক্ষণ ও ফাইনাল করার সময় নির্বাচিত প্রশ্নের ভিত্তিতে স্বয়ংক্রিয়ভাবে অ্যাকাউন্ট থেকে ক্রেডিট কর্তন হবে।
                </div>
              )}
            </div>
          </div>

          {/* 2. Credit Policy & Guideline Card */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card p-5 shadow-xs space-y-3.5">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-white/[0.08] font-headline">
                <ShieldCheck className="w-3 h-3" />
                <span>স্বচ্ছ ক্রেডিট পলিসি</span>
              </span>
            </div>

            <div className="space-y-2 text-xs font-body">
              <div className="flex items-start gap-2.5">
                <BookOpen className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                <span className="text-muted-foreground">
                  <strong className="text-foreground font-headline">বিকল্প (Or) প্রশ্ন:</strong> প্রশ্নে অথবা প্রশ্ন যুক্ত করা হলে সংশ্লিষ্ট টাইপের একক রেট প্রযোজ্য হবে।
                </span>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span className="text-muted-foreground">
                  <strong className="text-foreground font-headline">আজীবন মেয়াদ:</strong> আপনার ক্রয়কৃত বা অর্জিত ক্রেডিট কখনোই মেয়াদোত্তীর্ণ হয় না।
                </span>
              </div>

              <div className="flex items-start gap-2.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <span className="text-muted-foreground">
                  <strong className="text-foreground font-headline">বোনাস ক্রেডিট:</strong> বড় রিচার্জ প্যাকেজ ক্রয়ে সর্বোচ্চ ২৪% পর্যন্ত বোনাস ক্রেডিট যুক্ত থাকে।
                </span>
              </div>

              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                <span className="text-muted-foreground">
                  <strong className="text-foreground font-headline">কোনো লুকানো চার্জ নেই:</strong> প্রশ্নপত্র, সমাধানপত্র বা OMR ডাউনলোড ও রিস্ক্যানে কোনো লুকানো বা অতিরিক্ত চার্জ নেই।
                </span>
              </div>
            </div>

            <div className="pt-1 border-t border-border/50">
              <Button
                variant="outline"
                asChild
                className="w-full h-9 rounded-xl border-border bg-card hover:bg-muted text-xs font-bold font-headline text-foreground cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs"
              >
                <Link href="/subscription">
                  <CreditCard className="w-3.5 h-3.5 text-primary" />
                  <span>সাবস্ক্রিপশন প্ল্যানসমূহ</span>
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* ── 4. Trust, FAQ & Support Section ── */}
      <section className="pt-2">
        <TrustAndSupportSection context="credits" />
      </section>

      {/* Credit Recharge Modal */}
      <CreditRechargeModal
        isOpen={isRechargeModalOpen}
        onClose={() => setIsRechargeModalOpen(false)}
        currentBalance={creditBalance}
      />
    </div>
  )
}
