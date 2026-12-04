"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Camera,
  CheckCircle2,
  FileCheck2,
  Loader2,
  QrCode,
  RotateCcw,
  ScanLine,
  Sparkles,
  Zap,
} from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import { toBengaliDigits } from "@workspace/utils";
import { getTenantOnboardingUrl } from "@/lib/constants";
import { PageContainer } from "@/modules/layout/page-container";

type OmrTab = "scan" | "review" | "merit";
type OptionLetter = "ক" | "খ" | "গ" | "ঘ";

const OPTIONS: OptionLetter[] = ["ক", "খ", "গ", "ঘ"];

const OMR_FEATURES: Array<{
  number: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
  branches: [string, string];
  targetTab: OmrTab;
  triggerScan?: boolean;
}> = [
  {
    number: "০১",
    icon: Zap,
    title: "কুইক ভেরিফাই ও সেশন মোড",
    desc: "QR কোড-যুক্ত শিট স্ক্যান করলেই অটো প্রশ্নপত্র শনাক্ত হয়, অথবা আলাদা সেশনে নেগেটিভ মার্কিং সেট করা যায়।",
    branches: ["QR অটো শনাক্তকরণ", "নেগেটিভ মার্কিং ও পাস মার্কস"],
    targetTab: "scan",
  },
  {
    number: "০২",
    icon: Camera,
    title: "লাইভ ক্যামেরা ও বাল্ক PDF স্ক্যান",
    desc: "স্মার্টফোন ক্যামেরায় রিয়েল-টাইম ফ্রেম চেকিং বা একসাথে বহু উত্তরপত্রের PDF/ছবি আপলোড করুন।",
    branches: ["মোবাইল ক্যামেরা স্ক্যান", "বাল্ক মাল্টি-পেজ PDF"],
    targetTab: "scan",
    triggerScan: true,
  },
  {
    number: "০৩",
    icon: AlertTriangle,
    title: "স্মার্ট রিভিউ কিউ ও ৪-কর্নার ফিক্স",
    desc: "ঝাপসা ছবি বা একাধিক বৃত্ত ভরাট আলাদা কিউতে আসে—যেখানে ১ ক্লিকেই উত্তর সংশোধন করা যায়।",
    branches: ["সংশয়পূর্ণ বৃত্ত হাইলাইট", "১ ক্লিকে উত্তর ওভাররাইড"],
    targetTab: "review",
  },
  {
    number: "০৪",
    icon: Award,
    title: "মেধা তালিকা ও প্রশ্ন বিশ্লেষণ",
    desc: "ক/খ/গ/ঘ সেট অনুযায়ী র‍্যাংকিং, পাস হার এবং উত্তর কী আপডেট করে পুনর্মূল্যায়ন সুবিধা।",
    branches: ["সেটভিত্তিক মেধা তালিকা", "প্রশ্নভিত্তিক নির্ভুলতা বিশ্লেষণ"],
    targetTab: "merit",
  },
];

// Sample 8-question OMR pattern for interactive scan & review preview
const SAMPLE_SHEET_ROWS: Array<{
  q: number;
  marked: OptionLetter | "MULTI" | null;
  answer: OptionLetter;
}> = [
  { q: 1, marked: "খ", answer: "খ" },
  { q: 2, marked: "ক", answer: "ক" },
  { q: 3, marked: "গ", answer: "গ" },
  { q: 4, marked: "MULTI", answer: "খ" },
  { q: 5, marked: "ঘ", answer: "ঘ" },
  { q: 6, marked: "গ", answer: "ক" },
  { q: 7, marked: "খ", answer: "খ" },
  { q: 8, marked: null, answer: "গ" },
];

const MERIT_ROWS = [
  { rank: "১", roll: "১০২১৪", name: "তাসনিম জাহান", correct: "৪৮/৫০", wrong: "১", score: "৪৭.৭৫" },
  { rank: "২", roll: "১০২০৮", name: "রাফিউজ্জামান রিফাত", correct: "৪৬/৫০", wrong: "২", score: "৪৫.৫০" },
  { rank: "৩", roll: "১০২৩১", name: "নুসরাত নওশীন", correct: "৪৫/৫০", wrong: "৩", score: "৪৪.২৫" },
  { rank: "৪", roll: "১০২১৯", name: "মাহমুদুল হাসান", correct: "৪৩/৫০", wrong: "৪", score: "৪২.০০" },
];

