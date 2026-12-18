"use client";

import React from "react";
import Link from "next/link";
import { BookOpen, Plus, Calendar } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { useTenant } from "@/modules/layout/ui/components/tenant-provider";
import { toBengaliDigits } from "@/modules/subscription-plan/utils";
import type { DashboardMetrics } from "../shared/dashboard-types";
import {
  getBengaliGreeting,
  getBengaliTodayLabel,
} from "../shared/dashboard-helpers";

interface DesktopEditorialHeaderProps {
  metrics: DashboardMetrics;
}

export const DesktopEditorialHeader: React.FC<DesktopEditorialHeaderProps> = ({
  metrics,
}) => {
  const { tenant, user } = useTenant();
  const greeting = getBengaliGreeting();
  const todayLabel = getBengaliTodayLabel();
  const firstName = user?.name ? user.name.trim().split(" ")[0] : "শিক্ষক";
  const institutionName = tenant.nameBn || tenant.name;

  const pulseItems = [
    {
      label: "মোট প্রশ্নপত্র",
      value: toBengaliDigits(metrics.totalPapers),
      detail: `${toBengaliDigits(metrics.publishedPapers)} প্রকাশিত · ${toBengaliDigits(metrics.draftPapers)} খসড়া`,
      href: "/question-papers",
    },
    {
      label: "ব্যবহৃত প্রশ্ন",
      value: toBengaliDigits(metrics.totalQuestions),
      detail: "সক্রিয় প্রশ্নপত্রে সংযুক্ত",
      href: "/question-bank",
    },
    {
      label: "অনলাইন পরীক্ষা",
      value: toBengaliDigits(metrics.totalOnlineExams),
      detail:
        metrics.liveOnlineExams > 0
          ? `${toBengaliDigits(metrics.liveOnlineExams)}টি লাইভ চলছে`
          : "ডিজিটাল পরীক্ষা পরিচালনা",
      highlight: metrics.liveOnlineExams > 0,
      href: "/online-exam",
    },
    {
      label: "OMR সেশন",
      value: toBengaliDigits(metrics.totalOmrSessions),
      detail: "উত্তরপত্র স্ক্যান ও মূল্যায়ন",
      href: "/omr-verifier",
    },
  ];

  return (
    <header className="space-y-5">
      {/* Top Row: Open Editorial Greeting + Primary Action */}
      <div className="flex items-end justify-between gap-6">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2.5 text-xs text-muted-foreground font-solaiman tracking-normal">
            <span className="inline-flex items-center gap-1.5 font-semibold text-foreground/80 truncate max-w-md">
              <span className="h-2 w-2 rounded-full bg-primary shrink-0" />
              {institutionName}
            </span>
            <span className="text-border">•</span>
            <span className="inline-flex items-center gap-1.5 shrink-0">
              <Calendar className="h-3.5 w-3.5" />
              {todayLabel}
            </span>
          </div>

          <h1 className="text-2xl lg:text-[28px] font-bold text-foreground font-solaiman tracking-normal leading-snug">
            {greeting}, {firstName}
          </h1>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            asChild
            variant="outline"
            className="h-10 rounded-xl border-border bg-card hover:bg-muted/60 text-foreground font-bold text-sm px-4 font-solaiman tracking-normal cursor-pointer"
          >
            <Link href="/question-bank" className="inline-flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-primary shrink-0" />
              <span>প্রশ্ন ব্যাংক</span>
            </Link>
          </Button>

          <Button
            asChild
            className="h-10 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm px-4.5 font-solaiman tracking-normal cursor-pointer"
          >
            <Link
              href="/question-papers/create"
              className="inline-flex items-center gap-2"
            >
              <Plus className="h-4 w-4 stroke-[2.5] shrink-0" />
              <span>নতুন প্রশ্নপত্র তৈরি</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* Inline Pulse Bar (2x2 on tablet, 4-col on desktop, zero redundant credit KPI) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px rounded-2xl border border-border/70 bg-border/60 overflow-hidden">
        {pulseItems.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="group bg-card p-4 lg:px-5 hover:bg-muted/30 transition-colors space-y-1 min-w-0"
          >
            <p className="text-xs font-semibold text-muted-foreground font-solaiman tracking-normal truncate">
              {item.label}
            </p>
            <p className="text-2xl lg:text-3xl font-bold text-foreground font-solaiman tabular-nums leading-tight group-hover:text-primary transition-colors">
              {item.value}
            </p>
            <p
              className={`text-xs font-body tracking-normal truncate ${
                item.highlight
                  ? "text-emerald-600 dark:text-emerald-400 font-semibold"
                  : "text-muted-foreground"
              }`}
            >
              {item.detail}
            </p>
          </Link>
        ))}
      </div>
    </header>
  );
};
