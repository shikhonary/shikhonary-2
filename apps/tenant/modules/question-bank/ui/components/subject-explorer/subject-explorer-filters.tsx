"use client"

import React from "react"
import { Search, X, RotateCcw } from "lucide-react"
import { Input } from "@workspace/ui/components/input"
import { Button } from "@workspace/ui/components/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { toBengaliDigits } from "@/modules/subscription-plan/utils"
import type { AcademicChapterBrief } from "../../../types"

interface SubjectExplorerFiltersProps {
  search: string
  onSearchChange: (search: string) => void
  selectedChapterId: string
  onChapterChange: (chapterId: string) => void
  chapters: AcademicChapterBrief[]
  selectedBoard: string
  onBoardChange: (board: string) => void
  boardYears?: { rawRef: string; count: number }[]
  selectedSource: string
  onSourceChange: (source: string) => void
  sources?: { rawSource: string; count: number }[]
  selectedSort: "newest" | "oldest"
  onSortChange: (sort: "newest" | "oldest") => void
  selectedOwnership?: "ALL" | "OWN" | "GLOBAL"
  onOwnershipChange?: (ownership: "ALL" | "OWN" | "GLOBAL") => void
  onResetFilters: () => void
  activeFiltersCount: number
  isLoading?: boolean
}

export const SubjectExplorerFilters: React.FC<SubjectExplorerFiltersProps> = ({
  search,
  onSearchChange,
  selectedChapterId,
  onChapterChange,
  chapters,
  selectedBoard,
  onBoardChange,
  boardYears = [],
  selectedSource,
  onSourceChange,
  sources = [],
  selectedSort,
  onSortChange,
  selectedOwnership = "ALL",
  onOwnershipChange,
  onResetFilters,
  activeFiltersCount,
  isLoading,
}) => {
  if (isLoading) {
    return (
      <div className="px-4 py-3 grid grid-cols-4 gap-2.5 animate-pulse">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-9 rounded-xl bg-muted/60" />
        ))}
      </div>
    )
  }

  return (
    <div className="px-4 py-3 flex items-center gap-2.5 flex-wrap">
      {/* Search */}
      <div className="relative flex-1 min-w-[200px]">
        <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
        <Input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="প্রশ্ন বা প্রাসঙ্গিক শব্দ খুঁজুন..."
          className="pl-8.5 pr-8 h-9 rounded-xl bg-background border-border/70 text-xs"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
            aria-label="খোঁজা মুছুন"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      {/* Chapter */}
      <Select value={selectedChapterId} onValueChange={onChapterChange}>
        <SelectTrigger className="w-[175px] h-9 rounded-xl bg-background border-border/70 text-xs">
          <SelectValue placeholder="সকল অধ্যায়" />
        </SelectTrigger>
        <SelectContent className="max-h-64">
          <SelectItem value="All">সকল অধ্যায়</SelectItem>
          {chapters.map((ch, idx) => (
            <SelectItem key={ch.id} value={ch.id}>
              {toBengaliDigits(idx + 1)}. {ch.nameBn}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Board / Year */}
      {boardYears.length > 0 && (
        <Select value={selectedBoard} onValueChange={onBoardChange}>
          <SelectTrigger className="w-[155px] h-9 rounded-xl bg-background border-border/70 text-xs">
            <SelectValue placeholder="বোর্ড ও সাল" />
          </SelectTrigger>
          <SelectContent className="max-h-64">
            <SelectItem value="All">সকল বোর্ড ও সাল</SelectItem>
            {boardYears.map((by) => (
              <SelectItem key={by.rawRef} value={by.rawRef}>
                {by.rawRef} ({toBengaliDigits(by.count)})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {/* Source */}
      {sources.length > 0 && (
        <Select value={selectedSource} onValueChange={onSourceChange}>
          <SelectTrigger className="w-[145px] h-9 rounded-xl bg-background border-border/70 text-xs">
            <SelectValue placeholder="সকল উৎস" />
          </SelectTrigger>
          <SelectContent className="max-h-64">
            <SelectItem value="All">সকল উৎস</SelectItem>
            {sources.map((src) => (
              <SelectItem key={src.rawSource} value={src.rawSource}>
                {src.rawSource} ({toBengaliDigits(src.count)})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {/* Ownership */}
      {onOwnershipChange && (
        <Select
          value={selectedOwnership}
          onValueChange={(v) =>
            onOwnershipChange(v as "ALL" | "OWN" | "GLOBAL")
          }
        >
          <SelectTrigger className="w-[135px] h-9 rounded-xl bg-background border-border/70 text-xs">
            <SelectValue placeholder="সকল মালিকানা" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">সকল প্রশ্ন</SelectItem>
            <SelectItem value="OWN">নিজস্ব প্রশ্ন</SelectItem>
            <SelectItem value="GLOBAL">মূল প্রশ্নভাণ্ডার</SelectItem>
          </SelectContent>
        </Select>
      )}

      {/* Sort */}
      <Select
        value={selectedSort}
        onValueChange={(v) => onSortChange(v as "newest" | "oldest")}
      >
        <SelectTrigger className="w-[125px] h-9 rounded-xl bg-background border-border/70 text-xs">
          <SelectValue placeholder="ক্রম" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="newest">সর্বশেষ আগে</SelectItem>
          <SelectItem value="oldest">পুরাতন আগে</SelectItem>
        </SelectContent>
      </Select>

      {/* Reset */}
      {activeFiltersCount > 0 && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onResetFilters}
          className="h-9 px-2.5 rounded-xl text-xs font-semibold text-destructive hover:bg-destructive/10 cursor-pointer shrink-0"
        >
          <RotateCcw className="size-3.5 mr-1" />
          <span>রিসেট</span>
        </Button>
      )}
    </div>
  )
}
