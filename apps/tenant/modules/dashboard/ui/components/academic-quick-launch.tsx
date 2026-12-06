"use client";

import React from "react";
import Link from "next/link";
import {
  ScanLine,
  BookOpen,
  ArrowRight,
  Sparkles,
  Calculator,
  Compass,
  Atom,
  FlaskConical,
  Dna,
  BookMarked,
  Languages,
  Monitor,
  Globe2,
} from "lucide-react";
import { Button } from "@workspace/ui/components/button";

const subjects = [
  { name: "গণিত", icon: Compass, color: "text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 border-indigo-500/20" },
  { name: "পদার্থবিজ্ঞান", icon: Atom, color: "text-sky-600 dark:text-sky-400 bg-sky-500/10 border-sky-500/20" },
  { name: "রসায়ন", icon: FlaskConical, color: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20" },
  { name: "জীববিজ্ঞান", icon: Dna, color: "text-teal-600 dark:text-teal-400 bg-teal-500/10 border-teal-500/20" },
  { name: "বাংলা", icon: BookMarked, color: "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20" },
  { name: "ইংরেজি", icon: Languages, color: "text-purple-600 dark:text-purple-400 bg-purple-500/10 border-purple-500/20" },
  { name: "আইসিটি", icon: Monitor, color: "text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 border-cyan-500/20" },
  { name: "বাংলাদেশ ও বিশ্ব", icon: Globe2, color: "text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20" },
];

export const AcademicQuickLaunch: React.FC = () => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
      {/* ── 1. OMR Scanner & Fast Evaluation Launcher (/omr-verifier) ── */}
      <div className="relative overflow-hidden rounded-xl md:rounded-3xl border border-indigo-500/25 bg-gradient-to-br from-indigo-500/10 via-card to-card p-3.5 md:p-5 shadow-2xs flex flex-col justify-between space-y-2.5 md:space-y-3 group hover:border-indigo-500/40 transition-colors">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs shadow-indigo-600/30">
              <ScanLine className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/60 font-solaiman">
              স্মার্ট ভেরিফায়ার
            </span>
          </div>

          <div>
            <h4 className="text-sm sm:text-base font-bold text-foreground font-solaiman">
              OMR শিট মূল্যায়ন ও ফলাফল
            </h4>
            <p className="text-xs text-muted-foreground font-body leading-relaxed mt-1">
              মোবাইল ক্যামেরা বা স্ক্যানার দিয়ে উত্তরপত্র স্ক্যান করে নিমেষেই স্বয়ংক্রিয় নম্বর ও মেরিট লিস্ট তৈরি করুন।
            </p>
          </div>
        </div>

        <div className="pt-2">
          <Button
            asChild
            size="sm"
            className="w-full sm:w-auto h-8.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs font-solaiman px-4 shadow-2xs cursor-pointer group-hover:shadow-indigo-600/25 transition-all"
          >
            <Link href="/omr-verifier" className="flex items-center justify-center gap-1.5">
              <span>মূল্যায়ন শুরু করুন</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </Button>
        </div>
      </div>

      {/* ── 2. Subject-wise Question Bank Shortcuts (/question-bank) ── */}
      <div className="rounded-xl md:rounded-3xl border border-border/70 bg-card p-3.5 md:p-5 shadow-2xs flex flex-col justify-between space-y-2.5 md:space-y-3">
        <div className="flex items-center justify-between pb-1.5 border-b border-border/50">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-bold text-foreground font-solaiman">
              বিষয়ভিত্তিক প্রশ্নভাণ্ডার
            </h4>
          </div>

          <Link
            href="/question-bank"
            className="text-[11px] font-bold text-primary hover:underline font-solaiman"
          >
            সব বিষয় ➔
          </Link>
        </div>

        {/* 8 Subject Quick Jump Chips */}
        <div className="grid grid-cols-2 gap-2 pt-0.5">
          {subjects.map((sub, i) => {
            const Icon = sub.icon;
            return (
              <Link
                key={i}
                href="/question-bank"
                className="flex items-center gap-2 p-2 rounded-xl border border-border/60 hover:border-primary/40 bg-muted/20 hover:bg-primary/5 transition-all duration-150 text-xs font-solaiman group"
              >
                <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border ${sub.color}`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <span className="font-semibold text-foreground group-hover:text-primary truncate">
                  {sub.name}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
};
