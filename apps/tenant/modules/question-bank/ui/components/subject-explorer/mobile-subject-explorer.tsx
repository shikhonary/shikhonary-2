"use client"

import React, { useState } from "react"
import Link from "next/link"
import {
  ArrowLeft,
  ArrowUpDown,
  BookOpen,
  Building2,
  Check,
  Database,
  Layers,
  Search,
  X,
  SlidersHorizontal,
  Bookmark,
  Plus,
  RotateCcw,
} from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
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
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="প্রশ্ন খুঁজুন..."
            className="pl-9 pr-8 h-10 rounded-xl bg-card border-border/70 text-xs font-solaiman"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground cursor-pointer"
              aria-label="খোঁজা মুছুন"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        <Sheet open={filterOpen} onOpenChange={setFilterOpen}>
          <SheetTrigger asChild>
            <button
              type="button"
              className={`h-10 px-3 rounded-xl border inline-flex items-center gap-1.5 text-xs font-bold font-solaiman tracking-normal transition-colors shrink-0 cursor-pointer ${
                activeFiltersCount > 0
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card border-border/70 text-foreground"
              }`}
            >
              <SlidersHorizontal className="h-4 w-4 shrink-0" />
              <span>ফিল্টার</span>
              {activeFiltersCount > 0 && (
                <span className="h-4.5 min-w-[18px] px-1 rounded-full bg-primary-foreground/20 text-xs font-bold inline-flex items-center justify-center">
                  {toBengaliDigits(activeFiltersCount)}
                </span>
              )}
            </button>
          </SheetTrigger>

          <SheetContent
            side="bottom"
            className="rounded-t-2xl max-h-[80vh] flex flex-col p-0 border-t border-border bg-card text-foreground overflow-hidden"
          >
            <div className="w-9 h-1 rounded-full bg-muted-foreground/30 mx-auto mt-2 shrink-0" />

            <SheetHeader className="px-3.5 py-2.5 border-b border-border/60 text-left shrink-0">
              <SheetTitle className="text-sm font-bold font-solaiman tracking-normal flex items-center justify-between pr-6">
                <span>ফিল্টার ও ক্রমবিন্যাস</span>
                {activeFiltersCount > 0 && (
                  <button
                    type="button"
                    onClick={onResetFilters}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    রিসেট
                  </button>
                )}
              </SheetTitle>
            </SheetHeader>

            <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3.5 font-solaiman">
              {/* Chapter Selection */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-muted-foreground inline-flex items-center gap-1.5 tracking-normal">
                  <BookOpen className="h-3.5 w-3.5 text-primary" />
                  অধ্যায়
                </label>
                <Select
                  value={selectedChapterId}
                  onValueChange={onChapterChange}
                >
                  <SelectTrigger className="w-full h-9.5 rounded-xl bg-background border-border text-xs font-medium font-solaiman">
                    <SelectValue placeholder="সকল অধ্যায়" />
                  </SelectTrigger>
                  <SelectContent className="max-h-56 rounded-xl border-border bg-popover font-solaiman">
                    <SelectItem value="All">সকল অধ্যায়</SelectItem>
                    {chapters.map((ch, idx) => (
                      <SelectItem key={ch.id} value={ch.id}>
                        {toBengaliDigits(idx + 1)}. {ch.nameBn}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Board / Year Selection */}
              {boardYears.length > 0 && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-muted-foreground inline-flex items-center gap-1.5 tracking-normal">
                    <Building2 className="h-3.5 w-3.5 text-primary" />
                    বোর্ড ও সাল
                  </label>
                  <Select value={selectedBoard} onValueChange={onBoardChange}>
                    <SelectTrigger className="w-full h-9.5 rounded-xl bg-background border-border text-xs font-medium font-solaiman">
                      <SelectValue placeholder="সকল বোর্ড ও সাল" />
                    </SelectTrigger>
                    <SelectContent className="max-h-56 rounded-xl border-border bg-popover font-solaiman">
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

              {/* Source Selection */}
              {sources.length > 0 && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-muted-foreground inline-flex items-center gap-1.5 tracking-normal">
                    <Database className="h-3.5 w-3.5 text-primary" />
                    উৎস
                  </label>
                  <Select value={selectedSource} onValueChange={onSourceChange}>
                    <SelectTrigger className="w-full h-9.5 rounded-xl bg-background border-border text-xs font-medium font-solaiman">
                      <SelectValue placeholder="সকল উৎস" />
                    </SelectTrigger>
                    <SelectContent className="max-h-56 rounded-xl border-border bg-popover font-solaiman">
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

              {/* Ownership Selection (Compact Wrap Chips) */}
              {onOwnershipChange && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-muted-foreground inline-flex items-center gap-1.5 tracking-normal">
                    <Layers className="h-3.5 w-3.5 text-primary" />
                    মালিকানা
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { key: "ALL", label: "সকল প্রশ্ন" },
                        { key: "OWN", label: "নিজস্ব প্রশ্ন" },
                        { key: "GLOBAL", label: "মূল প্রশ্নভাণ্ডার" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => onOwnershipChange(opt.key)}
                        className={`h-9 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                          selectedOwnership === opt.key
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-background text-foreground border-border/70"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Sort Selection (Compact Wrap Chips) */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-muted-foreground inline-flex items-center gap-1.5 tracking-normal">
                  <ArrowUpDown className="h-3.5 w-3.5 text-primary" />
                  ক্রমবিন্যাস
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { key: "newest", label: "সর্বশেষ আগে" },
                      { key: "oldest", label: "পুরাতন আগে" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => onSortChange(opt.key)}
                      className={`h-9 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        selectedSort === opt.key
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background text-foreground border-border/70"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-3.5 py-2.5 border-t border-border/60 bg-background/95 flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                onClick={onResetFilters}
                disabled={activeFiltersCount === 0}
                className="h-9.5 px-3.5 rounded-xl text-xs font-bold font-solaiman cursor-pointer"
              >
                রিসেট
              </Button>
              <Button
                type="button"
                onClick={() => setFilterOpen(false)}
                className="flex-1 h-9.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold font-solaiman inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                ফলাফল দেখুন
              </Button>
            </div>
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
