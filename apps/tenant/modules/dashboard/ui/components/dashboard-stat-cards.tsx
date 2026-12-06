"use client";

import React from "react";
import Link from "next/link";
import { FileText, CheckCircle2, HelpCircle, Coins, ArrowUpRight } from "lucide-react";
import { toBengaliDigits } from "@/modules/subscription-plan/utils";

interface DashboardMetrics {
  totalPapers: number;
  publishedPapers: number;
  draftPapers: number;
  totalQuestions: number;
  creditBalance: number;
  lifetimeCreditsSpent: number;
}

interface DashboardStatCardsProps {
  metrics: DashboardMetrics;
}

export const DashboardStatCards: React.FC<DashboardStatCardsProps> = ({ metrics }) => {
  const cards = [
    {
      label: "মোট প্রশ্নপত্র",
      value: toBengaliDigits(metrics.totalPapers),
      subtext: (
        <>
          <span className="md:hidden">
            {toBengaliDigits(metrics.publishedPapers)} পাবলিশ · {toBengaliDigits(metrics.draftPapers)} ড্রাফট
          </span>
          <span className="hidden md:inline">
            {toBengaliDigits(metrics.publishedPapers)} প্রকাশিত · {toBengaliDigits(metrics.draftPapers)} ড্রাফট
          </span>
        </>
      ),
      badge: "সকল পেপার",
      badgeColor: "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 border-indigo-200/50 dark:border-indigo-800/40",
      icon: FileText,
      iconBg: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20",
      href: "/question-papers",
      borderColor: "hover:border-indigo-500/40",
    },
    {
      label: (
        <>
          <span className="md:hidden">পাবলিশ পরীক্ষা</span>
          <span className="hidden md:inline">প্রকাশিত পরীক্ষা</span>
        </>
      ),
      value: toBengaliDigits(metrics.publishedPapers),
      subtext: "প্রিন্ট ও পরীক্ষার জন্য প্রস্তুত",
      badge: "রেডি",
      badgeColor: "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border-emerald-200/50 dark:border-emerald-800/40",
      icon: CheckCircle2,
      iconBg: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20",
      href: "/question-papers",
      borderColor: "hover:border-emerald-500/40",
    },
    {
      label: "ব্যবহৃত প্রশ্ন সংখ্যা",
      value: toBengaliDigits(metrics.totalQuestions),
      subtext: "পরীক্ষায় সংযুক্ত মোট প্রশ্ন",
      badge: "প্রশ্নব্যাংক",
      badgeColor: "bg-sky-500/10 text-sky-700 dark:text-sky-400 border-sky-500/25",
      icon: HelpCircle,
      iconBg: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20",
      href: "/question-bank",
      borderColor: "hover:border-sky-500/40",
    },
    {
      label: "AI ক্রেডিট ব্যালেন্স",
      value: toBengaliDigits(metrics.creditBalance),
      subtext: `মোট খরচ: ${toBengaliDigits(metrics.lifetimeCreditsSpent)} ক্রেডিট`,
      badge: "টপ-আপ",
      badgeColor: "bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/30",
      icon: Coins,
      iconBg: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20",
      href: "/credits",
      borderColor: "hover:border-amber-500/40",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 md:gap-4">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <Link
            key={idx}
            href={card.href}
            className={`group relative overflow-hidden rounded-xl md:rounded-2xl border border-border/70 bg-card p-3 md:p-4 shadow-2xs transition-all duration-200 hover:shadow-xs hover:-translate-y-0.5 ${card.borderColor} flex flex-col justify-between`}
          >
            {/* Top row: Label + Icon */}
            <div className="flex items-center justify-between gap-2 mb-1.5 md:mb-2.5">
              <span className="text-[11px] md:text-xs font-bold text-muted-foreground font-headline truncate">
                {card.label}
              </span>
              <div
                className={`w-6.5 h-6.5 md:w-8 md:h-8 rounded-lg flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 duration-200 ${card.iconBg} shadow-2xs`}
              >
                <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </div>
            </div>

            {/* Bottom row: Value + Badge */}
            <div className="space-y-0.5 md:space-y-1 relative z-10">
              <div className="flex items-baseline justify-between gap-1.5">
                <p
                  className="text-xl md:text-3xl font-black text-foreground tracking-tight font-solaiman leading-none"
                  style={{ fontFamily: '"SolaimanLipi", "Kalpurush", sans-serif' }}
                >
                  {card.value}
                </p>
                <span
                  className={`hidden sm:inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-md border font-solaiman shrink-0 ${card.badgeColor}`}
                >
                  <span>{card.badge}</span>
                  <ArrowUpRight className="w-2.5 h-2.5 opacity-60 group-hover:opacity-100 transition-opacity" />
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-muted-foreground font-body truncate leading-tight">
                {card.subtext}
              </p>
            </div>
          </Link>
        );
      })}
    </div>
  );
};
