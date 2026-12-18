"use client";

import React from "react";
import Link from "next/link";
import { Coins, Plus } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { toBengaliDigits } from "@/modules/subscription-plan/utils";
import type { QuestionPaperViewMode } from "../../hooks/use-question-paper-search-params";
import type {
  AcademicClassOption,
  PaperActionCallbacks,
  QuestionPaperItem,
} from "../shared/paper-helpers";
import { DesktopPapersToolbar } from "./desktop-papers-toolbar";
import { DesktopPapersTable } from "./desktop-papers-table";
import { DesktopPapersGrid } from "./desktop-papers-grid";
import { DesktopPapersSkeleton } from "./desktop-papers-skeleton";
import { QuestionPaperPagination } from "../question-paper-pagination";
import { QuestionPaperTemplatesTab } from "../question-paper-templates-tab";

interface DesktopPapersViewProps extends PaperActionCallbacks {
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
  viewMode: QuestionPaperViewMode;
  onViewModeChange: (mode: QuestionPaperViewMode) => void;
  classes: AcademicClassOption[];
}

export const DesktopPapersView: React.FC<DesktopPapersViewProps> = ({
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
  viewMode,
  onViewModeChange,
  classes,
  ...actions
}) => {
  const draftPapers = Math.max(totalPapers - publishedPapers, 0);

  const pulseItems = [
    {
      label: "মোট প্রশ্নপত্র",
      value: `${toBengaliDigits(totalPapers)}টি`,
      detail: `${toBengaliDigits(draftPapers)} খসড়া · ${toBengaliDigits(publishedPapers)} প্রকাশিত`,
      active: activeMainTab === "papers" && selectedStatus === "All",
      onClick: () => {
        onMainTabChange("papers");
        onStatusChange("All");
      },
    },
    {
      label: "প্রকাশিত প্রশ্নপত্র",
      value: `${toBengaliDigits(publishedPapers)}টি`,
      detail: "প্রিন্ট ও পরীক্ষার জন্য প্রস্তুত",
      active: activeMainTab === "papers" && selectedStatus === "Published",
      onClick: () => {
        onMainTabChange("papers");
        onStatusChange("Published");
      },
    },
    {
      label: "ব্লুপ্রিন্ট টেমপ্লেট",
      value: `${toBengaliDigits(templatePapers)}টি`,
      detail: "পুনরায় ব্যবহারযোগ্য ফরম্যাট",
      active: activeMainTab === "templates",
      onClick: () => {
        onMainTabChange("templates");
      },
    },
    {
      label: "গড় পূর্ণমান",
      value: `${toBengaliDigits(averageMarks)} নম্বর`,
      detail: "সকল পরীক্ষার গড় মান",
      active: false,
      onClick: undefined,
    },
  ];

  return (
    <div className="w-full space-y-6 animate-in fade-in duration-200">
      {/* Zone 1: Editorial Header */}
      <header className="flex items-end justify-between gap-6">
        <div className="space-y-1 min-w-0">
          <h1 className="text-2xl lg:text-[28px] font-bold text-foreground font-solaiman tracking-normal leading-snug">
            প্রশ্নপত্র ব্যবস্থাপনা
          </h1>
          <p className="text-sm text-muted-foreground font-body tracking-normal">
            প্রতিষ্ঠানের সকল পরীক্ষার প্রশ্নপত্র তৈরি, সম্পাদনা, উত্তরপত্র ও প্রিন্ট পরিচালনা
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            asChild
            variant="outline"
            className="h-10 rounded-xl border-border bg-card hover:bg-muted/60 text-foreground font-bold text-sm px-4 font-solaiman tracking-normal cursor-pointer"
          >
            <Link
              href="/resource-pricing"
              className="inline-flex items-center gap-2"
            >
              <Coins className="h-4 w-4 text-amber-500 shrink-0" />
              <span>ক্রেডিট রেট চার্ট</span>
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
      </header>

      {/* Zone 2: Interactive Unified Pulse Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px rounded-2xl border border-border/70 bg-border/60 overflow-hidden">
        {pulseItems.map((item) => {
          const content = (
            <>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-muted-foreground font-solaiman tracking-normal truncate">
                  {item.label}
                </p>
                {item.active && (
                  <span className="h-2 w-2 rounded-full bg-primary shrink-0" />
                )}
              </div>
              {isStatsLoading ? (
                <div className="h-8 w-20 rounded bg-muted animate-pulse" />
              ) : (
                <p
                  className={`text-2xl lg:text-3xl font-bold font-solaiman tabular-nums leading-tight transition-colors ${
                    item.active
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
                {content}
              </button>
            );
          }

          return (
            <div
              key={item.label}
              className="bg-card p-4 lg:px-5 space-y-1 min-w-0"
            >
              {content}
            </div>
          );
        })}
      </div>

      {/* Zone 3: Unified Paper Vault Surface */}
      <section className="rounded-2xl border border-border/70 bg-card overflow-hidden">
        <DesktopPapersToolbar
          activeMainTab={activeMainTab}
          onMainTabChange={onMainTabChange}
          totalPapers={totalPapers}
          templatePapers={templatePapers}
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          selectedClassId={selectedClassId}
          onClassChange={onClassChange}
          selectedStatus={selectedStatus}
          onStatusChange={onStatusChange}
          selectedSort={selectedSort}
          onSortChange={onSortChange}
          viewMode={viewMode}
          onViewModeChange={onViewModeChange}
          classes={classes}
        />

        {activeMainTab === "papers" ? (
          <>
            {isLoading ? (
              <DesktopPapersSkeleton viewMode={viewMode} />
            ) : viewMode === "grid" ? (
              <DesktopPapersGrid
                items={items}
                isError={isError}
                {...actions}
              />
            ) : (
              <DesktopPapersTable
                items={items}
                isError={isError}
                {...actions}
              />
            )}

            {!isLoading && !isError && totalItems > 0 && (
              <div className="px-5 py-3.5 border-t border-border/60 bg-muted/15">
                <QuestionPaperPagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={totalItems}
                  limit={limit}
                  onPageChange={onPageChange}
                  onLimitChange={onLimitChange}
                />
              </div>
            )}
          </>
        ) : (
          <div className="p-5">
            <QuestionPaperTemplatesTab />
          </div>
        )}
      </section>
    </div>
  );
};
