"use client";

import React from "react";
import {
  FileText,
  Bookmark,
  Search,
  X,
  RotateCcw,
  List,
  LayoutGrid,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";
import { toBengaliDigits } from "@/modules/subscription-plan/utils";
import type { QuestionPaperViewMode } from "../../hooks/use-question-paper-search-params";
import type { AcademicClassOption } from "../shared/paper-helpers";

interface DesktopPapersToolbarProps {
  activeMainTab: "papers" | "templates";
  onMainTabChange: (tab: "papers" | "templates") => void;
  totalPapers: number;
  templatePapers: number;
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

export const DesktopPapersToolbar: React.FC<DesktopPapersToolbarProps> = ({
  activeMainTab,
  onMainTabChange,
  totalPapers,
  templatePapers,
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
}) => {
  const hasAnyFilter =
    Boolean(searchQuery.trim()) ||
    selectedClassId !== "All" ||
    selectedStatus !== "All" ||
    selectedSort !== "All";

  const handleReset = () => {
    onSearchChange("");
    onClassChange("All");
    onStatusChange("All");
    onSortChange("All");
  };

  return (
    <div className="border-b border-border/60">
      {/* Row 1: Segmented Main Tabs + View Mode Toggle */}
      <div className="px-5 py-3.5 flex items-center justify-between gap-4 border-b border-border/50">
        <div
          role="tablist"
          aria-label="প্রশ্নপত্র ট্যাব"
          className="inline-flex items-center gap-1 rounded-xl bg-muted/60 p-1 border border-border/50"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeMainTab === "papers"}
            onClick={() => onMainTabChange("papers")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-bold font-solaiman tracking-normal transition-all cursor-pointer ${
              activeMainTab === "papers"
                ? "bg-card text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <FileText className="h-4 w-4 text-primary shrink-0" />
            <span>সকল প্রশ্নপত্র</span>
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground tabular-nums">
              {toBengaliDigits(totalPapers)}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeMainTab === "templates"}
            onClick={() => onMainTabChange("templates")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-bold font-solaiman tracking-normal transition-all cursor-pointer ${
              activeMainTab === "templates"
                ? "bg-card text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Bookmark className="h-4 w-4 text-amber-500 shrink-0" />
            <span>ব্লুপ্রিন্ট টেমপ্লেট</span>
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground tabular-nums">
              {toBengaliDigits(templatePapers)}
            </span>
          </button>
        </div>

        {/* View Mode Toggle (only on Papers tab) */}
        {activeMainTab === "papers" && (
          <div className="inline-flex items-center rounded-xl border border-border/70 bg-muted/40 p-1 shrink-0">
            <button
              type="button"
              onClick={() => onViewModeChange("table")}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === "table"
                  ? "bg-card text-primary shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              title="তালিকা ভিউ"
              aria-label="তালিকা ভিউ"
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange("grid")}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === "grid"
                  ? "bg-card text-primary shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              title="গ্রিড ভিউ"
              aria-label="গ্রিড ভিউ"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Row 2: Integrated Filter Strip (Papers tab only) */}
      {activeMainTab === "papers" && (
        <div className="px-5 py-3 bg-muted/20 flex flex-wrap items-center gap-2.5">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="পরীক্ষার নাম বা শিরোনাম দিয়ে খুঁজুন..."
              aria-label="প্রশ্নপত্র খুঁজুন"
              className="h-9.5 w-full rounded-xl border border-border/70 bg-background pl-9 pr-8 text-sm text-foreground placeholder:text-muted-foreground font-solaiman tracking-normal focus:outline-none focus:border-primary/50 transition-colors"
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

          {/* Class Filter */}
          <div className="w-40 shrink-0">
            <Select
              value={selectedClassId}
              onValueChange={(val) => onClassChange(val ?? "All")}
            >
              <SelectTrigger className="h-9.5 w-full rounded-xl border-border/70 bg-background text-xs font-medium font-solaiman">
                <SelectValue placeholder="সব শ্রেণি" />
              </SelectTrigger>
              <SelectContent className="rounded-xl border-border bg-popover font-solaiman">
                <SelectItem value="All">সব শ্রেণি</SelectItem>
                {classes.map((cls) => (
                  <SelectItem key={cls.id} value={cls.id}>
                    {cls.nameBn || cls.nameEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Status Filter */}
          <div className="w-36 shrink-0">
            <Select
              value={selectedStatus}
              onValueChange={(val) => onStatusChange(val ?? "All")}
            >
              <SelectTrigger className="h-9.5 w-full rounded-xl border-border/70 bg-background text-xs font-medium font-solaiman">
                <SelectValue placeholder="সব স্ট্যাটাস" />
              </SelectTrigger>
              <SelectContent className="rounded-xl border-border bg-popover font-solaiman">
                <SelectItem value="All">সব স্ট্যাটাস</SelectItem>
                <SelectItem value="Draft">খসড়া</SelectItem>
                <SelectItem value="Published">প্রকাশিত</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Sort Filter */}
          <div className="w-40 shrink-0">
            <Select
              value={selectedSort}
              onValueChange={(val) => onSortChange(val ?? "All")}
            >
              <SelectTrigger className="h-9.5 w-full rounded-xl border-border/70 bg-background text-xs font-medium font-solaiman">
                <SelectValue placeholder="ক্রমবিন্যাস" />
              </SelectTrigger>
              <SelectContent className="rounded-xl border-border bg-popover font-solaiman">
                <SelectItem value="All">স্বাভাবিক ক্রম</SelectItem>
                <SelectItem value="newest">নতুন তৈরি আগে</SelectItem>
                <SelectItem value="oldest">পুরাতন তৈরি আগে</SelectItem>
                <SelectItem value="title_asc">শিরোনাম (A–Z)</SelectItem>
                <SelectItem value="title_desc">শিরোনাম (Z–A)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Inline Reset Button (only when filtered) */}
          {hasAnyFilter && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 h-9.5 px-3 rounded-xl border border-primary/25 bg-primary/10 hover:bg-primary/15 text-primary text-xs font-bold font-solaiman tracking-normal transition-colors cursor-pointer shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>রিসেট</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
