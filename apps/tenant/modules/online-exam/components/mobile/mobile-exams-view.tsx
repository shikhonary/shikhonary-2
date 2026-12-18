"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Clock,
  Globe,
  PlayCircle,
  Plus,
  Search,
  Users,
  X,
} from "lucide-react";
import { toBengaliDigits } from "@workspace/utils";
import type {
  ExamActionCallbacks,
  ExamClassOption,
  OnlineExamItem,
} from "../shared/exam-helpers";
import { MobileExamsFilterSheet } from "./mobile-exams-filter-sheet";
import { MobileExamCard } from "./mobile-exam-card";
import { MobileExamsSkeleton } from "./mobile-exams-skeleton";
import { OnlineExamPagination } from "../online-exam-pagination";

interface MobileExamsViewProps extends ExamActionCallbacks {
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
  classes: ExamClassOption[];
}

const STATUS_PILLS = [
  { key: "All", label: "সকল" },
  { key: "LIVE", label: "লাইভ" },
  { key: "DRAFT", label: "খসড়া" },
  { key: "SCHEDULED", label: "নির্ধারিত" },
  { key: "ENDED", label: "সম্পন্ন" },
];

export const MobileExamsView: React.FC<MobileExamsViewProps> = ({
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
  classes,
  ...actions
}) => {
  const [filterOpen, setFilterOpen] = useState(false);

  const compactStats = [
    {
      label: "মোট পরীক্ষা",
      value: `${toBengaliDigits(total)}টি`,
      icon: Globe,
      iconClass: "bg-primary/10 text-primary border-primary/20",
      onClick: () => onStatusChange("All"),
    },
    {
      label: "চলমান (লাইভ)",
      value: `${toBengaliDigits(live)}টি`,
      highlight: live > 0,
      icon: PlayCircle,
      iconClass:
        "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
      onClick: () => onStatusChange("LIVE"),
    },
    {
      label: "খসড়া ও নির্ধারিত",
      value: `${toBengaliDigits(draftAndScheduled)}টি`,
      icon: Clock,
      iconClass:
        "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
      onClick: () => onStatusChange("DRAFT"),
    },
    {
      label: "মোট অংশগ্রহণ",
      value: `${toBengaliDigits(totalAttempts)} জন`,
      icon: Users,
      iconClass:
        "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
      onClick: undefined,
    },
  ];

  return (
    <div className="w-full space-y-4 pb-4 animate-in fade-in duration-200 font-solaiman">
      {/* 1. Compact Header with Create CTA */}
      <header className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-foreground tracking-normal leading-snug truncate">
            অনলাইন পরীক্ষা
          </h1>
          <p className="text-xs text-muted-foreground font-body tracking-normal truncate">
            {creditBalance !== undefined
              ? `ব্যালেন্স: ${toBengaliDigits(creditBalance)} · ১ ক্রেডিট/MCQ`
              : "প্রতি নতুন MCQ: ১ ক্রেডিট"}
          </p>
        </div>

        <Link
          href="/online-exam/create"
          className="inline-flex items-center gap-1.5 h-9.5 px-3.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold tracking-normal shrink-0 active:scale-[0.98] transition-all"
        >
          <Plus className="h-4 w-4 stroke-[2.5] shrink-0" />
          <span>নতুন পরীক্ষা</span>
        </Link>
      </header>

      {/* 2. Compact Unified 2x2 Interactive Stat Grid */}
      <section
        aria-label="অনলাইন পরীক্ষা পরিসংখ্যান"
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
                  <p
                    className={`text-base font-bold tabular-nums leading-tight truncate ${
                      stat.highlight
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-foreground"
                    }`}
                  >
                    {stat.value}
                  </p>
                )}
                <p className="text-xs font-medium text-muted-foreground tracking-normal truncate leading-snug">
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

      {/* 3. Search + Compact Filter Drawer */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="পরীক্ষা বা কোড খুঁজুন..."
            aria-label="অনলাইন পরীক্ষা খুঁজুন"
            className="h-10 w-full rounded-xl border border-border/70 bg-card pl-9 pr-8 text-sm text-foreground placeholder:text-muted-foreground tracking-normal focus:outline-none focus:border-primary/50"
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

        <MobileExamsFilterSheet
          open={filterOpen}
          onOpenChange={setFilterOpen}
          selectedClassId={selectedClassId}
          onClassChange={onClassChange}
          selectedSort={selectedSort}
          onSortChange={onSortChange}
          classes={classes}
        />
      </div>

      {/* 4. 1-Tap Horizontal Status Pills */}
      <div className="-mx-4 px-4 overflow-x-auto no-scrollbar touch-pan-x">
        <div className="flex items-center gap-2 w-max pb-0.5">
          {STATUS_PILLS.map((pill) => {
            const isActive = selectedStatus === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => onStatusChange(pill.key)}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 ${
                  isActive
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card text-muted-foreground border-border/70"
                }`}
              >
                {pill.key === "LIVE" && (
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isActive
                        ? "bg-primary-foreground"
                        : "bg-emerald-500 animate-pulse"
                    }`}
                  />
                )}
                <span>{pill.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. Cards List + Never-Breaking Pagination */}
      {isLoading ? (
        <MobileExamsSkeleton />
      ) : isError ? (
        <div className="rounded-2xl border border-border/70 bg-card p-8 text-center space-y-2">
          <AlertTriangle className="h-8 w-8 mx-auto text-rose-500" />
          <p className="text-sm font-bold text-foreground">
            অনলাইন পরীক্ষা লোড করা যায়নি
          </p>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-border/70 bg-card p-8 text-center space-y-3">
          <div className="mx-auto h-11 w-11 rounded-2xl bg-muted text-muted-foreground flex items-center justify-center">
            <Globe className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-bold text-foreground">
              কোনো অনলাইন পরীক্ষা পাওয়া যায়নি
            </p>
            <p className="text-xs text-muted-foreground font-body">
              ফিল্টার পরিবর্তন করুন বা নতুন পরীক্ষা তৈরি করুন।
            </p>
          </div>
          <Link
            href="/online-exam/create"
            className="inline-flex items-center justify-center gap-1.5 min-h-[42px] rounded-xl bg-primary text-primary-foreground px-4 text-xs font-bold"
          >
            <Plus className="h-4 w-4" />
            নতুন পরীক্ষা তৈরি
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <MobileExamCard key={item.id} item={item} {...actions} />
          ))}
        </div>
      )}

      {!isLoading && !isError && totalItems > 0 && (
        <OnlineExamPagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          limit={limit}
          onPageChange={onPageChange}
          onLimitChange={onLimitChange}
        />
      )}
    </div>
  );
};
