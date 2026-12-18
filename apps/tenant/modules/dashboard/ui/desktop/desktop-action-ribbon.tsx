"use client";

import React from "react";
import Link from "next/link";
import {
  FilePlus2,
  BookOpen,
  Globe,
  ScanLine,
  ArrowUpRight,
} from "lucide-react";
import type { DashboardRecentPaper } from "../shared/dashboard-types";
import { SpotlightCard } from "../shared/spotlight-card";

interface DesktopActionRibbonProps {
  recentPapers: DashboardRecentPaper[];
}

const STUDIO_TOOLS = [
  {
    href: "/question-papers/create",
    title: "প্রশ্নপত্র তৈরি",
    subtitle: "নতুন পরীক্ষার প্রশ্ন ও নম্বর বণ্টন",
    icon: FilePlus2,
    accent:
      "bg-primary/10 text-primary border-primary/20 group-hover:bg-primary group-hover:text-primary-foreground",
  },
  {
    href: "/question-bank",
    title: "প্রশ্ন ব্যাংক",
    subtitle: "শ্রেণী ও অধ্যায়ভিত্তিক প্রশ্ন খুঁজুন",
    icon: BookOpen,
    accent:
      "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20 group-hover:bg-sky-600 group-hover:text-white",
  },
  {
    href: "/online-exam",
    title: "অনলাইন পরীক্ষা",
    subtitle: "লাইভ পরীক্ষা ও ফলাফল পরিচালনা",
    icon: Globe,
    accent:
      "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 group-hover:bg-emerald-600 group-hover:text-white",
  },
  {
    href: "/omr-verifier",
    title: "OMR ভেরিফায়ার",
    subtitle: "উত্তরপত্র স্ক্যান ও মেরিট লিস্ট",
    icon: ScanLine,
    accent:
      "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20 group-hover:bg-indigo-600 group-hover:text-white",
  },
];

export const DesktopActionRibbon: React.FC<DesktopActionRibbonProps> = ({
  recentPapers,
}) => {
  return (
    <section className="grid grid-cols-12 gap-5 items-stretch">
      {/* Left 5 columns: Last Edited Question Paper Spotlight */}
      <div className="col-span-12 lg:col-span-5 flex flex-col [&>div]:flex-1">
        <SpotlightCard recentPapers={recentPapers} />
      </div>

      {/* Right 7 columns: 4-Tool Studio Dock */}
      <div className="col-span-12 lg:col-span-7 rounded-2xl border border-border/70 bg-card p-4 md:p-5 flex flex-col justify-between gap-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-foreground font-solaiman tracking-normal">
            অ্যাকাডেমিক স্টুডিও টুলস
          </h2>
          <span className="text-xs text-muted-foreground font-body tracking-normal">
            যেকোনো ওয়ার্কফ্লো এক ক্লিকে শুরু করুন
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 flex-1">
          {STUDIO_TOOLS.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.href}
                href={tool.href}
                className="group rounded-xl border border-border/60 bg-background/60 hover:bg-muted/40 hover:border-border p-3.5 flex items-start gap-3 transition-all"
              >
                <div
                  className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${tool.accent}`}
                >
                  <Icon className="h-5 w-5" />
                </div>

                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-sm font-bold text-foreground font-solaiman tracking-normal truncate group-hover:text-primary transition-colors">
                      {tool.title}
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-muted-foreground/60 group-hover:text-primary shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                  <p className="text-xs text-muted-foreground font-body tracking-normal leading-relaxed line-clamp-1">
                    {tool.subtitle}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
};
