"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import {
  FileText,
  ChevronRight,
  Plus,
  Clock,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileEdit,
  GraduationCap,
} from "lucide-react";
import { toBengaliDigits } from "@/modules/subscription-plan/utils";

interface RecentPaper {
  id: string;
  title: string;
  examName: string;
  className: string;
  status: string;
  total: number;
  timeInMinutes: number;
  questionCount: number;
  subjectCount: number;
  subjects: {
    id: string;
    subjectName: string;
    subjectTotal: number;
  }[];
  createdAt: Date | string;
  updatedAt: Date | string;
}

interface RecentQuestionPapersProps {
  papers: RecentPaper[];
}

export const RecentQuestionPapers: React.FC<RecentQuestionPapersProps> = ({ papers }) => {
  const [statusFilter, setStatusFilter] = useState<"ALL" | "DRAFT" | "PUBLISHED">("ALL");

  const draftCount = papers.filter((p) => p.status !== "Published").length;
  const publishedCount = papers.filter((p) => p.status === "Published").length;

  const filteredPapers = papers.filter((paper) => {
    if (statusFilter === "DRAFT") return paper.status !== "Published";
    if (statusFilter === "PUBLISHED") return paper.status === "Published";
    return true;
  });

  // Find the most recent active draft paper for "Continue Editing" highlight
  const latestDraftPaper = papers.find((p) => p.status !== "Published");

  return (
    <div className="space-y-3 md:space-y-4">
      {/* ── 1. Continue Where You Left Off (Quick Resume Card if draft exists) ── */}
      {latestDraftPaper && statusFilter !== "PUBLISHED" && (
        <div className="relative overflow-hidden rounded-xl md:rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent p-3 md:p-4 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 md:gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/25">
                <FileEdit className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded-md bg-amber-500/20 text-amber-800 dark:text-amber-300 font-solaiman">
                    সর্বশেষ কাজ চালু রাখুন
                  </span>
                  <span className="text-xs text-muted-foreground font-solaiman truncate">
                    {latestDraftPaper.className}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-foreground font-solaiman truncate mt-0.5">
                  {latestDraftPaper.title || latestDraftPaper.examName}
                </h4>
              </div>
            </div>

            <Button
              asChild
              size="sm"
              className="h-8.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs font-solaiman px-4 shadow-2xs shrink-0 cursor-pointer"
            >
              <Link href={`/question-papers/${latestDraftPaper.id}/builder`} className="flex items-center gap-1.5">
                <span>এডিট চালিয়ে যান</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      )}

      {/* ── 2. Main Card Section ── */}
      <div className="rounded-xl md:rounded-3xl border border-border/70 bg-card p-3.5 md:p-5 shadow-2xs space-y-3 md:space-y-4">
        {/* Header & Filter Pill Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 md:gap-3 pb-2.5 md:pb-3 border-b border-border/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-foreground font-solaiman flex items-center gap-1.5">
                <span>পরীক্ষার প্রশ্নপত্রসমূহ</span>
                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-muted text-muted-foreground font-solaiman">
                  {toBengaliDigits(papers.length)}
                </span>
              </h3>
              <p className="text-[11px] text-muted-foreground font-body">
                সকল ড্রাফট ও চূড়ান্ত অনুমোদিত প্রশ্নপত্র
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
            {/* Filter Toggle Pills */}
            <div className="flex items-center gap-1 p-0.5 rounded-xl bg-muted/60 border border-border/60">
              <button
                type="button"
                onClick={() => setStatusFilter("ALL")}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold font-solaiman transition-all cursor-pointer ${
                  statusFilter === "ALL"
                    ? "bg-card text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                সকল ({toBengaliDigits(papers.length)})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("DRAFT")}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold font-solaiman transition-all cursor-pointer ${
                  statusFilter === "DRAFT"
                    ? "bg-card text-amber-600 shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                ড্রাফট ({toBengaliDigits(draftCount)})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("PUBLISHED")}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold font-solaiman transition-all cursor-pointer ${
                  statusFilter === "PUBLISHED"
                    ? "bg-card text-emerald-600 shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <span className="md:hidden">পাবলিশ ({toBengaliDigits(publishedCount)})</span>
                <span className="hidden md:inline">প্রকাশিত ({toBengaliDigits(publishedCount)})</span>
              </button>
            </div>

            <Button
              asChild
              variant="ghost"
              size="sm"
              className="text-xs font-bold text-primary hover:text-primary/90 hover:bg-primary/10 rounded-xl cursor-pointer font-solaiman shrink-0 h-8 px-2.5 hidden sm:inline-flex"
            >
              <Link href="/question-papers" className="flex items-center gap-1">
                <span>সকল দেখুন</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>

        {/* ── Visual Paper Cards Grid (No Flat Generic Table) ── */}
        {filteredPapers.length === 0 ? (
          <div className="py-12 flex flex-col items-center justify-center text-center space-y-2.5">
            <div className="w-12 h-12 rounded-2xl bg-muted/60 text-muted-foreground flex items-center justify-center">
              <FileText className="h-6 w-6" />
            </div>
            <div className="space-y-0.5">
              <p className="text-sm font-bold text-foreground font-solaiman">
                {statusFilter === "ALL"
                  ? "কোনো প্রশ্নপত্র পাওয়া যায়নি"
                  : statusFilter === "DRAFT"
                  ? "কোনো চলমান খসড়া নেই"
                  : (
                    <>
                      <span className="md:hidden">কোনো পাবলিশ প্রশ্নপত্র নেই</span>
                      <span className="hidden md:inline">কোনো প্রকাশিত প্রশ্নপত্র নেই</span>
                    </>
                  )}
              </p>
              <p className="text-xs text-muted-foreground font-body max-w-xs">
                স্বয়ংক্রিয় AI ইঞ্জিন দিয়ে সহজে সম্পূর্ণ সিলেবাসের প্রশ্নপত্র তৈরি করুন।
              </p>
            </div>
            <Button asChild size="sm" className="rounded-xl bg-primary text-primary-foreground text-xs font-bold font-solaiman h-8.5 px-3.5 cursor-pointer mt-1">
              <Link href="/question-papers/create">
                নতুন প্রশ্নপত্র তৈরি
              </Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 md:gap-3.5">
            {filteredPapers.map((paper) => {
              const isPublished = paper.status === "Published";
              const subjectNames = paper.subjects.map((s) => s.subjectName).join(", ");

              return (
                <div
                  key={paper.id}
                  className="group relative flex flex-col justify-between p-3 md:p-4 rounded-xl md:rounded-2xl border border-border/70 bg-card hover:bg-muted/20 hover:border-border transition-all duration-200 hover:shadow-xs"
                >
                  {/* Top: Class Badge + Status Badge */}
                  <div className="flex items-center justify-between gap-2 mb-2 md:mb-2.5">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-primary/10 text-primary text-[11px] font-bold font-solaiman border border-primary/20">
                      <GraduationCap className="w-3 h-3" />
                      <span>{paper.className}</span>
                    </span>

                    <Badge
                      className={`text-[10px] font-bold px-2 py-0.2 rounded-md font-solaiman shrink-0 ${
                        isPublished
                          ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25"
                          : "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-500/25"
                      }`}
                    >
                      {isPublished ? (
                        <>
                          <span className="md:hidden">পাবলিশ</span>
                          <span className="hidden md:inline">প্রকাশিত</span>
                        </>
                      ) : (
                        "খসড়া"
                      )}
                    </Badge>
                  </div>

                  {/* Middle: Title & Subject Summary */}
                  <div className="space-y-0.5 md:space-y-1 mb-2.5 md:mb-3">
                    <Link
                      href={`/question-papers/${paper.id}/builder`}
                      className="text-sm font-bold text-foreground group-hover:text-primary transition-colors font-solaiman line-clamp-1 block leading-snug"
                    >
                      {paper.title || paper.examName}
                    </Link>
                    <p className="text-[11px] text-muted-foreground font-body truncate">
                      {subjectNames || "সাধারণ পরীক্ষা"}
                    </p>
                  </div>

                  {/* Bottom Metadata & Action Row */}
                  <div className="pt-2 md:pt-2.5 border-t border-border/50 flex items-center justify-between gap-2 mt-auto text-xs font-solaiman">
                    <div className="flex items-center gap-2 text-muted-foreground text-[11px]">
                      <span>
                        <strong className="text-foreground">{toBengaliDigits(paper.questionCount)}</strong>টি প্রশ্ন
                      </span>
                      <span>•</span>
                      <span>
                        পূর্ণমান <strong className="text-foreground">{toBengaliDigits(paper.total)}</strong>
                      </span>
                    </div>

                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="h-7 rounded-xl px-2.5 text-xs font-bold text-foreground border-border hover:bg-primary/10 hover:text-primary hover:border-primary/30 transition-all cursor-pointer font-solaiman shrink-0"
                    >
                      <Link href={`/question-papers/${paper.id}/builder`} className="flex items-center gap-1">
                        <span className="md:hidden">বিল্ডার</span>
                        <span className="hidden md:inline">{isPublished ? "বিল্ডার" : "এডিট"}</span>
                        <ChevronRight className="w-3 h-3" />
                      </Link>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
