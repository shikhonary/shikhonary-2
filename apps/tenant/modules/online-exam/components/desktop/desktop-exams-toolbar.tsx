"use client";

import React from "react";
import { Search, X, RotateCcw, List, LayoutGrid } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";
import type { OnlineExamViewMode } from "../online-exam-filter-bar";
import type { ExamClassOption } from "../shared/exam-helpers";

interface DesktopExamsToolbarProps {
  selectedStatus: string;
  onStatusChange: (status: string) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedClassId: string;
  onClassChange: (value: string) => void;
  selectedSort: string;
  onSortChange: (value: string) => void;
  viewMode: OnlineExamViewMode;
  onViewModeChange: (mode: OnlineExamViewMode) => void;
  onResetAll: () => void;
  classes: ExamClassOption[];
}

const STATUS_TABS = [
  { key: "All", label: "সকল" },
  { key: "LIVE", label: "লাইভ" },
  { key: "SCHEDULED", label: "নির্ধারিত" },
  { key: "DRAFT", label: "খসড়া" },
  { key: "ENDED", label: "সম্পন্ন" },
];

export const DesktopExamsToolbar: React.FC<DesktopExamsToolbarProps> = ({
  selectedStatus,
  onStatusChange,
  searchQuery,
  onSearchChange,
  selectedClassId,
  onClassChange,
  selectedSort,
  onSortChange,
  viewMode,
  onViewModeChange,
  onResetAll,
  classes,
}) => {
  const hasAnyFilter =
    Boolean(searchQuery.trim()) ||
    selectedClassId !== "All" ||
    selectedStatus !== "All" ||
    selectedSort !== "All";

  return (
    <div className="border-b border-border/60 font-solaiman">
      {/* Row 1: Status Tabs + View Toggle */}
      <div className="px-5 py-3.5 border-b border-border/50 flex items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="অনলাইন পরীক্ষা স্ট্যাটাস"
          className="inline-flex items-center gap-1 rounded-xl bg-muted/60 p-1 border border-border/50"
        >
          {STATUS_TABS.map((tab) => {
            const isActive = selectedStatus === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onStatusChange(tab.key)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold tracking-normal transition-all cursor-pointer ${
                  isActive
                    ? "bg-card text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.key === "LIVE" && (
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                )}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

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
      </div>

      {/* Row 2: Inline Search + Class & Sort Filters */}
      <div className="px-5 py-3 bg-muted/20 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="পরীক্ষার শিরোনাম বা কোড দিয়ে খুঁজুন..."
            aria-label="অনলাইন পরীক্ষা খুঁজুন"
            className="h-9.5 w-full rounded-xl border border-border/70 bg-background pl-9 pr-8 text-sm text-foreground placeholder:text-muted-foreground tracking-normal focus:outline-none focus:border-primary/50"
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

        {hasAnyFilter && (
          <button
            type="button"
            onClick={onResetAll}
            className="inline-flex items-center gap-1.5 h-9.5 px-3 rounded-xl border border-primary/25 bg-primary/10 hover:bg-primary/15 text-primary text-xs font-bold tracking-normal transition-colors cursor-pointer shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>রিসেট</span>
          </button>
        )}
      </div>
    </div>
  );
};
