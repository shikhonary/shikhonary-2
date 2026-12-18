"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, FileEdit, FileCheck2, Plus } from "lucide-react";
import { toBengaliDigits } from "@/modules/subscription-plan/utils";
import type { DashboardRecentPaper } from "./dashboard-types";
import { formatBengaliRelativeDate } from "./dashboard-helpers";

interface SpotlightCardProps {
  recentPapers: DashboardRecentPaper[];
}

export const SpotlightCard: React.FC<SpotlightCardProps> = ({
  recentPapers,
}) => {
  // recentPapers is already ordered by updatedAt desc from the API
  const lastEditedPaper = recentPapers[0];

  if (lastEditedPaper) {
    const isPublished = lastEditedPaper.status === "Published";
    const subjectText = lastEditedPaper.subjects
      .map((s) => s.subjectName)
      .slice(0, 2)
      .join(", ");

    return (
      <div className="rounded-2xl border border-border/70 bg-card p-4 md:p-5 flex flex-col justify-between gap-4">
        <div className="space-y-2.5 min-w-0">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold font-solaiman tracking-normal ${
                isPublished
                  ? "bg-emerald-500/12 border-emerald-500/25 text-emerald-700 dark:text-emerald-400"
                  : "bg-amber-500/12 border-amber-500/25 text-amber-700 dark:text-amber-400"
              }`}
            >
              {isPublished ? (
                <FileCheck2 className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <FileEdit className="h-3.5 w-3.5 shrink-0" />
              )}
              সর্বশেষ এডিটকৃত প্রশ্নপত্র
            </span>
            <span className="text-xs text-muted-foreground font-solaiman tracking-normal shrink-0">
              {formatBengaliRelativeDate(lastEditedPaper.updatedAt)}
            </span>
          </div>

          <div className="space-y-1 min-w-0">
            <h3 className="text-base md:text-lg font-bold text-foreground font-solaiman tracking-normal leading-snug line-clamp-1">
              {lastEditedPaper.title || lastEditedPaper.examName}
            </h3>
            <p className="text-xs md:text-sm text-muted-foreground font-body tracking-normal leading-relaxed truncate">
              {lastEditedPaper.className}
              {subjectText ? ` · ${subjectText}` : ""} ·{" "}
              {toBengaliDigits(lastEditedPaper.questionCount)}টি প্রশ্ন (পূর্ণমান{" "}
              {toBengaliDigits(lastEditedPaper.total)})
            </p>
          </div>
        </div>

        <Link
          href={`/question-papers/${lastEditedPaper.id}/builder`}
          className="inline-flex items-center justify-center sm:justify-between gap-2 min-h-[44px] w-full rounded-xl border border-primary/25 bg-primary/10 hover:bg-primary/15 text-primary px-4 py-2.5 text-sm font-bold font-solaiman tracking-normal transition-colors"
        >
          <span>
            {isPublished ? "বিল্ডারে প্রশ্নপত্র খুলুন" : "বিল্ডারে এডিট চালিয়ে যান"}
          </span>
          <ArrowRight className="h-4 w-4 shrink-0" />
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border/70 bg-card p-4 md:p-5 flex flex-col justify-between gap-4">
      <div className="space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 border border-primary/20 px-3 py-1 text-xs font-bold text-primary font-solaiman tracking-normal">
          দ্রুত শুরু করুন
        </span>
        <div className="space-y-1">
          <h3 className="text-base md:text-lg font-bold text-foreground font-solaiman tracking-normal leading-snug">
            নতুন পরীক্ষার প্রশ্নপত্র তৈরি করুন
          </h3>
          <p className="text-xs md:text-sm text-muted-foreground font-body tracking-normal leading-relaxed">
            বিষয় ও নম্বর বণ্টন বেছে নিয়ে কয়েক মিনিটেই প্রিন্ট-রেডি প্রশ্নপত্র প্রস্তুত করুন।
          </p>
        </div>
      </div>

      <Link
        href="/question-papers/create"
        className="inline-flex items-center justify-center sm:justify-between gap-2 min-h-[44px] w-full rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2.5 text-sm font-bold font-solaiman tracking-normal transition-colors"
      >
        <span className="inline-flex items-center gap-2">
          <Plus className="h-4 w-4 shrink-0" />
          নতুন প্রশ্নপত্র তৈরি
        </span>
        <ArrowRight className="h-4 w-4 shrink-0" />
      </Link>
    </div>
  );
};
