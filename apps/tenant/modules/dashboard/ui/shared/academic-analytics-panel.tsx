"use client";

import React from "react";
import {
  TrendingUp,
  CheckCircle2,
  FileQuestion,
  Users,
  ScanLine,
} from "lucide-react";
import { toBengaliDigits } from "@/modules/subscription-plan/utils";
import type {
  DashboardMetrics,
  DashboardMonthlyTrendItem,
} from "./dashboard-types";

interface AcademicAnalyticsPanelProps {
  metrics: DashboardMetrics;
  monthlyTrend: DashboardMonthlyTrendItem[];
}

export const AcademicAnalyticsPanel: React.FC<AcademicAnalyticsPanelProps> = ({
  metrics,
  monthlyTrend,
}) => {
  const maxTrend = Math.max(...monthlyTrend.map((m) => m.count), 1);
  const sixMonthTotal = monthlyTrend.reduce((sum, m) => sum + m.count, 0);

  const publishedRate =
    metrics.totalPapers > 0
      ? Math.round((metrics.publishedPapers / metrics.totalPapers) * 100)
      : 0;
  const draftRate =
    metrics.totalPapers > 0 ? Math.max(100 - publishedRate, 0) : 0;

  const avgQuestionsPerPaper =
    metrics.totalPapers > 0
      ? Math.round(metrics.totalQuestions / metrics.totalPapers)
      : 0;

  return (
    <section className="rounded-2xl border border-border/70 bg-card p-4 md:p-5 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-border/50">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-9 w-9 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
            <TrendingUp className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm md:text-base font-bold text-foreground font-solaiman tracking-normal">
              অ্যাকাডেমিক বিশ্লেষণ ও প্রবণতা
            </h2>
            <p className="text-xs text-muted-foreground font-body tracking-normal">
              সর্বশেষ ৬ মাসের প্রশ্নপত্র ও মূল্যায়ন কার্যক্রম
            </p>
          </div>
        </div>

        <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground font-solaiman tracking-normal shrink-0">
          ৬ মাসে {toBengaliDigits(sixMonthTotal)}টি পেপার
        </span>
      </div>

      {/* 2-Column Analytical Body */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
        {/* Left (7 cols): 6-Month Paper Creation Bar Chart */}
        <div className="md:col-span-7 rounded-xl border border-border/60 bg-muted/20 p-4 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs md:text-sm font-bold text-foreground font-solaiman tracking-normal">
              মাসভিত্তিক প্রশ্নপত্র প্রণয়ন
            </h3>
            <span className="text-xs text-muted-foreground font-solaiman tracking-normal">
              চলতি মাস হাইলাইটকৃত
            </span>
          </div>

          {monthlyTrend.length === 0 ? (
            <div className="h-36 flex items-center justify-center text-xs text-muted-foreground font-solaiman">
              বিশ্লেষণের জন্য পর্যাপ্ত ডেটা নেই
            </div>
          ) : (
            <div className="grid grid-cols-6 gap-2 sm:gap-3 items-end h-40 pt-4">
              {monthlyTrend.map((item, idx) => {
                const isCurrentMonth = idx === monthlyTrend.length - 1;
                const heightPct =
                  item.count > 0
                    ? Math.max(Math.round((item.count / maxTrend) * 100), 14)
                    : 6;

                return (
                  <div
                    key={item.key}
                    className="h-full flex flex-col items-center justify-end gap-2 min-w-0"
                  >
                    <span
                      className={`text-xs font-bold font-solaiman tabular-nums leading-none ${
                        isCurrentMonth
                          ? "text-primary"
                          : "text-muted-foreground"
                      }`}
                    >
                      {toBengaliDigits(item.count)}
                    </span>

                    <div className="w-full max-w-[36px] flex-1 flex items-end">
                      <div
                        className={`w-full rounded-t-lg transition-all duration-500 ${
                          item.count === 0
                            ? "bg-muted-foreground/20"
                            : isCurrentMonth
                            ? "bg-primary"
                            : "bg-primary/40 hover:bg-primary/70"
                        }`}
                        style={{ height: `${heightPct}%` }}
                        title={`${item.monthLabel}: ${toBengaliDigits(item.count)}টি প্রশ্নপত্র`}
                      />
                    </div>

                    <span
                      className={`text-xs font-solaiman tracking-normal truncate max-w-full ${
                        isCurrentMonth
                          ? "font-bold text-foreground"
                          : "text-muted-foreground"
                      }`}
                    >
                      {item.monthLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right (5 cols): Readiness Ratio + Evaluation Throughput */}
        <div className="md:col-span-5 flex flex-col justify-between gap-3.5">
          {/* Publication Readiness Bar */}
          <div className="rounded-xl border border-border/60 bg-muted/20 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground font-solaiman tracking-normal">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                প্রশ্নপত্র প্রকাশের হার
              </span>
              <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 font-solaiman tabular-nums">
                {toBengaliDigits(publishedRate)}%
              </span>
            </div>

            <div className="h-2 w-full rounded-full bg-muted overflow-hidden flex">
              {metrics.totalPapers > 0 ? (
                <>
                  <div
                    className="h-full bg-emerald-500 transition-all duration-500"
                    style={{ width: `${publishedRate}%` }}
                  />
                  <div
                    className="h-full bg-amber-500/70 transition-all duration-500"
                    style={{ width: `${draftRate}%` }}
                  />
                </>
              ) : (
                <div className="h-full w-full bg-muted" />
              )}
            </div>

            <div className="flex items-center justify-between text-xs text-muted-foreground font-solaiman tracking-normal">
              <span>প্রকাশিত: {toBengaliDigits(metrics.publishedPapers)}টি</span>
              <span>খসড়া: {toBengaliDigits(metrics.draftPapers)}টি</span>
            </div>
          </div>

          {/* 3 Compact Institutional Throughput Rows */}
          <div className="rounded-xl border border-border/60 bg-muted/20 divide-y divide-border/50">
            <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground font-solaiman tracking-normal truncate">
                <FileQuestion className="h-3.5 w-3.5 text-sky-500 shrink-0" />
                প্রতি পেপারে গড় প্রশ্ন
              </span>
              <span className="text-sm font-bold text-foreground font-solaiman tabular-nums shrink-0">
                {toBengaliDigits(avgQuestionsPerPaper)}টি
              </span>
            </div>

            <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground font-solaiman tracking-normal truncate">
                <Users className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                অনলাইন পরীক্ষায় অংশগ্রহণ
              </span>
              <span className="text-sm font-bold text-foreground font-solaiman tabular-nums shrink-0">
                {toBengaliDigits(metrics.totalExamAttempts)} জন
              </span>
            </div>

            <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground font-solaiman tracking-normal truncate">
                <ScanLine className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                মোট স্ক্যানকৃত OMR খাতা
              </span>
              <span className="text-sm font-bold text-foreground font-solaiman tabular-nums shrink-0">
                {toBengaliDigits(metrics.totalOmrScans)}টি
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
