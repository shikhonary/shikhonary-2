"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  FileText,
  CheckCircle2,
  Bookmark,
  BookOpen,
  Search,
  X,
  FileQuestion,
  AlertTriangle,
  Plus,
} from "lucide-react";
import { toBengaliDigits } from "@/modules/subscription-plan/utils";
import type {
  AcademicClassOption,
  PaperActionCallbacks,
  QuestionPaperItem,
} from "../shared/paper-helpers";
import { MobilePapersFilterSheet } from "./mobile-papers-filter-sheet";
import { MobilePaperCard } from "./mobile-paper-card";
import { MobilePapersSkeleton } from "./mobile-papers-skeleton";
import { QuestionPaperPagination } from "../question-paper-pagination";
import { QuestionPaperTemplatesTab } from "../question-paper-templates-tab";

interface MobilePapersViewProps extends PaperActionCallbacks {
  activeMainTab: "papers" | "templates";
  onMainTabChange: (tab: "papers" | "templates") => void;
  totalPapers: number;
  publishedPapers: number;
  templatePapers: number;
  averageMarks: number;
  isStatsLoading: boolean;
  items: QuestionPaperItem[];
  isLoading: boolean;
  isError: boolean;
  totalItems: number;
  totalPages: number;
  currentPage: number;
  limit: number;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedClassId: string;
  onClassChange: (value: string) => void;
  selectedStatus: string;
  onStatusChange: (value: string) => void;
  selectedSort: string;
  onSortChange: (value: string) => void;
  classes: AcademicClassOption[];
}

