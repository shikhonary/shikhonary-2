"use client";

import React from "react";
import Link from "next/link";
import { FileText, HelpCircle, Globe, ScanLine } from "lucide-react";
import { toBengaliDigits } from "@/modules/subscription-plan/utils";
import type { DashboardMetrics } from "../shared/dashboard-types";

interface MobilePulseStripProps {
  metrics: DashboardMetrics;
}

export const MobilePulseStrip: React.FC<MobilePulseStripProps> = ({
  metrics,
}) => {
  const stats = [
    {
      label: "মোট প্রশ্নপত্র",
      value: toBengaliDigits(metrics.totalPapers),
      icon: FileText,
      iconClass: "bg-primary/10 text-primary border-primary/20",
      href: "/question-papers",
    },
    {
      label: "ব্যবহৃত প্রশ্ন",
      value: toBengaliDigits(metrics.totalQuestions),
      icon: HelpCircle,
      iconClass: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
      href: "/question-bank",
    },
    {
      label: "অনলাইন পরীক্ষা",
      value: toBengaliDigits(metrics.totalOnlineExams),
      liveBadge:
        metrics.liveOnlineExams > 0
          ? `${toBengaliDigits(metrics.liveOnlineExams)} লাইভ`
          : null,
      icon: Globe,
      iconClass:
        "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
      href: "/online-exam",
    },
    {
      label: "OMR সেশন",
      value: toBengaliDigits(metrics.totalOmrSessions),
      icon: ScanLine,
      iconClass:
        "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",
      href: "/omr-verifier",
    },
  ];

  return (
    <section
      aria-label="ড্যাশবোর্ড পরিসংখ্যান"
      className="grid grid-cols-2 gap-px rounded-2xl border border-border/70 bg-border/60 overflow-hidden w-full"
    >
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <Link
            key={stat.label}
            href={stat.href}
            className="min-w-0 bg-card px-3 py-2.5 flex items-center gap-2.5 active:bg-muted/40 transition-colors"
          >
            <div
              className={`h-8 w-8 rounded-lg border flex items-center justify-center shrink-0 ${stat.iconClass}`}
            >
              <Icon className="h-4 w-4" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <p className="text-lg font-bold text-foreground font-solaiman tabular-nums leading-tight">
                  {stat.value}
                </p>
                {stat.liveBadge && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 font-solaiman leading-none shrink-0">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    {stat.liveBadge}
                  </span>
                )}
              </div>
              <p className="text-xs font-medium text-muted-foreground font-solaiman tracking-normal truncate leading-snug">
                {stat.label}
              </p>
            </div>
          </Link>
        );
      })}
    </section>
  );
};
