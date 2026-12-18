"use client";

import React from "react";
import { FileCheck2, CheckCircle2, AlertTriangle, Award } from "lucide-react";
import { toBengaliDigits } from "@workspace/utils";
import type { OmrSessionStatsSummary } from "../desktop/desktop-omr-view";

interface MobileOmrPulseGridProps {
  stats: OmrSessionStatsSummary;
  onSelectTab: (tab: "scan" | "review" | "results") => void;
}

export const MobileOmrPulseGrid: React.FC<MobileOmrPulseGridProps> = ({
  stats,
  onSelectTab,
}) => {
  const items = [
    {
      label: "মোট খাতা",
      value: `${toBengaliDigits(stats.total)}টি`,
      icon: FileCheck2,
      iconClass: "bg-primary/10 text-primary border-primary/20",
      onClick: () => onSelectTab("scan"),
    },
    {
      label: "যাচাইকৃত",
      value: `${toBengaliDigits(stats.verified)}টি`,
      icon: CheckCircle2,
      iconClass:
        "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
      onClick: () => onSelectTab("results"),
    },
    {
      label: "রিভিউ বাকি",
      value: `${toBengaliDigits(stats.pending)}টি`,
      highlight: stats.pending > 0,
      icon: AlertTriangle,
      iconClass:
        "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
      onClick: () => onSelectTab("review"),
    },
    {
      label: `গড় (${toBengaliDigits(stats.passRate)}% পাস)`,
      value: toBengaliDigits(stats.avgScore),
      icon: Award,
      iconClass:
        "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
      onClick: () => onSelectTab("results"),
    },
  ];

  return (
    <section
      aria-label="OMR পরিসংখ্যান"
      className="grid grid-cols-2 gap-px rounded-2xl border border-border/70 bg-border/60 overflow-hidden w-full print:hidden font-solaiman"
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.label}
            type="button"
            onClick={item.onClick}
            className="min-w-0 bg-card px-3 py-2.5 flex items-center gap-2.5 text-left active:bg-muted/40 transition-colors cursor-pointer"
          >
            <div
              className={`h-8 w-8 rounded-lg border flex items-center justify-center shrink-0 ${item.iconClass}`}
            >
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p
                className={`text-base font-bold tabular-nums leading-tight truncate ${
                  item.highlight
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-foreground"
                }`}
              >
                {item.value}
              </p>
              <p className="text-xs font-medium text-muted-foreground tracking-normal truncate leading-snug">
                {item.label}
              </p>
            </div>
          </button>
        );
      })}
    </section>
  );
};
