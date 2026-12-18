"use client"

import React from "react"
import {
  Bookmark,
  BookOpen,
  HelpCircle,
  Tag,
  FileText,
  Sparkles,
  ArrowUpDown,
  X,
} from "lucide-react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { cn } from "@workspace/ui/lib/utils"
import { MCQ_TYPE_OPTIONS } from "@workspace/utils"
import { toBengaliDigits } from "@/modules/subscription-plan/utils"

export interface PickerFilterControlsProps {
  onlyBookmarked: boolean
  bookmarkedCount: number
  onToggleBookmarked: () => void
  isChapterApplicable: boolean
  chapters: Array<{ id: string; nameBn?: string | null; nameEn?: string | null }>
  selectedChapterId: string
  onChapterChange: (val: string) => void
  isMcqCategory: boolean
  selectedMcqType: string
  onMcqTypeChange: (val: string) => void
  boardYears: Array<{ rawRef: string; count: number }>
  selectedBoard: string
  onBoardChange: (val: string) => void
  sources: Array<{ rawSource: string; count: number }>
  selectedSource: string
  onSourceChange: (val: string) => void
  ownershipFilter: "ALL" | "OWN" | "GLOBAL"
  onToggleOwnOnly: () => void
  sortOrder: "newest" | "oldest"
  onSortOrderChange: (val: "newest" | "oldest") => void
}

