"use client"

import React, { useState } from "react"
import Link from "next/link"
import {
  ArrowLeft,
  Search,
  X,
  SlidersHorizontal,
  Bookmark,
  Plus,
  RotateCcw,
} from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui/components/sheet"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { toBengaliDigits } from "@/modules/subscription-plan/utils"
import { SubjectExplorerGrid } from "./subject-explorer-grid"
import type { SubjectDetailsData } from "../../../types"
import type { QuestionTypeCode } from "@workspace/utils"

interface MobileSubjectExplorerProps {
  classId: string
  subjectId: string
  data?: SubjectDetailsData | null
  isLoading?: boolean
  activeCategory: string
  onSelectCategory: (category: string) => void
  search: string
  onSearchChange: (search: string) => void
  selectedChapterId: string
  onChapterChange: (chapterId: string) => void
  selectedBoard: string
  onBoardChange: (board: string) => void
  boardYears?: { rawRef: string; count: number }[]
  selectedSource: string
  onSourceChange: (source: string) => void
  sources?: { rawSource: string; count: number }[]
  selectedSort: "newest" | "oldest"
  onSortChange: (sort: "newest" | "oldest") => void
  onResetFilters: () => void
  activeFiltersCount: number
  bookmarkedCount: number
  isBookmarkedOnly: boolean
  onToggleBookmarkedOnly: () => void
  page: number
  onPageChange: (page: number) => void
  selectedOwnership?: "ALL" | "OWN" | "GLOBAL"
  onOwnershipChange?: (val: "ALL" | "OWN" | "GLOBAL") => void
  onCreateCustomQuestion?: () => void
}

