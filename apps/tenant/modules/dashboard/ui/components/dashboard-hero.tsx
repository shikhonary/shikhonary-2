"use client";

import React from "react";
import Link from "next/link";
import { useTenant } from "@/modules/layout/ui/components/tenant-provider";
import { Button } from "@workspace/ui/components/button";
import { Plus, BookOpen, Sparkles, School } from "lucide-react";

function getBengaliGreeting(): string {
  const now = new Date();
  const dhakaTimeString = now.toLocaleString("en-US", {
    timeZone: "Asia/Dhaka",
    hour12: false,
    hour: "numeric",
  });
  const hour = parseInt(dhakaTimeString, 10);

  if (hour >= 5 && hour < 12) {
    return "শুভ সকাল";
  } else if (hour >= 12 && hour < 15) {
    return "শুভ দুপুর";
  } else if (hour >= 15 && hour < 18) {
    return "শুভ অপরাহ্ন";
  } else if (hour >= 18 && hour < 22) {
    return "শুভ সন্ধ্যা";
  } else {
    return "শুভ রাত্রি";
  }
}

export const DashboardHero: React.FC = () => {
  const { tenant, user } = useTenant();
  const greeting = getBengaliGreeting();
  const displayName = user?.name ? user.name.split(" ")[0] : "শিক্ষক";
  const institutionName = tenant.nameBn || tenant.name;

  return (
    <div className="relative overflow-hidden rounded-xl md:rounded-3xl border border-border/70 bg-card p-3.5 md:p-6 shadow-xs">
      {/* Ambient background glow */}
      <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-indigo-500/10 blur-3xl" />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-3 md:gap-4">
        {/* Left: Greeting & Quick Institution Identity */}
        <div className="space-y-1 sm:space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-[11px] font-bold font-solaiman border border-primary/20">
              <span className="w-1.5 h-1.5 rounded-full bg-primary inline-block animate-pulse" />
              অ্যাকাডেমিক কমান্ড সেন্টার
            </span>
            <span className="text-muted-foreground/60 text-xs hidden sm:inline">•</span>
            <span className="text-xs text-muted-foreground font-headline truncate max-w-[220px] sm:max-w-xs">
              {institutionName}
            </span>
          </div>

          <div className="pt-0.5">
            <h1 className="text-lg md:text-2xl font-black tracking-tight text-foreground font-solaiman flex items-baseline gap-2">
              <span>{greeting}, {displayName}!</span>
            </h1>
            <p className="text-[11px] md:text-xs text-muted-foreground font-body leading-snug md:leading-relaxed mt-0.5 max-w-xl">
              প্রশ্নপত্র প্রণয়ন, ডিজিটাল প্রশ্নব্যাংক অনুসন্ধান ও পরীক্ষা মূল্যায়ন পরিচালনা করুন।
            </p>
          </div>
        </div>

        {/* Right: Primary Fast Action Buttons */}
        <div className="flex items-center gap-2 md:gap-2.5 shrink-0 pt-0.5 md:pt-0">
          <Button
            asChild
            variant="outline"
            className="rounded-xl border border-border hover:bg-muted/70 text-foreground font-bold text-xs sm:text-sm px-3 md:px-3.5 h-9 sm:h-10 transition-all cursor-pointer font-solaiman"
          >
            <Link href="/question-bank" className="flex items-center gap-1.5">
              <BookOpen className="h-4 w-4 text-primary shrink-0" />
              <span className="md:hidden">প্রশ্নব্যাংক</span>
              <span className="hidden md:inline">প্রশ্নব্যাংক অনুসন্ধান</span>
            </Link>
          </Button>

          <Button
            asChild
            className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs sm:text-sm px-3.5 md:px-4 h-9 sm:h-10 transition-all active:scale-95 shadow-xs shadow-primary/25 cursor-pointer font-solaiman"
          >
            <Link href="/question-papers/create" className="flex items-center gap-1.5">
              <Plus className="h-4 w-4 stroke-[2.5] shrink-0" />
              <span>নতুন প্রশ্নপত্র তৈরি</span>
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
};