export const PickerFilterControls: React.FC<PickerFilterControlsProps> = ({
  onlyBookmarked,
  bookmarkedCount,
  onToggleBookmarked,
  isChapterApplicable,
  chapters,
  selectedChapterId,
  onChapterChange,
  isMcqCategory,
  selectedMcqType,
  onMcqTypeChange,
  boardYears,
  selectedBoard,
  onBoardChange,
  sources,
  selectedSource,
  onSourceChange,
  ownershipFilter,
  onToggleOwnOnly,
  sortOrder,
  onSortOrderChange,
}) => {
  return (
    <div className="divide-y divide-border/60 text-xs">
      {/* 1. Quick Toggles: Bookmarked & Own Questions */}
      <div className="p-3.5 space-y-2">
        <button
          type="button"
          onClick={onToggleBookmarked}
          className={cn(
            "w-full px-3 py-2.5 rounded-xl border flex items-center justify-between transition-colors cursor-pointer",
            onlyBookmarked
              ? "bg-amber-500/15 border-amber-500/35 text-amber-700 dark:text-amber-300"
              : "bg-background border-border/70 hover:bg-muted/30 text-foreground"
          )}
        >
          <span className="inline-flex items-center gap-2 font-semibold">
            <Bookmark
              className={cn(
                "size-4",
                onlyBookmarked ? "fill-current" : "text-muted-foreground"
              )}
            />
            <span>বুকমার্ককৃত প্রশ্ন</span>
          </span>
          <span className="px-2 py-0.5 rounded-full text-xs font-semibold tabular-nums bg-muted text-foreground">
            {toBengaliDigits(bookmarkedCount)}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleOwnOnly}
          className={cn(
            "w-full px-3 py-2.5 rounded-xl border flex items-center justify-between transition-colors cursor-pointer",
            ownershipFilter === "OWN"
              ? "bg-primary/15 border-primary/35 text-primary"
              : "bg-background border-border/70 hover:bg-muted/30 text-foreground"
          )}
        >
          <span className="inline-flex items-center gap-2 font-semibold">
            <Sparkles
              className={cn(
                "size-4",
                ownershipFilter === "OWN"
                  ? "text-primary"
                  : "text-muted-foreground"
              )}
            />
            <span>প্রতিষ্ঠানের নিজস্ব প্রশ্ন</span>
          </span>
          <span className="text-xs font-semibold">
            {ownershipFilter === "OWN" ? "সক্রিয়" : "সব"}
          </span>
        </button>
      </div>

      {/* 2. Chapter, MCQ Type, Board, Source Selects */}
      <div className="p-3.5 space-y-3.5">
        {isChapterApplicable && chapters.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-foreground inline-flex items-center gap-1.5">
                <BookOpen className="size-3.5 text-primary" />
                <span>অধ্যায়</span>
              </label>
              {selectedChapterId !== "All" && (
                <button
                  type="button"
                  onClick={() => onChapterChange("All")}
                  className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-0.5 cursor-pointer"
                >
                  <span>ক্লিয়ার</span>
                  <X className="size-3" />
                </button>
              )}
            </div>
            <Select
              value={selectedChapterId}
              onValueChange={(val) => onChapterChange(val ?? "All")}
            >
              <SelectTrigger className="w-full h-9 px-3 rounded-xl bg-background border-border/70 text-xs">
                <SelectValue placeholder="সকল অধ্যায়" />
              </SelectTrigger>
              <SelectContent className="max-h-60">
                <SelectItem value="All">সকল অধ্যায়</SelectItem>
                {chapters.map((ch, idx) => (
                  <SelectItem key={ch.id} value={ch.id}>
                    {toBengaliDigits(idx + 1)}. {ch.nameBn || ch.nameEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {isMcqCategory && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-foreground inline-flex items-center gap-1.5">
                <HelpCircle className="size-3.5 text-primary" />
                <span>MCQ ধরন</span>
              </label>
              {selectedMcqType !== "All" && (
                <button
                  type="button"
                  onClick={() => onMcqTypeChange("All")}
                  className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-0.5 cursor-pointer"
                >
                  <span>ক্লিয়ার</span>
                  <X className="size-3" />
                </button>
              )}
            </div>
            <Select
              value={selectedMcqType}
              onValueChange={(val) => onMcqTypeChange(val ?? "All")}
            >
              <SelectTrigger className="w-full h-9 px-3 rounded-xl bg-background border-border/70 text-xs">
                <SelectValue placeholder="সকল প্রকার" />
              </SelectTrigger>
              <SelectContent className="max-h-60">
                <SelectItem value="All">সকল প্রকার</SelectItem>
                {MCQ_TYPE_OPTIONS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.labelBn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {boardYears.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-foreground inline-flex items-center gap-1.5">
                <Tag className="size-3.5 text-primary" />
                <span>রেফারেন্স / বোর্ড</span>
              </label>
              {selectedBoard !== "All" && (
                <button
                  type="button"
                  onClick={() => onBoardChange("All")}
                  className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-0.5 cursor-pointer"
                >
                  <span>ক্লিয়ার</span>
                  <X className="size-3" />
                </button>
              )}
            </div>
            <Select
              value={selectedBoard}
              onValueChange={(val) => onBoardChange(val ?? "All")}
            >
              <SelectTrigger className="w-full h-9 px-3 rounded-xl bg-background border-border/70 text-xs">
                <SelectValue placeholder="সকল রেফারেন্স" />
              </SelectTrigger>
              <SelectContent className="max-h-60">
                <SelectItem value="All">সকল রেফারেন্স</SelectItem>
                {boardYears.map((item) => (
                  <SelectItem key={item.rawRef} value={item.rawRef}>
                    {item.rawRef} ({toBengaliDigits(item.count)})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {sources.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-foreground inline-flex items-center gap-1.5">
                <FileText className="size-3.5 text-primary" />
                <span>উৎস</span>
              </label>
              {selectedSource !== "All" && (
                <button
                  type="button"
                  onClick={() => onSourceChange("All")}
                  className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-0.5 cursor-pointer"
                >
                  <span>ক্লিয়ার</span>
                  <X className="size-3" />
                </button>
              )}
            </div>
            <Select
              value={selectedSource}
              onValueChange={(val) => onSourceChange(val ?? "All")}
            >
              <SelectTrigger className="w-full h-9 px-3 rounded-xl bg-background border-border/70 text-xs">
                <SelectValue placeholder="সকল উৎস" />
              </SelectTrigger>
              <SelectContent className="max-h-60">
                <SelectItem value="All">সকল উৎস</SelectItem>
                {sources.map((item) => (
                  <SelectItem key={item.rawSource} value={item.rawSource}>
                    {item.rawSource} ({toBengaliDigits(item.count)})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {/* 3. Sort Order */}
      <div className="p-3.5 space-y-2">
        <label className="text-xs font-semibold text-foreground inline-flex items-center gap-1.5">
          <ArrowUpDown className="size-3.5 text-primary" />
          <span>সাজানোর ক্রম</span>
        </label>
        <div className="grid grid-cols-2 p-1 rounded-xl bg-muted/60 border border-border/70">
          <button
            type="button"
            onClick={() => onSortOrderChange("newest")}
            className={cn(
              "py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer",
              sortOrder === "newest"
                ? "bg-card text-foreground border border-border/60 shadow-2xs"
                : "text-muted-foreground hover:text-foreground border border-transparent"
            )}
          >
            সর্বশেষ আগে
          </button>
          <button
            type="button"
            onClick={() => onSortOrderChange("oldest")}
            className={cn(
              "py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer",
              sortOrder === "oldest"
                ? "bg-card text-foreground border border-border/60 shadow-2xs"
                : "text-muted-foreground hover:text-foreground border border-transparent"
            )}
          >
            পুরাতন আগে
          </button>
        </div>
      </div>
    </div>
  )
}