const ITEM_ACCURACY_BARS = [
  { q: "প্রশ্ন ১", pct: 94 },
  { q: "প্রশ্ন ২", pct: 86 },
  { q: "প্রশ্ন ৩", pct: 62 },
  { q: "প্রশ্ন ৪", pct: 78 },
];

export function OmrEvaluatorSection() {
  const [activeTab, setActiveTab] = useState<OmrTab>("scan");
  const [selectedStepIdx, setSelectedStepIdx] = useState<number>(0);
  const [scanState, setScanState] = useState<"idle" | "scanning" | "done">("done");
  const [q4Override, setQ4Override] = useState<OptionLetter | null>(null);
  const scanTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (scanTimerRef.current) clearTimeout(scanTimerRef.current);
    };
  }, []);

  const handleRunScan = () => {
    if (scanTimerRef.current) clearTimeout(scanTimerRef.current);
    setScanState("scanning");
    scanTimerRef.current = setTimeout(() => {
      setScanState("done");
    }, 650);
  };

  const handleStepSelect = (idx: number) => {
    const step = OMR_FEATURES[idx];
    if (!step) return;
    setSelectedStepIdx(idx);
    setActiveTab(step.targetTab);
    if (step.triggerScan) {
      handleRunScan();
    }
  };

  const handleTabClick = (tab: OmrTab) => {
    setActiveTab(tab);
    if (tab === "scan" && selectedStepIdx > 1) setSelectedStepIdx(0);
    if (tab === "review") setSelectedStepIdx(2);
    if (tab === "merit") setSelectedStepIdx(3);
  };

  // Dynamic Q4 review state
  const isQ4Resolved = q4Override !== null;
  const isQ4Correct = q4Override === "খ";
  const computedCorrect = isQ4Resolved ? (isQ4Correct ? 6 : 5) : 5;
  const computedWrong = isQ4Resolved ? (isQ4Correct ? 1 : 2) : 1;
  const computedScore = Math.max(0, computedCorrect - computedWrong * 0.25);

  return (
    <section className="border-b border-border/70 bg-background py-14 sm:py-20">
      <PageContainer className="space-y-10 sm:space-y-12">
        {/* Centered Section Header matching HowItWorksSection */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="badge-indigo font-solaiman inline-flex items-center gap-1.5">
              <ScanLine className="h-3.5 w-3.5" />
              OMR Evaluator
            </span>
            <span className="badge-teal font-solaiman inline-flex items-center gap-1">
              <QrCode className="h-3 w-3" />
              QR ও অটো গ্রেডিং
            </span>
          </div>

          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black leading-snug text-foreground font-solaiman">
            চোখের পলকে হবে{" "}
            <span className="text-primary">OMR Evaluation!</span>
          </h2>

          <p className="text-sm sm:text-base text-on-surface-variant font-solaiman leading-relaxed">
            দামি OMR মেশিন ছাড়াই সাধারণ প্রিন্টারে ২০ থেকে ১০০ প্রশ্নের শিট
            প্রিন্ট করুন। পরীক্ষার পর মোবাইল ক্যামেরা বা বাল্ক PDF আপলোড করলেই
            মুহূর্তে তৈরি হবে নির্ভুল ফলাফল ও মেধা তালিকা।
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Synced Vertical Tree Timeline & Actions */}
          <div className="lg:col-span-5 space-y-6">
            <div className="relative">
              {OMR_FEATURES.map((feat, idx) => {
                const Icon = feat.icon;
                const isActive = selectedStepIdx === idx;
                const isLast = idx === OMR_FEATURES.length - 1;

                return (
                  <div
                    key={feat.title}
                    className={cn("relative flex items-start gap-3.5", !isLast && "pb-5")}
                  >
                    {/* Vertical Spine */}
                    {!isLast && (
                      <span
                        aria-hidden="true"
                        className="absolute left-[19px] top-10 bottom-0 w-[2px] bg-border"
                      />
                    )}

                    {/* Node Icon Button */}
                    <button
                      type="button"
                      onClick={() => handleStepSelect(idx)}
                      aria-label={feat.title}
                      className={cn(
                        "relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-all cursor-pointer",
                        isActive
                          ? "bg-primary text-white border-primary shadow-sm shadow-primary/25 scale-105"
                          : "bg-card text-on-surface-variant border-border hover:border-primary/40 hover:text-primary"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </button>

                    {/* Borderless Open Content + Tree Branches */}
                    <button
                      type="button"
                      onClick={() => handleStepSelect(idx)}
                      className={cn(
                        "flex-1 text-left rounded-2xl px-3.5 py-2 -mt-1 transition-colors cursor-pointer",
                        isActive
                          ? "bg-accent/55 border-l-2 border-primary"
                          : "hover:bg-card/80"
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "text-[11px] font-black font-solaiman",
                            isActive ? "text-primary" : "text-muted-foreground"
                          )}
                        >
                          ধাপ {feat.number}
                        </span>
                        <h3
                          className={cn(
                            "text-sm sm:text-base font-black font-solaiman",
                            isActive ? "text-primary" : "text-foreground"
                          )}
                        >
                          {feat.title}
                        </h3>
                      </div>

                      <p className="text-xs text-on-surface-variant font-solaiman leading-relaxed mt-1">
                        {feat.desc}
                      </p>

                      {isActive && (
                        <ul className="relative space-y-1 pt-2 mt-2 border-t border-primary/15">
                          {feat.branches.map((branch, bIdx) => {
                            const isLastBranch = bIdx === feat.branches.length - 1;
                            return (
                              <li
                                key={branch}
                                className="relative pl-4 text-[11px] font-bold text-foreground font-solaiman flex items-center gap-1.5"
                              >
                                <span
                                  aria-hidden="true"
                                  className={cn(
                                    "absolute left-0 top-0 w-[1.5px] bg-primary/35",
                                    isLastBranch ? "h-2.5" : "bottom-0"
                                  )}
                                />
                                <span
                                  aria-hidden="true"
                                  className="absolute left-0 top-2.5 h-[1.5px] w-3 bg-primary/35"
                                />
                                <span className="h-1.5 w-1.5 rounded-full bg-tertiary shrink-0" />
                                <span>{branch}</span>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <Button
                asChild
                size="lg"
                className="w-full sm:w-auto rounded-xl bg-primary hover:bg-primary/90 text-white font-bold font-solaiman h-11 px-5 shadow-xs shadow-primary/25"
              >
                <a
                  href={getTenantOnboardingUrl()}
                  className="flex items-center justify-center gap-2"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>ফ্রি অ্যাকাউন্টে চেষ্টা করুন</span>
                </a>
              </Button>

              <Button
                asChild
                size="lg"
                variant="outline"
                className="w-full sm:w-auto rounded-xl border-border bg-card hover:bg-muted text-foreground font-bold font-solaiman h-11 px-5"
              >
                <Link
                  href="/services#omr-verifier"
                  className="flex items-center justify-center gap-1.5"
                >
                  <span>বিস্তারিত জানুন</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>

          {/* Right Interactive 3-Tab OMR Verifier Simulator */}
          <div className="lg:col-span-7">
            <div className="rounded-3xl border border-border bg-card p-4 sm:p-6 shadow-level-2 space-y-5">
              {/* Top Mode/Tab Switcher matching OmrVerifierView */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-background p-1">
                  <button
                    type="button"
                    onClick={() => handleTabClick("scan")}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-xs font-bold font-solaiman transition-colors cursor-pointer",
                      activeTab === "scan"
                        ? "bg-primary text-white shadow-xs"
                        : "text-foreground/75 hover:text-foreground hover:bg-card"
                    )}
                  >
                    ১. স্ক্যান ও কুইক ভেরিফাই
                  </button>

                  <button
                    type="button"
                    onClick={() => handleTabClick("review")}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-xs font-bold font-solaiman transition-colors inline-flex items-center gap-1.5 cursor-pointer",
                      activeTab === "review"
                        ? "bg-primary text-white shadow-xs"
                        : "text-foreground/75 hover:text-foreground hover:bg-card"
                    )}
                  >
                    <span>২. স্মার্ট রিভিউ কিউ</span>
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.2 text-[10px] font-black",
                        activeTab === "review"
                          ? "bg-white/20 text-white"
                          : isQ4Resolved
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-amber-100 text-amber-800"
                      )}
                    >
                      {isQ4Resolved ? "০" : "১"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleTabClick("merit")}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-xs font-bold font-solaiman transition-colors cursor-pointer",
                      activeTab === "merit"
                        ? "bg-primary text-white shadow-xs"
                        : "text-foreground/75 hover:text-foreground hover:bg-card"
                    )}
                  >
                    ৩. মেধা তালিকা ও বিশ্লেষণ
                  </button>
                </div>

                <span className="badge-teal font-solaiman">
                  ইন্টারঅ্যাক্টিভ প্রিভিউ
                </span>
              </div>

              {/* TAB 1: Scan & Quick Verify */}
              {activeTab === "scan" && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                  {/* Mini OMR Sheet Visual with 4 Corner Markers & QR */}
                  <div className="md:col-span-6 relative rounded-2xl border border-border bg-white p-4 shadow-xs space-y-3">
                    {/* 4 Corner Fiducial Markers */}
                    <span className="absolute left-2 top-2 h-2.5 w-2.5 bg-foreground rounded-[2px]" />
                    <span className="absolute right-2 top-2 h-2.5 w-2.5 bg-foreground rounded-[2px]" />
                    <span className="absolute left-2 bottom-2 h-2.5 w-2.5 bg-foreground rounded-[2px]" />
                    <span className="absolute right-2 bottom-2 h-2.5 w-2.5 bg-foreground rounded-[2px]" />

                    {/* Animated Scan Line when scanning */}
                    {scanState === "scanning" && (
                      <div className="pointer-events-none absolute inset-x-3 top-1/2 h-0.5 bg-primary shadow-sm shadow-primary animate-pulse" />
                    )}

                    {/* Sheet Header + QR */}
                    <div className="flex items-center justify-between border-b border-border pb-2 px-2 pt-1">
                      <div className="space-y-0.5 font-solaiman">
                        <p className="text-[11px] font-black text-foreground">
                          রোল: ১০২১৪ • সেট: ক
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          মডেল টেস্ট — OMR শিট
                        </p>
                      </div>
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-foreground">
                        <QrCode className="h-5 w-5" />
                      </div>
                    </div>

                    {/* 8 Sample Bubble Rows */}
                    <div className="grid grid-cols-2 gap-x-3 gap-y-2 px-2 pb-1">
                      {SAMPLE_SHEET_ROWS.map((row) => (
                        <div
                          key={row.q}
                          className="flex items-center justify-between text-[11px]"
                        >
                          <span className="font-bold text-foreground font-solaiman w-4">
                            {toBengaliDigits(row.q)}.
                          </span>
                          <div className="flex items-center gap-1">
                            {OPTIONS.map((opt) => {
                              const isMulti =
                                row.marked === "MULTI" &&
                                (opt === "ক" || opt === "খ");
                              const isFilled =
                                row.marked === opt || isMulti;
                              const isRight =
                                scanState === "done" &&
                                row.marked === row.answer &&
                                opt === row.answer;
                              const isWrong =
                                scanState === "done" &&
                                row.marked !== row.answer &&
                                row.marked !== "MULTI" &&
                                opt === row.marked;

                              return (
                                <span
                                  key={opt}
                                  className={cn(
                                    "h-4 w-4 rounded-full border text-[9px] font-bold flex items-center justify-center font-solaiman transition-colors",
                                    isWrong
                                      ? "bg-rose-600 text-white border-rose-600"
                                      : isMulti && scanState === "done"
                                      ? "bg-amber-500 text-white border-amber-500"
                                      : isRight
                                      ? "bg-emerald-600 text-white border-emerald-600"
                                      : isFilled
                                      ? "bg-primary text-white border-primary"
                                      : "border-border text-muted-foreground"
                                  )}
                                >
                                  {opt}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right Scan Output Panel */}
                  <div className="md:col-span-6 space-y-4">
                    <div className="rounded-2xl border border-border bg-background p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-foreground font-solaiman">
                          {scanState === "scanning"
                            ? "OMR ইঞ্জিন বিশ্লেষণ করছে..."
                            : "তাৎক্ষণিক কুইক ভেরিফাই ফলাফল"}
                        </span>
                        <span className="badge-indigo font-solaiman">
                          {scanState === "scanning" ? "স্ক্যানিং" : "৯৯.৪% নিখুঁত"}
                        </span>
                      </div>

                      {scanState === "scanning" ? (
                        <div className="py-6 flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground font-solaiman">
                          <Loader2 className="h-6 w-6 animate-spin text-primary" />
                          <span>৪ কর্নার মার্কার ও বাবল পড়া হচ্ছে...</span>
                        </div>
                      ) : (
                        <>
                          <div className="grid grid-cols-3 gap-2 text-center font-solaiman">
                            <div className="rounded-xl border border-border bg-card p-2.5">
                              <p className="text-base font-black text-emerald-700">
                                {toBengaliDigits(computedCorrect)}
                              </p>
                              <p className="text-[10px] text-muted-foreground">সঠিক</p>
                            </div>
                            <div className="rounded-xl border border-border bg-card p-2.5">
                              <p className="text-base font-black text-rose-600">
                                {toBengaliDigits(computedWrong)}
                              </p>
                              <p className="text-[10px] text-muted-foreground">ভুল</p>
                            </div>
                            <div className="rounded-xl border border-border bg-card p-2.5">
                              <p className="text-base font-black text-primary">
                                {toBengaliDigits(computedScore)}
                              </p>
                              <p className="text-[10px] text-muted-foreground">নম্বর</p>
                            </div>
                          </div>

                          <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 flex items-center justify-between gap-2 text-[11px] font-solaiman">
                            <span className="text-amber-900 font-semibold">
                              {isQ4Resolved
                                ? "প্রশ্ন ৪ ম্যানুয়ালি যাচাইকৃত ✓"
                                : "প্রশ্ন ৪: একাধিক বৃত্ত — রিভিউ কিউতে আছে"}
                            </span>
                            {!isQ4Resolved && (
                              <button
                                type="button"
                                onClick={() => handleTabClick("review")}
                                className="font-black text-primary hover:underline shrink-0 cursor-pointer"
                              >
                                ঠিক করুন →
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </div>

                    <Button
                      type="button"
                      onClick={handleRunScan}
                      disabled={scanState === "scanning"}
                      className="w-full rounded-xl bg-primary hover:bg-primary/90 text-white font-bold font-solaiman h-10 cursor-pointer"
                    >
                      <ScanLine className="h-4 w-4 mr-1.5" />
                      <span>পুনরায় স্ক্যান চালিয়ে দেখুন</span>
                    </Button>
                  </div>
                </div>
              )}

              {/* TAB 2: Smart Review Queue */}
              {activeTab === "review" && (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-border bg-background p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="space-y-0.5 font-solaiman">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-black text-foreground">
                            রোল #১০২১৪ — তাসনিম জাহান
                          </span>
                          {isQ4Resolved ? (
                            <span className="badge-teal inline-flex items-center gap-1">
                              <CheckCircle2 className="h-3 w-3" />
                              যাচাইকৃত
                            </span>
                          ) : (
                            <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                              রিভিউ প্রয়োজন
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          কারণ: প্রশ্ন ৪-এ ক এবং খ—দুটি বৃত্তেই হালকা দাগ শনাক্ত হয়েছে
                        </p>
                      </div>

                      {isQ4Resolved && (
                        <button
                          type="button"
                          onClick={() => setQ4Override(null)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-muted-foreground hover:text-foreground font-solaiman cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          রিসেট
                        </button>
                      )}
                    </div>

                    {/* Interactive Override Control */}
                    <div className="rounded-xl border border-border bg-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-0.5 font-solaiman">
                        <p className="text-xs font-black text-foreground">
                          প্রশ্ন ৪ (সঠিক উত্তর কী: খ)
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          শিক্ষকের চূড়ান্ত উত্তর নির্বাচন করুন:
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {OPTIONS.map((opt) => {
                          const selected = q4Override === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setQ4Override(opt)}
                              className={cn(
                                "h-9 w-9 rounded-xl border text-xs font-black font-solaiman transition-all cursor-pointer",
                                selected
                                  ? "bg-primary text-white border-primary shadow-xs"
                                  : "bg-background text-foreground border-border hover:border-primary/50"
                              )}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs font-solaiman pt-1">
                      <span className="text-muted-foreground">
                        হালনাগাদকৃত স্কোর (নেগেটিভ ০.২৫সহ):
                      </span>
                      <span className="text-sm font-black text-primary">
                        {toBengaliDigits(computedScore)} / ৮
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: Merit List & Item Analysis */}
              {activeTab === "merit" && (
                <div className="space-y-4">
                  {/* KPI Strip */}
                  <div className="grid grid-cols-3 gap-3 text-center font-solaiman">
                    <div className="rounded-2xl border border-border bg-background p-3">
                      <p className="text-lg font-black text-primary">৯২%</p>
                      <p className="text-[11px] text-muted-foreground">পাসের হার</p>
                    </div>
                    <div className="rounded-2xl border border-border bg-background p-3">
                      <p className="text-lg font-black text-tertiary">৪৪.৮</p>
                      <p className="text-[11px] text-muted-foreground">গড় নম্বর</p>
                    </div>
                    <div className="rounded-2xl border border-border bg-background p-3">
                      <p className="text-lg font-black text-secondary">৪৭.৭৫</p>
                      <p className="text-[11px] text-muted-foreground">সর্বোচ্চ নম্বর</p>
                    </div>
                  </div>

                  {/* Merit Table */}
                  <div className="rounded-2xl border border-border bg-background overflow-hidden">
                    <div className="px-4 py-2.5 border-b border-border bg-card flex items-center justify-between">
                      <span className="text-xs font-black text-foreground font-solaiman inline-flex items-center gap-1.5">
                        <FileCheck2 className="h-3.5 w-3.5 text-primary" />
                        স্বয়ংক্রিয় মেধা তালিকা (নমুনা)
                      </span>
                      <span className="badge-indigo font-solaiman">প্রিন্ট ও CSV</span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs font-solaiman">
                        <thead className="bg-muted/50 text-on-surface-variant">
                          <tr>
                            <th className="px-3.5 py-2 font-bold">ক্রম</th>
                            <th className="px-3.5 py-2 font-bold">রোল</th>
                            <th className="px-3.5 py-2 font-bold">নাম</th>
                            <th className="px-3.5 py-2 font-bold">সঠিক</th>
                            <th className="px-3.5 py-2 font-bold">নম্বর</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border bg-card">
                          {MERIT_ROWS.map((row) => (
                            <tr key={row.roll}>
                              <td className="px-3.5 py-2 font-black text-primary">
                                {row.rank}
                              </td>
                              <td className="px-3.5 py-2">{row.roll}</td>
                              <td className="px-3.5 py-2 font-semibold">{row.name}</td>
                              <td className="px-3.5 py-2 text-tertiary font-bold">
                                {row.correct}
                              </td>
                              <td className="px-3.5 py-2 font-black">{row.score}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Mini Item Accuracy Strip */}
                  <div className="rounded-2xl border border-border bg-background p-3.5 space-y-2">
                    <p className="text-[11px] font-bold text-muted-foreground font-solaiman">
                      প্রশ্নভিত্তিক সঠিক উত্তরের হার
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {ITEM_ACCURACY_BARS.map((bar) => (
                        <div key={bar.q} className="space-y-1 font-solaiman">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-semibold text-foreground">{bar.q}</span>
                            <span className="font-bold text-primary">
                              {toBengaliDigits(bar.pct)}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-border overflow-hidden">
                            <div
                              style={{ width: `${bar.pct}%` }}
                              className="h-full rounded-full bg-primary"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
