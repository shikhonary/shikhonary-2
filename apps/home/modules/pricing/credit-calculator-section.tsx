"use client";

import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Calculator,
  Coins,
  Minus,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
} from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { formatBengaliPrice, toBengaliDigits } from "@workspace/utils";
import { trpc } from "@/trpc/client";
import { getTenantOnboardingUrl } from "@/lib/constants";

interface QuestionTypeItem {
  id: string;
  nameEn: string;
  nameBn: string;
  mark: number;
  creditCost?: number | null;
  descriptionBn?: string | null;
}

interface CreditPackSummary {
  id: string;
  displayName: string;
  description?: string | null;
  bonusCredits: number;
  totalCredits: number;
  priceBDT: number;
}

export function CreditCalculatorSection() {
  const [searchQuery, setSearchQuery] = useState("");
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [papersPerMonth, setPapersPerMonth] = useState(8);

  const { data: pricingData, isLoading: isPricingLoading } = useQuery(
    trpc.credit.getPublicPricing.queryOptions()
  );

  const { data: packsData, isLoading: isPacksLoading } = useQuery(
    trpc.credit.listPublicPacks.queryOptions()
  );

  const questionTypes = useMemo(
    () => (pricingData as QuestionTypeItem[] | undefined) ?? [],
    [pricingData]
  );
  const creditPacks = useMemo(
    () => (packsData as CreditPackSummary[] | undefined) ?? [],
    [packsData]
  );

  const filteredTypes = useMemo(() => {
    if (!searchQuery.trim()) return questionTypes;
    const term = searchQuery.toLowerCase();
    return questionTypes.filter(
      (qt) =>
        qt.nameBn.toLowerCase().includes(term) ||
        qt.nameEn.toLowerCase().includes(term)
    );
  }, [questionTypes, searchQuery]);

  const adjustCount = (id: string, delta: number) => {
    setCounts((prev) => {
      const next = Math.max(0, (prev[id] ?? 0) + delta);
      return { ...prev, [id]: next };
    });
  };

  const summary = useMemo(() => {
    let totalQuestions = 0;
    let totalMarks = 0;
    let totalCreditsPerPaper = 0;

    for (const qt of questionTypes) {
      const count = counts[qt.id] ?? 0;
      if (count > 0) {
        totalQuestions += count;
        totalMarks += count * (qt.mark || 1);
        totalCreditsPerPaper += count * (qt.creditCost ?? 1);
      }
    }

    const monthlyCredits = Math.round(totalCreditsPerPaper * papersPerMonth * 100) / 100;

    return {
      totalQuestions,
      totalMarks,
      totalCreditsPerPaper: Math.round(totalCreditsPerPaper * 100) / 100,
      monthlyCredits,
    };
  }, [counts, papersPerMonth, questionTypes]);

  return (
    <div className="space-y-12">
      {/* Interactive Cost Estimator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left List of Question Types */}
        <div className="lg:col-span-8 rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-level-1 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Calculator className="h-5 w-5 text-primary" />
                <h3 className="text-xl font-black text-foreground font-solaiman">
                  রিসোর্স ও প্রশ্নপত্র ক্রেডিট ক্যালকুলেটর
                </h3>
              </div>
              <p className="text-xs text-muted-foreground font-solaiman">
                আপনার প্রশ্নপত্রে প্রতিটি ধরনের কতগুলো প্রশ্ন থাকবে তা যোগ করে আনুমানিক ক্রেডিট দেখুন
              </p>
            </div>

            <div className="relative w-full sm:w-60">
              <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="প্রশ্নের ধরন খুঁজুন..."
                className="pl-9 h-10 rounded-xl bg-background font-solaiman text-sm"
              />
            </div>
          </div>

          {isPricingLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Skeleton key={i} className="h-24 rounded-2xl" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[520px] overflow-y-auto pr-1">
              {filteredTypes.map((qt) => {
                const count = counts[qt.id] ?? 0;
                const unitCost = qt.creditCost ?? 1;
                return (
                  <div
                    key={qt.id}
                    className="rounded-2xl border border-border bg-background p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm font-bold text-foreground font-solaiman truncate">
                        {qt.nameBn}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-solaiman">
                        <span className="badge-indigo">
                          {toBengaliDigits(unitCost)} ক্রেডিট/প্রশ্ন
                        </span>
                        <span className="text-muted-foreground">
                          মান: {toBengaliDigits(qt.mark || 1)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => adjustCount(qt.id, -1)}
                        className="h-8 w-8 rounded-lg border border-border bg-card flex items-center justify-center hover:bg-muted cursor-pointer"
                        aria-label="কমান"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center text-sm font-black font-solaiman">
                        {toBengaliDigits(count)}
                      </span>
                      <button
                        type="button"
                        onClick={() => adjustCount(qt.id, 1)}
                        className="h-8 w-8 rounded-lg border border-primary/30 bg-primary/10 text-primary flex items-center justify-center hover:bg-primary hover:text-primary-foreground cursor-pointer"
                        aria-label="বাড়ান"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Live Calculation Summary */}
        <div className="lg:col-span-4 rounded-3xl border border-primary/25 bg-card p-6 shadow-level-2 space-y-5 sticky top-24">
          <div className="flex items-center justify-between">
            <h4 className="text-lg font-black text-foreground font-solaiman">
              হিসাবের সারসংক্ষেপ
            </h4>
            <button
              type="button"
              onClick={() => setCounts({})}
              className="inline-flex items-center gap-1 text-xs font-bold text-muted-foreground hover:text-foreground font-solaiman cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              রিসেট
            </button>
          </div>

          <div className="rounded-2xl bg-background border border-border p-4 space-y-3 font-solaiman text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">মোট নির্বাচিত প্রশ্ন</span>
              <span className="font-black text-foreground">
                {toBengaliDigits(summary.totalQuestions)}টি
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">প্রশ্নপত্রের পূর্ণমান</span>
              <span className="font-black text-foreground">
                {toBengaliDigits(summary.totalMarks)} নম্বর
              </span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-border">
              <span className="font-bold text-foreground">প্রতি প্রশ্নপত্রে ক্রেডিট</span>
              <span className="text-lg font-black text-primary">
                {toBengaliDigits(summary.totalCreditsPerPaper)} ক্রেডিট
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold font-solaiman">
              <span className="text-on-surface-variant">মাসে কতটি প্রশ্নপত্র তৈরি করবেন?</span>
              <span className="text-primary">{toBengaliDigits(papersPerMonth)}টি</span>
            </div>
            <input
              type="range"
              min={1}
              max={60}
              value={papersPerMonth}
              onChange={(e) => setPapersPerMonth(Number(e.target.value))}
              className="w-full accent-primary cursor-pointer"
            />
          </div>

          <div className="rounded-2xl border border-secondary/30 bg-secondary/10 p-4 space-y-1 font-solaiman">
            <p className="text-xs font-semibold text-on-secondary-fixed">
              মাসিক আনুমানিক ক্রেডিট চাহিদা
            </p>
            <p className="text-2xl font-black text-secondary">
              {toBengaliDigits(summary.monthlyCredits)} ক্রেডিট / মাস
            </p>
          </div>

          <Button
            asChild
            className="w-full rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold font-solaiman h-11"
          >
            <a href={getTenantOnboardingUrl()}>
              <Sparkles className="h-4 w-4 mr-1.5" />
              অ্যাকাউন্ট খুলে শুরু করুন
            </a>
          </Button>
        </div>
      </div>

      {/* Credit Top-up Packs */}
      {!isPacksLoading && creditPacks.length > 0 && (
        <div className="space-y-5">
          <div className="space-y-1">
            <span className="badge-xp font-solaiman inline-flex items-center gap-1">
              <Coins className="h-3.5 w-3.5" />
              অতিরিক্ত ক্রেডিট রিচার্জ প্যাক
            </span>
            <h3 className="text-xl sm:text-2xl font-black text-foreground font-solaiman">
              সাবস্ক্রিপশনের বাইরেও প্রয়োজনে ক্রেডিট প্যাক কিনুন
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {creditPacks.map((pack) => (
              <div
                key={pack.id}
                className="rounded-2xl border border-border bg-card p-5 shadow-level-1 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-base font-black text-foreground font-solaiman">
                      {pack.displayName}
                    </h4>
                    {pack.bonusCredits > 0 && (
                      <span className="badge-teal font-solaiman">
                        +{toBengaliDigits(pack.bonusCredits)} বোনাস
                      </span>
                    )}
                  </div>
                  <p className="text-2xl font-black text-primary font-solaiman">
                    {toBengaliDigits(pack.totalCredits)} ক্রেডিট
                  </p>
                  {pack.description && (
                    <p className="text-xs text-muted-foreground font-solaiman">
                      {pack.description}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-border flex items-center justify-between">
                  <span className="text-lg font-black text-foreground font-solaiman">
                    {formatBengaliPrice(pack.priceBDT)}
                  </span>
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="rounded-xl font-bold font-solaiman"
                  >
                    <a href={getTenantOnboardingUrl()}>রিচার্জ করুন</a>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