export const MobilePapersView: React.FC<MobilePapersViewProps> = ({
  activeMainTab,
  onMainTabChange,
  totalPapers,
  publishedPapers,
  templatePapers,
  averageMarks,
  isStatsLoading,
  items,
  isLoading,
  isError,
  totalItems,
  totalPages,
  currentPage,
  limit,
  onPageChange,
  onLimitChange,
  searchQuery,
  onSearchChange,
  selectedClassId,
  onClassChange,
  selectedStatus,
  onStatusChange,
  selectedSort,
  onSortChange,
  classes,
  ...actions
}) => {
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const compactStats = [
    {
      label: "মোট প্রশ্নপত্র",
      value: `${toBengaliDigits(totalPapers)}টি`,
      icon: FileText,
      iconClass: "bg-primary/10 text-primary border-primary/20",
      onClick: () => {
        onMainTabChange("papers");
        onStatusChange("All");
      },
    },
    {
      label: "প্রকাশিত",
      value: `${toBengaliDigits(publishedPapers)}টি`,
      icon: CheckCircle2,
      iconClass:
        "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
      onClick: () => {
        onMainTabChange("papers");
        onStatusChange("Published");
      },
    },
    {
      label: "টেমপ্লেট",
      value: `${toBengaliDigits(templatePapers)}টি`,
      icon: Bookmark,
      iconClass:
        "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
      onClick: () => onMainTabChange("templates"),
    },
    {
      label: "গড় পূর্ণমান",
      value: `${toBengaliDigits(averageMarks)} নম্বর`,
      icon: BookOpen,
      iconClass:
        "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
      onClick: undefined,
    },
  ];

  const pills = [
    {
      key: "ALL",
      label: "সকল",
      active: activeMainTab === "papers" && selectedStatus === "All",
      onClick: () => {
        onMainTabChange("papers");
        onStatusChange("All");
      },
    },
    {
      key: "DRAFT",
      label: "খসড়া",
      active: activeMainTab === "papers" && selectedStatus === "Draft",
      onClick: () => {
        onMainTabChange("papers");
        onStatusChange("Draft");
      },
    },
    {
      key: "PUBLISHED",
      label: "প্রকাশিত",
      active: activeMainTab === "papers" && selectedStatus === "Published",
      onClick: () => {
        onMainTabChange("papers");
        onStatusChange("Published");
      },
    },
    {
      key: "TEMPLATES",
      label: `টেমপ্লেট (${toBengaliDigits(templatePapers)})`,
      active: activeMainTab === "templates",
      onClick: () => onMainTabChange("templates"),
    },
  ];

  return (
    <div className="w-full space-y-4 pb-4 animate-in fade-in duration-200">
      {/* 1. Compact Header with Create Question Paper CTA */}
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-foreground font-solaiman tracking-normal leading-snug">
            প্রশ্নপত্রসমূহ
          </h1>
          <p className="text-xs text-muted-foreground font-body tracking-normal truncate">
            তৈরি, সম্পাদনা ও প্রিন্ট পরিচালনা
          </p>
        </div>

        <Link
          href="/question-papers/create"
          className="inline-flex items-center gap-1.5 h-9.5 px-3.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold font-solaiman tracking-normal shrink-0 active:scale-[0.98] transition-all"
        >
          <Plus className="h-4 w-4 stroke-[2.5] shrink-0" />
          <span>নতুন প্রশ্নপত্র</span>
        </Link>
      </header>

      {/* 2. Compact Unified 2x2 Interactive Stat Grid */}
      <section
        aria-label="প্রশ্নপত্র পরিসংখ্যান"
        className="grid grid-cols-2 gap-px rounded-2xl border border-border/70 bg-border/60 overflow-hidden w-full"
      >
        {compactStats.map((stat) => {
          const Icon = stat.icon;
          const inner = (
            <>
              <div
                className={`h-8 w-8 rounded-lg border flex items-center justify-center shrink-0 ${stat.iconClass}`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1 text-left">
                {isStatsLoading ? (
                  <div className="h-5 w-12 rounded bg-muted animate-pulse" />
                ) : (
                  <p className="text-base font-bold text-foreground font-solaiman tabular-nums leading-tight truncate">
                    {stat.value}
                  </p>
                )}
                <p className="text-xs font-medium text-muted-foreground font-solaiman tracking-normal truncate leading-snug">
                  {stat.label}
                </p>
              </div>
            </>
          );

          if (stat.onClick) {
            return (
              <button
                key={stat.label}
                type="button"
                onClick={stat.onClick}
                className="min-w-0 bg-card px-3 py-2.5 flex items-center gap-2.5 active:bg-muted/40 transition-colors cursor-pointer"
              >
                {inner}
              </button>
            );
          }

          return (
            <div
              key={stat.label}
              className="min-w-0 bg-card px-3 py-2.5 flex items-center gap-2.5"
            >
              {inner}
            </div>
          );
        })}
      </section>

      {/* 3. Search + Filter Sheet (Papers tab only) */}
      {activeMainTab === "papers" && (
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="প্রশ্নপত্র খুঁজুন..."
              aria-label="প্রশ্নপত্র খুঁজুন"
              className="h-10 w-full rounded-xl border border-border/70 bg-card pl-9 pr-8 text-sm text-foreground placeholder:text-muted-foreground font-solaiman tracking-normal focus:outline-none focus:border-primary/50"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                aria-label="খোঁজা মুছুন"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <MobilePapersFilterSheet
            open={filterSheetOpen}
            onOpenChange={setFilterSheetOpen}
            selectedClassId={selectedClassId}
            onClassChange={onClassChange}
            selectedSort={selectedSort}
            onSortChange={onSortChange}
            classes={classes}
          />
        </div>
      )}

      {/* 4. 1-Tap Horizontal Status / Tab Pills */}
      <div className="-mx-4 px-4 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-2 w-max pb-0.5">
          {pills.map((pill) => (
            <button
              key={pill.key}
              type="button"
              onClick={pill.onClick}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold font-solaiman tracking-normal border transition-colors whitespace-nowrap cursor-pointer ${
                pill.active
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card text-muted-foreground border-border/70"
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {/* 5. Cards List or Templates Tab */}
      {activeMainTab === "papers" ? (
        <>
          {isLoading ? (
            <MobilePapersSkeleton />
          ) : isError ? (
            <div className="rounded-2xl border border-border/70 bg-card p-8 text-center space-y-2">
              <AlertTriangle className="h-8 w-8 mx-auto text-rose-500" />
              <p className="text-sm font-bold text-foreground font-solaiman tracking-normal">
                প্রশ্নপত্র লোড করা যায়নি
              </p>
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-2xl border border-border/70 bg-card p-8 text-center space-y-3">
              <div className="mx-auto h-11 w-11 rounded-2xl bg-muted text-muted-foreground flex items-center justify-center">
                <FileQuestion className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-foreground font-solaiman tracking-normal">
                  কোনো প্রশ্নপত্র পাওয়া যায়নি
                </p>
                <p className="text-xs text-muted-foreground font-body tracking-normal">
                  ফিল্টার পরিবর্তন করুন বা নতুন প্রশ্নপত্র তৈরি করুন।
                </p>
              </div>
              <Link
                href="/question-papers/create"
                className="inline-flex items-center justify-center gap-1.5 min-h-[42px] rounded-xl bg-primary text-primary-foreground px-4 text-xs font-bold font-solaiman tracking-normal"
              >
                <Plus className="h-4 w-4" />
                নতুন প্রশ্নপত্র তৈরি
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <MobilePaperCard key={item.id} item={item} {...actions} />
              ))}
            </div>
          )}

          {!isLoading && !isError && totalItems > 0 && (
            <QuestionPaperPagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalItems}
              limit={limit}
              onPageChange={onPageChange}
              onLimitChange={onLimitChange}
            />
          )}
        </>
      ) : (
        <QuestionPaperTemplatesTab />
      )}
    </div>
  );
};
