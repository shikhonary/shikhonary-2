"use client";

import React from "react";
import Link from "next/link";
import { Plus, Sparkles } from "lucide-react";
import { toBengaliDigits } from "@workspace/utils";
import { Button } from "@workspace/ui/components/button";
import type { OnlineExamViewMode } from "../online-exam-filter-bar";
import type {
  ExamActionCallbacks,
  ExamClassOption,
  OnlineExamItem,
} from "../shared/exam-helpers";
import { DesktopExamsToolbar } from "./desktop-exams-toolbar";
import { DesktopExamsTable } from "./desktop-exams-table";
import { DesktopExamsGrid } from "./desktop-exams-grid";
import { DesktopExamsSkeleton } from "./desktop-exams-skeleton";
import { OnlineExamPagination } from "../online-exam-pagination";

interface DesktopExamsViewProps extends ExamActionCallbacks {
  creditBalance?: number;
  total: number;
  live: number;
  draftAndScheduled: number;
  totalAttempts: number;
  isStatsLoading: boolean;
  items: OnlineExamItem[];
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
  viewMode: OnlineExamViewMode;
  onViewModeChange: (mode: OnlineExamViewMode) => void;
  onResetAll: () => void;
  classes: ExamClassOption[];
}

export const DesktopExamsView: React.FC<DesktopExamsViewProps> = ({
  creditBalance,
  total,
  live,
  draftAndScheduled,
  totalAttempts,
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
  viewMode,
  onViewModeChange,
  onResetAll,
  classes,
  ...actions
}) => {
  const pulseItems = [
    {
      label: "মোট অনলাইন পরীক্ষা",
      value: `${toBengaliDigits(total)}টি`,
      detail: "তৈরিকৃত সকল বহুনির্বাচনি পরীক্ষা",
      active: selectedStatus === "All",
      highlight: false,
      onClick: () => onStatusChange("All"),
    },
    {
      label: "চলমান (লাইভ)",
      value: `${toBengaliDigits(live)}টি`,
      detail:
        live > 0
          ? "বর্তমানে শিক্ষার্থীরা অংশ নিচ্ছে"
          : "কোনো পরীক্ষা লাইভ নেই",
      active: selectedStatus === "LIVE",
      highlight: live > 0,
      onClick: () => onStatusChange("LIVE"),
    },
    {
      label: "খসড়া ও নির্ধারিত",
      value: `${toBengaliDigits(draftAndScheduled)}টি`,
      detail: "প্রকাশের অপেক্ষায় থাকা পরীক্ষা",
      active: selectedStatus === "DRAFT",
      highlight: false,
      onClick: () => onStatusChange("DRAFT"),
    },
    {
      label: "মোট অংশগ্রহণ",
      value: `${toBengaliDigits(totalAttempts)} জন`,
      detail: "সকল পরীক্ষায় মোট অংশগ্রহণকারী",
      active: false,
      highlight: false,
      onClick: undefined,
    },
  ];

  return (
    <div className="w-full space-y-6 animate-in fade-in duration-200 font-solaiman">
      {/* Zone 1: Editorial Header */}
      <header className="flex items-end justify-between gap-6">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl lg:text-[28px] font-bold text-foreground tracking-normal leading-snug">
              অনলাইন পরীক্ষা ব্যবস্থাপনা
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/25 bg-amber-500/10 px-3 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-400 shrink-0">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              {creditBalance !== undefined
                ? `ব্যালেন্স: ${toBengaliDigits(creditBalance)} ক্রেডিট · প্রতি নতুন MCQ: ১`
                : "প্রতি নতুন MCQ: ১ ক্রেডিট"}
            </span>
          </div>
          <p className="text-sm text-muted-foreground font-body tracking-normal">
            ডিজিটাল বহুনির্বাচনি পরীক্ষা তৈরি, সরাসরি অ্যান্টি-চিটিং পর্যবেক্ষণ ও স্বয়ংক্রিয় ফলাফল পরিচালনা
          </p>
        </div>

        <Button
          asChild
          className="h-10 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm px-4.5 cursor-pointer shrink-0"
        >
          <Link
            href="/online-exam/create"
            className="inline-flex items-center gap-2"
          >
            <Plus className="h-4 w-4 stroke-[2.5] shrink-0" />
            <span>নতুন অনলাইন পরীক্ষা</span>
          </Link>
        </Button>
      </header>

      {/* Zone 2: Interactive Unified 4-Col Pulse Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px rounded-2xl border border-border/70 bg-border/60 overflow-hidden">
        {pulseItems.map((item) => {
          const inner = (
            <>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-muted-foreground tracking-normal truncate">
                  {item.label}
                </p>
                {item.highlight ? (
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                ) : item.active ? (
                  <span className="h-2 w-2 rounded-full bg-primary shrink-0" />
                ) : null}
              </div>
              {isStatsLoading ? (
                <div className="h-8 w-20 rounded bg-muted animate-pulse" />
              ) : (
                <p
                  className={`text-2xl lg:text-3xl font-bold tabular-nums leading-tight transition-colors ${
                    item.highlight
                      ? "text-emerald-600 dark:text-emerald-400"
                      : item.active
                      ? "text-primary"
                      : "text-foreground group-hover:text-primary"
                  }`}
                >
                  {item.value}
                </p>
              )}
              <p className="text-xs text-muted-foreground font-body tracking-normal truncate">
                {item.detail}
              </p>
            </>
          );

          if (item.onClick) {
            return (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className="group bg-card p-4 lg:px-5 text-left hover:bg-muted/30 transition-colors space-y-1 min-w-0 cursor-pointer"
              >
                {inner}
              </button>
            );
          }

          return (
            <div
              key={item.label}
              className="bg-card p-4 lg:px-5 space-y-1 min-w-0"
            >
              {inner}
            </div>
          );
        })}
      </div>

      {/* Zone 3: Single Flat Exam Hub Surface */}
      <section className="rounded-2xl border border-border/70 bg-card overflow-hidden">
        <DesktopExamsToolbar
          selectedStatus={selectedStatus}
          onStatusChange={onStatusChange}
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          selectedClassId={selectedClassId}
          onClassChange={onClassChange}
          selectedSort={selectedSort}
          onSortChange={onSortChange}
          viewMode={viewMode}
          onViewModeChange={onViewModeChange}
          onResetAll={onResetAll}
          classes={classes}
        />

        {isLoading ? (
          <DesktopExamsSkeleton viewMode={viewMode} />
        ) : viewMode === "grid" ? (
          <DesktopExamsGrid items={items} isError={isError} {...actions} />
        ) : (
          <DesktopExamsTable items={items} isError={isError} {...actions} />
        )}

        {!isLoading && !isError && totalItems > 0 && (
          <div className="px-5 py-3.5 border-t border-border/60 bg-muted/15">
            <OnlineExamPagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalItems}
              limit={limit}
              onPageChange={onPageChange}
              onLimitChange={onLimitChange}
            />
          </div>
        )}
      </section>
    </div>
  );
};
