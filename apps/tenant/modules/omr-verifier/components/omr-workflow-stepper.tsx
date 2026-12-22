"use client";

import React from "react";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  ScanLine,
} from "lucide-react";
import { toBengaliDigits } from "@workspace/utils";

interface OmrStepperStats {
  total: number;
  verified: number;
  pending: number;
  avgScore: number;
  passRate: number;
}

interface OmrWorkflowStepperProps {
  activeTab: "scan" | "review" | "results";
  onTabChange: (tab: "scan" | "review" | "results") => void;
  stats: OmrStepperStats;
  compact?: boolean;
}

export const OmrWorkflowStepper: React.FC<OmrWorkflowStepperProps> = ({
  activeTab,
  onTabChange,
  stats,
  compact = false,
}) => {
  const step1Done = stats.total > 0 && activeTab !== "scan";
  const step2Done = stats.total > 0 && stats.pending === 0 && activeTab !== "review";
  const step2HasPending = stats.pending > 0;

  return (
    <div className="space-y-2.5 print:hidden">
      {/* 3-Step Guided Stepper */}
      <div
        className={
          compact
            ? "grid grid-cols-3 gap-1 rounded-2xl bg-card/95 backdrop-blur-md p-1 border border-border/70 shadow-2xs"
            : "grid grid-cols-3 gap-2"
        }
      >
        {/* Step 1: Scan */}
        <button
          type="button"
          onClick={() => onTabChange("scan")}
          className={`group relative flex items-center gap-2 transition-all cursor-pointer ${
            compact
              ? `min-h-[42px] rounded-xl px-2 py-1.5 justify-center text-xs font-bold ${
                  activeTab === "scan"
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`
              : `rounded-xl border px-3.5 py-2.5 text-left ${
                  activeTab === "scan"
                    ? "border-primary bg-primary/10 text-primary shadow-2xs"
                    : "border-border/70 bg-card hover:bg-muted/50 text-foreground"
                }`
          }`}
        >
          <span
            className={`inline-flex items-center justify-center rounded-full shrink-0 font-solaiman font-bold ${
              compact ? "size-5 text-[11px]" : "size-6 text-xs"
            } ${
              activeTab === "scan"
                ? compact
                  ? "bg-primary-foreground/20 text-primary-foreground"
                  : "bg-primary text-primary-foreground"
                : step1Done
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                  : "bg-muted text-muted-foreground"
            }`}
          >
            {step1Done ? <Check className="size-3.5" /> : "১"}
          </span>

          {compact ? (
            <span className="truncate">স্ক্যান</span>
          ) : (
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <ScanLine className="size-3.5 shrink-0 opacity-80" />
                <span className="text-xs font-bold truncate">খাতা স্ক্যান</span>
              </div>
              <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                {stats.total > 0
                  ? `${toBengaliDigits(stats.total)}টি খাতা আপলোড হয়েছে`
                  : "ছবি বা PDF আপলোড করুন"}
              </p>
            </div>
          )}
        </button>

        {/* Step 2: Review */}
        <button
          type="button"
          onClick={() => onTabChange("review")}
          className={`group relative flex items-center gap-2 transition-all cursor-pointer ${
            compact
              ? `min-h-[42px] rounded-xl px-2 py-1.5 justify-center text-xs font-bold ${
                  activeTab === "review"
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`
              : `rounded-xl border px-3.5 py-2.5 text-left ${
                  activeTab === "review"
                    ? "border-primary bg-primary/10 text-primary shadow-2xs"
                    : step2HasPending
                      ? "border-amber-500/40 bg-amber-500/5 hover:bg-amber-500/10 text-foreground"
                      : "border-border/70 bg-card hover:bg-muted/50 text-foreground"
                }`
          }`}
        >
          <span
            className={`inline-flex items-center justify-center rounded-full shrink-0 font-solaiman font-bold ${
              compact ? "size-5 text-[11px]" : "size-6 text-xs"
            } ${
              activeTab === "review"
                ? compact
                  ? "bg-primary-foreground/20 text-primary-foreground"
                  : "bg-primary text-primary-foreground"
                : step2HasPending
                  ? "bg-amber-500/20 text-amber-700 dark:text-amber-300"
                  : step2Done
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                    : "bg-muted text-muted-foreground"
            }`}
          >
            {step2Done ? <Check className="size-3.5" /> : "২"}
          </span>

          {compact ? (
            <div className="flex items-center gap-1 min-w-0">
              <span className="truncate">রিভিউ</span>
              {step2HasPending && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none tabular-nums ${
                    activeTab === "review"
                      ? "bg-primary-foreground/20 text-primary-foreground"
                      : "bg-amber-500/20 text-amber-700 dark:text-amber-300"
                  }`}
                >
                  {toBengaliDigits(stats.pending)}
                </span>
              )}
            </div>
          ) : (
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1.5">
                <span className="flex items-center gap-1.5 text-xs font-bold truncate">
                  <AlertTriangle className="size-3.5 shrink-0 opacity-80" />
                  <span>রিভিউ ও সংশোধন</span>
                </span>
                {step2HasPending && (
                  <span className="rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 px-2 py-0.5 text-[11px] font-bold tabular-nums shrink-0">
                    {toBengaliDigits(stats.pending)} বাকি
                  </span>
                )}
              </div>
              <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                {step2HasPending
                  ? `${toBengaliDigits(stats.pending)}টি খাতায় নজর দেওয়া প্রয়োজন`
                  : stats.total > 0
                    ? "সব খাতা যাচাই সম্পন্ন"
                    : "অস্পষ্ট বৃত্ত বা রোল যাচাই"}
              </p>
            </div>
          )}
        </button>

        {/* Step 3: Results */}
        <button
          type="button"
          onClick={() => onTabChange("results")}
          className={`group relative flex items-center gap-2 transition-all cursor-pointer ${
            compact
              ? `min-h-[42px] rounded-xl px-2 py-1.5 justify-center text-xs font-bold ${
                  activeTab === "results"
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`
              : `rounded-xl border px-3.5 py-2.5 text-left ${
                  activeTab === "results"
                    ? "border-primary bg-primary/10 text-primary shadow-2xs"
                    : "border-border/70 bg-card hover:bg-muted/50 text-foreground"
                }`
          }`}
        >
          <span
            className={`inline-flex items-center justify-center rounded-full shrink-0 font-solaiman font-bold ${
              compact ? "size-5 text-[11px]" : "size-6 text-xs"
            } ${
              activeTab === "results"
                ? compact
                  ? "bg-primary-foreground/20 text-primary-foreground"
                  : "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground"
            }`}
          >
            ৩
          </span>

          {compact ? (
            <span className="truncate">ফলাফল</span>
          ) : (
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1.5">
                <span className="flex items-center gap-1.5 text-xs font-bold truncate">
                  <BarChart3 className="size-3.5 shrink-0 opacity-80" />
                  <span>ফলাফল ও মেরিট লিস্ট</span>
                </span>
                {stats.total > 0 && (
                  <span className="rounded-full bg-muted text-muted-foreground px-2 py-0.5 text-[11px] font-bold tabular-nums shrink-0">
                    {toBengaliDigits(stats.total)}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                {stats.total > 0
                  ? `গড় নম্বর ${toBengaliDigits(stats.avgScore)} • পাসের হার ${toBengaliDigits(stats.passRate)}%`
                  : "নম্বর ও মেধাতালিকা দেখুন"}
              </p>
            </div>
          )}
        </button>
      </div>

      {/* Contextual Next-Step Guidance Banner (on Scan step when sheets already exist) */}
      {activeTab === "scan" && stats.total > 0 && (
        <div
          className={`rounded-xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs ${
            stats.pending > 0
              ? "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300"
              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {stats.pending > 0 ? (
              <AlertTriangle className="size-4 shrink-0" />
            ) : (
              <CheckCircle2 className="size-4 shrink-0" />
            )}
            <span className="font-medium">
              {stats.pending > 0
                ? `মোট ${toBengaliDigits(stats.total)}টি খাতার মধ্যে ${toBengaliDigits(stats.pending)}টি রিভিউ বাকি আছে।`
                : `সবগুলো (${toBengaliDigits(stats.total)}টি) খাতা যাচাই সম্পন্ন হয়েছে।`}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onTabChange(stats.pending > 0 ? "review" : "results")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer shrink-0 ${
              stats.pending > 0
                ? "bg-amber-600 hover:bg-amber-700 text-white"
                : "bg-emerald-600 hover:bg-emerald-700 text-white"
            }`}
          >
            <span>
              {stats.pending > 0
                ? "ধাপ ২: রিভিউ করুন"
                : "ধাপ ৩: মেরিট লিস্ট দেখুন"}
            </span>
            <ArrowRight className="size-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