export const MobileSubjectExplorer: React.FC<MobileSubjectExplorerProps> = ({
  classId,
  subjectId,
  data,
  isLoading,
  activeCategory,
  onSelectCategory,
  search,
  onSearchChange,
  selectedChapterId,
  onChapterChange,
  selectedBoard,
  onBoardChange,
  boardYears = [],
  selectedSource,
  onSourceChange,
  sources = [],
  selectedSort,
  onSortChange,
  onResetFilters,
  activeFiltersCount,
  bookmarkedCount,
  isBookmarkedOnly,
  onToggleBookmarkedOnly,
  page,
  onPageChange,
  selectedOwnership = "ALL",
  onOwnershipChange,
  onCreateCustomQuestion,
}) => {
  const [filterOpen, setFilterOpen] = useState(false)

  const subjectName = data?.subject?.nameBn || "বিষয়"
  const className = data?.class?.nameBn || ""
  const questionTypes = data?.questionTypes || []
  const chapters = data?.chapters || []
  const totalQuestions = data?.totalQuestions || 0

  return (
    <div className="space-y-4 pb-6 w-full min-w-0">
      {/* 1. Compact Back Header */}
      <header className="flex items-center justify-between gap-2.5 min-w-0">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <Link
            href={`/question-bank/${classId}`}
            className="size-9 rounded-xl bg-card border border-border/70 flex items-center justify-center text-muted-foreground hover:text-foreground shrink-0"
            aria-label="শ্রেণিতে ফিরে যান"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-base font-bold text-foreground truncate tracking-normal">
              {isLoading ? "লোড হচ্ছে..." : subjectName}
            </h1>
            <p className="text-xs text-muted-foreground truncate tabular-nums">
              {className ? `${className} • ` : ""}
              {toBengaliDigits(totalQuestions)}টি প্রশ্ন
            </p>
          </div>
        </div>

        {onCreateCustomQuestion && (
          <Button
            type="button"
            size="sm"
            onClick={onCreateCustomQuestion}
            className="h-9 px-3 rounded-xl font-semibold text-xs shrink-0 cursor-pointer"
          >
            <Plus className="size-3.5 mr-1" />
            <span>প্রশ্ন যোগ</span>
          </Button>
        )}
      </header>

      {/* 2. Search + Compact Filter Drawer Trigger */}
      <div className="flex items-center gap-2 min-w-0">
        <div className="relative flex-1 min-w-0">
          <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="প্রশ্ন খুঁজুন..."
            className="pl-8.5 pr-8 h-9 rounded-xl bg-card border-border/70 text-xs"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground cursor-pointer"
              aria-label="খোঁজা মুছুন"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <Sheet open={filterOpen} onOpenChange={setFilterOpen}>
          <SheetTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 px-3 rounded-xl text-xs font-semibold shrink-0 cursor-pointer relative"
            >
              <SlidersHorizontal className="size-3.5 mr-1.5" />
              <span>ফিল্টার</span>
              {activeFiltersCount > 0 && (
                <span className="ml-1.5 px-1.5 py-0.2 rounded-full bg-primary text-primary-foreground text-xs font-bold tabular-nums">
                  {toBengaliDigits(activeFiltersCount)}
                </span>
              )}
            </Button>
          </SheetTrigger>

          <SheetContent
            side="bottom"
            className="rounded-t-2xl p-4 pb-6 max-h-[82vh] overflow-y-auto space-y-4"
          >
            <SheetHeader className="text-left pb-2 border-b border-border/60">
              <div className="flex items-center justify-between">
                <SheetTitle className="text-base font-bold">
                  প্রশ্ন ফিল্টার
                </SheetTitle>
                {activeFiltersCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onResetFilters()
                      setFilterOpen(false)
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-destructive cursor-pointer"
                  >
                    <RotateCcw className="size-3" />
                    <span>রিসেট</span>
                  </button>
                )}
              </div>
            </SheetHeader>

            <div className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">অধ্যায়</Label>
                <Select
                  value={selectedChapterId}
                  onValueChange={onChapterChange}
                >
                  <SelectTrigger className="h-9 rounded-xl text-xs">
                    <SelectValue placeholder="সকল অধ্যায়" />
                  </SelectTrigger>
                  <SelectContent className="max-h-56">
                    <SelectItem value="All">সকল অধ্যায়</SelectItem>
                    {chapters.map((ch, idx) => (
                      <SelectItem key={ch.id} value={ch.id}>
                        {toBengaliDigits(idx + 1)}. {ch.nameBn}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {boardYears.length > 0 && (
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">বোর্ড ও সাল</Label>
                  <Select value={selectedBoard} onValueChange={onBoardChange}>
                    <SelectTrigger className="h-9 rounded-xl text-xs">
                      <SelectValue placeholder="সকল বোর্ড ও সাল" />
                    </SelectTrigger>
                    <SelectContent className="max-h-56">
                      <SelectItem value="All">সকল বোর্ড ও সাল</SelectItem>
                      {boardYears.map((by) => (
                        <SelectItem key={by.rawRef} value={by.rawRef}>
                          {by.rawRef} ({toBengaliDigits(by.count)})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {sources.length > 0 && (
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">উৎস</Label>
                  <Select value={selectedSource} onValueChange={onSourceChange}>
                    <SelectTrigger className="h-9 rounded-xl text-xs">
                      <SelectValue placeholder="সকল উৎস" />
                    </SelectTrigger>
                    <SelectContent className="max-h-56">
                      <SelectItem value="All">সকল উৎস</SelectItem>
                      {sources.map((src) => (
                        <SelectItem key={src.rawSource} value={src.rawSource}>
                          {src.rawSource} ({toBengaliDigits(src.count)})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                {onOwnershipChange && (
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">মালিকানা</Label>
                    <Select
                      value={selectedOwnership}
                      onValueChange={(v) =>
                        onOwnershipChange(v as "ALL" | "OWN" | "GLOBAL")
                      }
                    >
                      <SelectTrigger className="h-9 rounded-xl text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">সকল প্রশ্ন</SelectItem>
                        <SelectItem value="OWN">নিজস্ব</SelectItem>
                        <SelectItem value="GLOBAL">মূল ভাণ্ডার</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">ক্রম</Label>
                  <Select
                    value={selectedSort}
                    onValueChange={(v) =>
                      onSortChange(v as "newest" | "oldest")
                    }
                  >
                    <SelectTrigger className="h-9 rounded-xl text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="newest">সর্বশেষ আগে</SelectItem>
                      <SelectItem value="oldest">পুরাতন আগে</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <Button
              type="button"
              onClick={() => setFilterOpen(false)}
              className="w-full h-10 rounded-xl text-xs font-semibold cursor-pointer"
            >
              ফিল্টার প্রয়োগ করুন
            </Button>
          </SheetContent>
        </Sheet>
      </div>

      {/* 3. Horizontally Scrollable Question Type Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 touch-pan-x">
        <button
          type="button"
          onClick={() => {
            if (isBookmarkedOnly) onToggleBookmarkedOnly()
            onSelectCategory("ALL")
          }}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 border cursor-pointer ${
            activeCategory === "ALL" && !isBookmarkedOnly
              ? "bg-primary/15 text-primary border-primary/30"
              : "bg-card text-muted-foreground border-border/70"
          }`}
        >
          সব ({toBengaliDigits(totalQuestions)})
        </button>

        {questionTypes.map((qt) => {
          const isActive = activeCategory === qt.code && !isBookmarkedOnly
          return (
            <button
              key={qt.code}
              type="button"
              onClick={() => {
                if (isBookmarkedOnly) onToggleBookmarkedOnly()
                onSelectCategory(qt.code)
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 border cursor-pointer ${
                isActive
                  ? "bg-primary/15 text-primary border-primary/30"
                  : "bg-card text-muted-foreground border-border/70"
              }`}
            >
              {qt.nameBn} ({toBengaliDigits(qt.count)})
            </button>
          )
        })}

        <button
          type="button"
          onClick={onToggleBookmarkedOnly}
          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 border cursor-pointer ${
            isBookmarkedOnly
              ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30"
              : "bg-card text-muted-foreground border-border/70"
          }`}
        >
          <Bookmark
            className={`size-3 ${isBookmarkedOnly ? "fill-current" : ""}`}
          />
          <span>বুকমার্ক ({toBengaliDigits(bookmarkedCount)})</span>
        </button>
      </div>

      {/* 4. Question Feed */}
      <SubjectExplorerGrid
        subjectId={subjectId}
        category={activeCategory as QuestionTypeCode}
        search={search}
        chapterId={selectedChapterId}
        board={selectedBoard}
        source={selectedSource}
        sort={selectedSort}
        ownership={selectedOwnership}
        onResetOwnership={() => onOwnershipChange?.("ALL")}
        onResetFilters={onResetFilters}
        onClearSearch={() => onSearchChange("")}
        onCreateCustomQuestion={onCreateCustomQuestion}
        page={page}
        limit={20}
        onPageChange={onPageChange}
        isBookmarkedOnly={isBookmarkedOnly}
      />
    </div>
  )
}
