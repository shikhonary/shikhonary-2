"use client"

import { useEffect, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import { Input } from "@workspace/ui/components/input"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui/components/sheet"
import { cn } from "@workspace/ui/lib/utils"
import { toast } from "@workspace/ui/components/sonner"
import { MCQ_TYPE_OPTIONS } from "@workspace/utils"
import { McqPickerCard } from "@/modules/question-paper-builder/ui/components/distribution-picker/mcq-picker-card"
import { PickerContext } from "@/modules/question-paper-builder/ui/components/distribution-picker/picker-card-wrapper"
import { useBookmarkedQuestionsStore } from "@/modules/question-bank/store/use-bookmarked-questions-store"
import {
  ArrowUpDown,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  FileText,
  Filter,
  HelpCircle,
  Loader2,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Tag,
  X,
} from "lucide-react"

function getPaginationPages(currentPage: number, totalPages: number): (number | "...")[] {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }
  if (currentPage <= 3) {
    return [1, 2, 3, 4, "...", totalPages]
  }
  if (currentPage >= totalPages - 2) {
    return [1, "...", totalPages - 3, totalPages - 2, totalPages - 1, totalPages]
  }
  return [1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages]
}

const fromBengaliDigits = (str: string): string => {
  const bengaliToEnglish: Record<string, string> = {
    "০": "0", "১": "1", "২": "2", "৩": "3", "৪": "4",
    "৫": "5", "৬": "6", "৭": "7", "৮": "8", "৯": "9",
  }
  return str.replace(/[০-৯]/g, (match) => bengaliToEnglish[match] || match)
}

const toBengaliDigits = (num?: number | string | null): string => {
  if (num === null || num === undefined || num === "") return "০"
  const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"]
  return num
    .toString()
    .split("")
    .map((char) => (/\d/.test(char) ? bengaliDigits[parseInt(char)] : char))
    .join("")
}

interface McqPickerPanelProps {
  subjectId?: string
  selectedIds: string[]
  onChangeSelectedIds: (ids: string[]) => void
  marksPerQuestion?: number
  targetCount?: number
  onlySelected?: boolean
  onToggleOnlySelected?: () => void
}

export function McqPickerPanel({
  subjectId,
  selectedIds,
  onChangeSelectedIds,
  marksPerQuestion = 1,
  targetCount = 0,
  onlySelected,
  onToggleOnlySelected,
}: McqPickerPanelProps) {
  const [localOnlySelected, setLocalOnlySelected] = useState(false)
  const isOnlySelectedActive =
    onlySelected !== undefined ? onlySelected : localOnlySelected
  const toggleOnlySelected =
    onToggleOnlySelected || (() => setLocalOnlySelected((v) => !v))

  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [chapterId, setChapterId] = useState("All")
  const [mcqType, setMcqType] = useState("All")
  const [board, setBoard] = useState("All")
  const [source, setSource] = useState("All")
  const [ownership, setOwnership] = useState<"ALL" | "OWN" | "GLOBAL">("ALL")
  const [sort, setSort] = useState<"newest" | "oldest">("newest")
  const [onlyBookmarked, setOnlyBookmarked] = useState(false)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [jumpPage, setJumpPage] = useState("")
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false)

  const bookmarks = useBookmarkedQuestionsStore((s) => s.bookmarks)
  const toggleBookmark = useBookmarkedQuestionsStore((s) => s.toggleBookmark)
  const bookmarkedIds = Object.keys(bookmarks)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 400)
    return () => clearTimeout(timer)
  }, [search])

  // Always load chapters (scoped to subjectId if provided, otherwise all available)
  const { data: chaptersData } = useQuery(
    trpc.academicChapter.list.queryOptions({
      limit: 100,
      subjectId: subjectId || undefined,
    }),
  )
  const chapters = (chaptersData?.academicChapters ?? []) as Array<{
    id: string
    nameBn: string
    nameEn: string
  }>

  const { data: filterOptions } = useQuery(
    trpc.onlineExam.mcqFilterOptions.queryOptions({
      subjectId: subjectId || undefined,
    }),
  )
  const boardYears = filterOptions?.boardYears ?? []
  const sources = filterOptions?.sources ?? []

  const { data, isLoading } = useQuery(
    trpc.onlineExam.browseMcqs.queryOptions({
      subjectId: subjectId || undefined,
      chapterId: chapterId === "All" ? undefined : chapterId,
      mcqType: mcqType === "All" ? undefined : mcqType,
      board: board === "All" ? undefined : board,
      source: source === "All" ? undefined : source,
      ownership,
      sort,
      search: debouncedSearch.trim() || undefined,
      page,
      limit,
      selectedOnlyIds: isOnlySelectedActive ? selectedIds : undefined,
    }),
  )

  const selectedSet = new Set(selectedIds)
  const rawItems = data?.items ?? []
  const items = onlyBookmarked
    ? rawItems.filter((item) => Boolean(bookmarks[item.id]))
    : rawItems

  const toggleItem = (id: string) => {
    if (selectedSet.has(id)) {
      onChangeSelectedIds(selectedIds.filter((x) => x !== id))
    } else {
      if (targetCount > 0 && selectedIds.length >= targetCount) {
        toast.error(
          `আপনি সর্বোচ্চ ${toBengaliDigits(targetCount)}টি প্রশ্ন সিলেক্ট করতে পারবেন (নির্ধারিত টার্গেট পূর্ণ হয়েছে)।`
        )
        return
      }
      onChangeSelectedIds([...selectedIds, id])
    }
  }

  const hasActiveChapter = Boolean(chapterId && chapterId !== "All")
  const hasActiveMcqType = Boolean(mcqType && mcqType !== "All")
  const hasActiveBoard = Boolean(board && board !== "All")
  const hasActiveSource = Boolean(source && source !== "All")
  const hasActiveOwnership = ownership !== "ALL"
  const hasActiveSort = Boolean(sort && sort !== "newest")
  const hasActiveBookmarked = Boolean(onlyBookmarked)
  const hasActiveQuery = Boolean(search && search.trim() !== "")

  const hasAnyFilter =
    hasActiveOwnership ||
    hasActiveBookmarked ||
    isOnlySelectedActive ||
    hasActiveChapter ||
    hasActiveMcqType ||
    hasActiveBoard ||
    hasActiveSource ||
    hasActiveSort ||
    hasActiveQuery

  const activeFilterCount =
    (hasActiveOwnership ? 1 : 0) +
    (hasActiveBookmarked ? 1 : 0) +
    (isOnlySelectedActive ? 1 : 0) +
    (hasActiveChapter ? 1 : 0) +
    (hasActiveMcqType ? 1 : 0) +
    (hasActiveBoard ? 1 : 0) +
    (hasActiveSource ? 1 : 0) +
    (hasActiveSort ? 1 : 0) +
    (hasActiveQuery ? 1 : 0)

  const handleResetFilters = () => {
    setSearch("")
    setDebouncedSearch("")
    setChapterId("All")
    setMcqType("All")
    setBoard("All")
    setSource("All")
    setOwnership("ALL")
    setSort("newest")
    setOnlyBookmarked(false)
    if (isOnlySelectedActive) toggleOnlySelected()
    setPage(1)
  }

  const totalMarks =
    Math.round(selectedIds.length * marksPerQuestion * 100) / 100

  // Exact filter sequence & UI from DistributionPickerView
  const renderSidebarFilters = (options?: { includeChapter?: boolean; includeSearch?: boolean }) => {
    const includeChapter = options?.includeChapter ?? true
    const includeSearch = options?.includeSearch ?? false

    return (
    <div className="space-y-4">
      {/* Mobile Drawer Search Input */}
      {includeSearch && (
        <div className="space-y-1.5">
          <label className="text-[11px] font-bold text-foreground flex items-center gap-1.5 font-headline">
            <Search className="w-3.5 h-3.5 text-primary" />
            <span>প্রশ্ন খুঁজুন</span>
          </label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="প্রশ্নের মূল অংশ বা কিওয়ার্ড লিখুন..."
              className="pl-8 pr-8 h-9.5 rounded-xl bg-background border-border/70 text-xs"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("")
                  setDebouncedSearch("")
                  setPage(1)
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* 1. Bookmarked Questions Toggle */}
      <div
        onClick={() => {
          setOnlyBookmarked((v) => !v)
          setPage(1)
        }}
        className={cn(
          "p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all active:scale-[0.98]",
          onlyBookmarked
            ? "bg-rose-500/10 border-rose-500/40 text-rose-700 dark:text-rose-400 shadow-2xs"
            : "bg-muted/30 border-border/60 hover:bg-muted/60 text-foreground",
        )}
      >
        <div className="flex items-center gap-2">
          <Bookmark
            className={cn(
              "w-4 h-4",
              onlyBookmarked
                ? "fill-rose-500 text-rose-500"
                : "text-muted-foreground",
            )}
          />
          <span className="font-headline font-semibold text-xs">
            বুকমার্ককৃত প্রশ্ন
          </span>
        </div>
        <span
          className={cn(
            "px-2 py-0.5 rounded-full text-[10px] font-bold font-headline",
            onlyBookmarked
              ? "bg-rose-500 text-white"
              : "bg-muted text-muted-foreground",
          )}
        >
          {toBengaliDigits(bookmarkedIds.length)}
        </span>
      </div>

      {/* 2. Selected Questions Toggle Tile */}
      <div
        onClick={() => {
          toggleOnlySelected()
          setPage(1)
        }}
        className={cn(
          "p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all active:scale-[0.98]",
          isOnlySelectedActive
            ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-400 shadow-2xs"
            : "bg-muted/30 border-border/60 hover:bg-muted/60 text-foreground",
        )}
      >
        <div className="flex items-center gap-2">
          <CheckCircle2
            className={cn(
              "w-4 h-4",
              isOnlySelectedActive
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-muted-foreground",
            )}
          />
          <span className="font-headline font-semibold text-xs">
            নির্বাচিত প্রশ্নসমূহ
          </span>
        </div>
        <span
          className={cn(
            "px-2 py-0.5 rounded-full text-[10px] font-bold font-headline transition-colors",
            isOnlySelectedActive
              ? "bg-emerald-600 text-white"
              : "bg-muted text-muted-foreground",
          )}
        >
          {toBengaliDigits(selectedIds.length)}
        </span>
      </div>

      {/* 2. Chapter Filter Group */}
      {includeChapter && (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-[11px] font-bold text-foreground flex items-center gap-1.5 font-headline">
            <BookOpen className="w-3.5 h-3.5 text-primary" />
            <span>অধ্যায়</span>
          </label>
          {hasActiveChapter && (
            <button
              type="button"
              onClick={() => {
                setChapterId("All")
                setPage(1)
              }}
              className="text-[10px] text-muted-foreground hover:text-foreground cursor-pointer flex items-center gap-0.5"
            >
              <span>ক্লিয়ার</span>
              <X className="w-2.5 h-2.5" />
            </button>
          )}
        </div>
        <Select
          value={chapterId}
          onValueChange={(val) => {
            setChapterId(val ?? "All")
            setPage(1)
          }}
        >
          <SelectTrigger className="w-full h-9 px-3 rounded-xl bg-background border border-border/70 text-xs shadow-2xs hover:bg-muted/40 transition-colors">
            <div className="flex items-center gap-2 truncate">
              <SelectValue placeholder="সকল অধ্যায়" />
            </div>
          </SelectTrigger>
          <SelectContent className="max-h-60 font-body">
            <SelectItem value="All">সকল অধ্যায়</SelectItem>
            {chapters.map((ch, idx) => (
              <SelectItem key={ch.id} value={ch.id}>
                <span className="font-solaiman font-semibold text-primary">
                  {toBengaliDigits(idx + 1)}.
                </span>{" "}
                {ch.nameBn || ch.nameEn}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      )}

      {/* 3. MCQ Type Filter Group */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-[11px] font-bold text-foreground flex items-center gap-1.5 font-headline">
            <HelpCircle className="w-3.5 h-3.5 text-primary" />
            <span>MCQ ধরন</span>
          </label>
          {hasActiveMcqType && (
            <button
              type="button"
              onClick={() => {
                setMcqType("All")
                setPage(1)
              }}
              className="text-[10px] text-muted-foreground hover:text-foreground cursor-pointer flex items-center gap-0.5"
            >
              <span>ক্লিয়ার</span>
              <X className="w-2.5 h-2.5" />
            </button>
          )}
        </div>
        <Select
          value={mcqType}
          onValueChange={(val) => {
            setMcqType(val ?? "All")
            setPage(1)
          }}
        >
          <SelectTrigger className="w-full h-9 px-3 rounded-xl bg-background border border-border/70 text-xs shadow-2xs hover:bg-muted/40 transition-colors">
            <div className="flex items-center gap-2 truncate">
              <SelectValue placeholder="সকল প্রকার" />
            </div>
          </SelectTrigger>
          <SelectContent className="max-h-60 font-body">
            <SelectItem value="All">সকল প্রকার</SelectItem>
            {MCQ_TYPE_OPTIONS.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.labelBn}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* 4. Reference / Board Group */}
      {boardYears.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-bold text-foreground flex items-center gap-1.5 font-headline">
              <Tag className="w-3.5 h-3.5 text-primary" />
              <span>রেফারেন্স / বোর্ড</span>
            </label>
            {hasActiveBoard && (
              <button
                type="button"
                onClick={() => {
                  setBoard("All")
                  setPage(1)
                }}
                className="text-[10px] text-muted-foreground hover:text-foreground cursor-pointer flex items-center gap-0.5"
              >
                <span>ক্লিয়ার</span>
                <X className="w-2.5 h-2.5" />
              </button>
            )}
          </div>
          <Select
            value={board}
            onValueChange={(val) => {
              setBoard(val ?? "All")
              setPage(1)
            }}
          >
            <SelectTrigger className="w-full h-9 px-3 rounded-xl bg-background border border-border/70 text-xs shadow-2xs hover:bg-muted/40 transition-colors">
              <div className="flex items-center gap-2 truncate">
                <SelectValue placeholder="সকল রেফারেন্স" />
              </div>
            </SelectTrigger>
            <SelectContent className="max-h-60 font-body">
              <SelectItem value="All">সকল রেফারেন্স</SelectItem>
              {boardYears.map((item) => (
                <SelectItem key={item.rawRef} value={item.rawRef}>
                  🏷️ {item.rawRef} ({toBengaliDigits(item.count)})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* 5. Source Group */}
      {sources.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-bold text-foreground flex items-center gap-1.5 font-headline">
              <FileText className="w-3.5 h-3.5 text-primary" />
              <span>উৎস</span>
            </label>
            {hasActiveSource && (
              <button
                type="button"
                onClick={() => {
                  setSource("All")
                  setPage(1)
                }}
                className="text-[10px] text-muted-foreground hover:text-foreground cursor-pointer flex items-center gap-0.5"
              >
                <span>ক্লিয়ার</span>
                <X className="w-2.5 h-2.5" />
              </button>
            )}
          </div>
          <Select
            value={source}
            onValueChange={(val) => {
              setSource(val ?? "All")
              setPage(1)
            }}
          >
            <SelectTrigger className="w-full h-9 px-3 rounded-xl bg-background border border-border/70 text-xs shadow-2xs hover:bg-muted/40 transition-colors">
              <div className="flex items-center gap-2 truncate">
                <SelectValue placeholder="সকল উৎস" />
              </div>
            </SelectTrigger>
            <SelectContent className="max-h-60 font-body">
              <SelectItem value="All">সকল উৎস</SelectItem>
              {sources.map((item) => (
                <SelectItem key={item.rawSource} value={item.rawSource}>
                  📚 {item.rawSource} ({toBengaliDigits(item.count)})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* 6. Ownership Filter Group */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-[11px] font-bold text-foreground flex items-center gap-1.5 font-headline">
            <Sparkles className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
            <span>প্রশ্নের উৎস</span>
          </label>
          {hasActiveOwnership && (
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-purple-100 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300 font-semibold font-headline">
              সক্রিয়
            </span>
          )}
        </div>
        <div
          onClick={() => {
            setOwnership(ownership === "OWN" ? "ALL" : "OWN")
            setPage(1)
          }}
          className={cn(
            "p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all active:scale-[0.98]",
            ownership === "OWN"
              ? "bg-purple-500/10 border-purple-500/40 text-purple-700 dark:text-purple-300 shadow-2xs"
              : "bg-background border-border/70 hover:bg-muted/50 text-foreground",
          )}
        >
          <div className="flex items-center gap-2">
            <Sparkles
              className={cn(
                "w-4 h-4",
                ownership === "OWN"
                  ? "text-purple-600 dark:text-purple-400"
                  : "text-muted-foreground",
              )}
            />
            <span className="font-headline font-semibold text-xs">
              প্রতিষ্ঠানের নিজস্ব প্রশ্ন
            </span>
          </div>
          <span
            className={cn(
              "px-2 py-0.5 rounded-full text-[10px] font-bold font-headline transition-colors",
              ownership === "OWN"
                ? "bg-purple-600 text-white"
                : "bg-muted text-muted-foreground",
            )}
          >
            {ownership === "OWN" ? "সক্রিয়" : "সব"}
          </span>
        </div>
      </div>

      {/* 7. Sort Order Group */}
      <div className="space-y-1.5">
        <label className="text-[11px] font-bold text-foreground flex items-center gap-1.5 font-headline">
          <ArrowUpDown className="w-3.5 h-3.5 text-primary" />
          <span>সাজান</span>
        </label>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => {
              setSort("newest")
              setPage(1)
            }}
            className={cn(
              "py-2 px-2.5 rounded-xl text-xs font-bold text-center transition-all cursor-pointer active:scale-95 font-headline",
              sort === "newest"
                ? "bg-primary text-primary-foreground shadow-2xs"
                : "bg-background text-muted-foreground border border-border/70 hover:bg-muted/50",
            )}
          >
            নতুনগুলো আগে
          </button>
          <button
            type="button"
            onClick={() => {
              setSort("oldest")
              setPage(1)
            }}
            className={cn(
              "py-2 px-2.5 rounded-xl text-xs font-bold text-center transition-all cursor-pointer active:scale-95 font-headline",
              sort === "oldest"
                ? "bg-primary text-primary-foreground shadow-2xs"
                : "bg-background text-muted-foreground border border-border/70 hover:bg-muted/50",
            )}
          >
            পুরাতনগুলো আগে
          </button>
        </div>
      </div>
    </div>
    )
  }

  return (
    <div className="flex-1 flex min-h-0 w-full max-w-7xl 2xl:max-w-[1440px] mx-auto overflow-hidden border-x border-border/40 font-solaiman">
      {/* Desktop Sticky Filter Sidebar (matching DistributionPickerView) */}
      <aside className="w-64 lg:w-72 border-r border-border/80 bg-card/60 backdrop-blur-xs hidden md:flex flex-col shrink-0 select-none overflow-hidden z-20">
        {/* Sidebar Header */}
        <div className="h-[58px] px-3.5 sm:px-4 border-b border-border/80 flex items-center justify-between shrink-0 bg-card/95 backdrop-blur-xs shadow-2xs">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-3.5 h-3.5 text-primary" />
            <span className="font-headline font-bold text-xs sm:text-sm text-foreground">
              ফিল্টারসমূহ
            </span>
            {activeFilterCount > 0 && (
              <Badge className="px-1.5 py-0.2 rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                {toBengaliDigits(activeFilterCount)}
              </Badge>
            )}
          </div>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 flex items-center gap-1 font-body cursor-pointer transition-colors"
              title="সব ফিল্টার রিসেট করুন"
            >
              <RotateCcw className="w-3 h-3" />
              <span>রিসেট</span>
            </button>
          )}
        </div>

        {/* Scrollable Filter List */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-4 font-body text-xs">
          {renderSidebarFilters({ includeChapter: true, includeSearch: false })}
        </div>
      </aside>

      {/* Right Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden bg-background">
        {/* Sticky Sub-Header: Search Bar, Mobile Filters Trigger, Active Filter Chips */}
        <div
          className={cn(
            "bg-card/95 backdrop-blur-xs border-b border-border/80 shrink-0 z-30 shadow-2xs px-3 sm:px-6 flex flex-col justify-center transition-all",
            hasAnyFilter ? "py-2 sm:py-2.5 min-h-[58px]" : "h-[58px]",
          )}
        >
          <div className="w-full flex flex-col gap-2">
            {/* Primary Search & Quick Actions Row */}
            <div className="flex items-center gap-2 sm:gap-2.5">
              {/* Mobile Main Screen Chapter Filter */}
              <div className="flex-1 min-w-0 md:hidden">
                <Select
                  value={chapterId}
                  onValueChange={(val) => {
                    setChapterId(val ?? "All")
                    setPage(1)
                  }}
                >
                  <SelectTrigger
                    className={cn(
                      "w-full h-9.5 px-2.5 sm:px-3 rounded-xl border text-xs shadow-2xs transition-colors truncate font-headline flex items-center justify-between",
                      hasActiveChapter
                        ? "bg-primary/10 border-primary/40 text-primary font-bold"
                        : "bg-card border-border/70 text-foreground hover:bg-muted/40",
                    )}
                  >
                    <div className="flex items-center gap-1.5 truncate">
                      <BookOpen className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span className="truncate">
                        {hasActiveChapter
                          ? chapters.find((ch) => ch.id === chapterId)?.nameBn ||
                            chapters.find((ch) => ch.id === chapterId)?.nameEn ||
                            "অধ্যায়"
                          : "সকল অধ্যায়"}
                      </span>
                    </div>
                  </SelectTrigger>
                  <SelectContent className="max-h-60 font-body">
                    <SelectItem value="All">সকল অধ্যায়</SelectItem>
                    {chapters.map((ch, idx) => (
                      <SelectItem key={ch.id} value={ch.id}>
                        <span className="font-solaiman font-semibold text-primary">
                          {toBengaliDigits(idx + 1)}.
                        </span>{" "}
                        {ch.nameBn || ch.nameEn}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Desktop Search Bar */}
              <div className="relative flex-1 hidden md:block">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="প্রশ্ন, উদ্দীপক বা কী-ওয়ার্ড লিখে সার্চ করুন..."
                  className="w-full pl-8.5 pr-8 h-9.5 rounded-xl border border-border/70 bg-muted/30 focus-visible:bg-background text-xs sm:text-sm text-foreground focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary/50 transition-all font-body shadow-2xs"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("")
                      setDebouncedSearch("")
                      setPage(1)
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted transition-colors cursor-pointer"
                    title="সার্চ ক্লিয়ার করুন"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Available Questions Count Badge (Desktop) */}
              {data?.total !== undefined && (
                <div className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-muted/30 border border-border/60 text-xs text-muted-foreground font-body shrink-0 shadow-2xs">
                  <span>{hasActiveQuery ? "ফলাফল:" : "মোট প্রশ্ন:"}</span>
                  <strong className="text-foreground font-headline font-bold">
                    {toBengaliDigits(data.total)}টি
                  </strong>
                </div>
              )}

              {/* Mobile Bookmarked Filter Pill */}
              <button
                type="button"
                onClick={() => {
                  setOnlyBookmarked((v) => !v)
                  setPage(1)
                }}
                className={cn(
                  "md:hidden h-9 px-2.5 rounded-lg border inline-flex items-center gap-1 text-xs font-bold font-headline transition-all cursor-pointer shrink-0 active:scale-95 shadow-2xs",
                  onlyBookmarked
                    ? "bg-rose-600 text-white border-rose-600 shadow-xs"
                    : "bg-card border-border/70 text-foreground hover:bg-muted/50",
                )}
                title="বুকমার্ককৃত প্রশ্ন ফিল্টার"
              >
                <Bookmark
                  className={cn(
                    "w-3.5 h-3.5",
                    onlyBookmarked
                      ? "fill-white text-white"
                      : "fill-rose-500 text-rose-500",
                  )}
                />
                <span className="text-[11px] font-semibold">
                  ({toBengaliDigits(bookmarkedIds.length)})
                </span>
              </button>

              {/* Mobile Selected Filter Pill */}
              <button
                type="button"
                onClick={() => {
                  toggleOnlySelected()
                  setPage(1)
                }}
                className={cn(
                  "md:hidden h-9 px-2.5 rounded-lg border inline-flex items-center gap-1 text-xs font-bold font-headline transition-all cursor-pointer shrink-0 active:scale-95 shadow-2xs",
                  isOnlySelectedActive
                    ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                    : "bg-card border-border/70 text-foreground hover:bg-muted/50",
                )}
                title="নির্বাচিত প্রশ্ন ফিল্টার"
              >
                <CheckCircle2
                  className={cn(
                    "w-3.5 h-3.5",
                    isOnlySelectedActive
                      ? "text-white"
                      : "text-emerald-600 dark:text-emerald-400",
                  )}
                />
                <span className="text-[11px] font-semibold">
                  ({toBengaliDigits(selectedIds.length)})
                </span>
              </button>

              {/* Mobile Filter Sheet Trigger Button & Content */}
              <Sheet open={mobileFilterOpen} onOpenChange={setMobileFilterOpen}>
                <SheetTrigger asChild>
                  <button
                    type="button"
                    className={cn(
                      "md:hidden h-9 px-2.5 rounded-lg border inline-flex items-center gap-1.5 text-xs font-bold font-headline transition-all shrink-0 cursor-pointer active:scale-95 shadow-2xs",
                      activeFilterCount > 0
                        ? "bg-primary text-primary-foreground border-primary shadow-xs"
                        : "bg-card border-border/70 text-foreground hover:bg-muted/50",
                    )}
                    title="ফিল্টারসমূহ খুলুন"
                  >
                    <Filter className="w-3.5 h-3.5 shrink-0" />
                    <span>ফিল্টার</span>
                    {activeFilterCount > 0 && (
                      <span className="min-w-4 h-4 px-1 rounded-full bg-white text-primary text-[10px] font-bold flex items-center justify-center font-headline ml-0.5">
                        {toBengaliDigits(activeFilterCount)}
                      </span>
                    )}
                  </button>
                </SheetTrigger>
                <SheetContent
                  side="bottom"
                  className="rounded-t-3xl max-h-[88vh] flex flex-col p-0 border-t border-border/60 bg-card text-foreground shadow-2xl focus:outline-hidden overflow-hidden font-solaiman"
                >
                  {/* Grab Handle */}
                  <div className="w-10 h-1 rounded-full bg-muted-foreground/25 mx-auto mt-2 mb-0.5 shrink-0" />

                  {/* Sheet Header */}
                  <SheetHeader className="px-3.5 py-2 border-b border-border/40 text-left shrink-0">
                    <SheetTitle className="text-sm font-bold font-headline flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span>সার্চ ও ফিল্টার</span>
                            {activeFilterCount > 0 && (
                              <span className="px-1.5 py-0.2 rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                                {toBengaliDigits(activeFilterCount)}
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] font-normal text-muted-foreground font-body leading-none mt-0.5">
                            {activeFilterCount > 0
                              ? `${toBengaliDigits(activeFilterCount)}টি ফিল্টার সক্রিয় রয়েছে`
                              : "সার্চ ও ফিল্টার সিলেক্ট করুন"}
                          </p>
                        </div>
                      </div>

                      {activeFilterCount > 0 && (
                        <button
                          type="button"
                          onClick={handleResetFilters}
                          className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 px-2 py-1 rounded-lg flex items-center gap-1 font-body cursor-pointer transition-all active:scale-95"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>সব রিসেট</span>
                        </button>
                      )}
                    </SheetTitle>
                  </SheetHeader>

                  {/* Sheet Body */}
                  <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3 font-body text-xs">
                    {renderSidebarFilters({
                      includeChapter: false,
                      includeSearch: true,
                    })}
                  </div>

                  {/* Sheet Footer */}
                  <div className="p-3 border-t border-border/40 bg-card shrink-0">
                    <Button
                      type="button"
                      onClick={() => setMobileFilterOpen(false)}
                      className="w-full h-10 rounded-xl font-bold text-xs"
                    >
                      ফলাফল দেখুন ({toBengaliDigits(data?.total ?? 0)}টি)
                    </Button>
                  </div>
                </SheetContent>
              </Sheet>
            </div>

            {/* Active Filter Chips Bar (Desktop & Mobile) */}
            {hasAnyFilter && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider shrink-0 font-headline">
                  সক্রিয় ফিল্টার:
                </span>

                {hasActiveQuery && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary/10 text-primary border border-primary/25 text-xs font-medium font-body shadow-2xs animate-in fade-in duration-150 shrink-0">
                    <Search className="w-3 h-3 text-primary shrink-0" />
                    <span className="truncate max-w-[140px] sm:max-w-[200px]">
                      সার্চ: &quot;{search}&quot;
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSearch("")
                        setDebouncedSearch("")
                        setPage(1)
                      }}
                      className="rounded-full p-0.5 hover:bg-primary/20 text-primary transition-colors cursor-pointer ml-0.5 shrink-0"
                      title="সার্চ ফিল্টার বাদ দিন"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}

                {hasActiveBookmarked && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/25 text-xs font-medium font-body shadow-2xs animate-in fade-in duration-150 shrink-0">
                    <Bookmark className="w-3 h-3 fill-rose-500 text-rose-500 shrink-0" />
                    <span>বুকমার্ককৃত</span>
                    <button
                      type="button"
                      onClick={() => {
                        setOnlyBookmarked(false)
                        setPage(1)
                      }}
                      className="rounded-full p-0.5 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 transition-colors cursor-pointer ml-0.5 shrink-0"
                      title="বুকমার্ক ফিল্টার বাদ দিন"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}

                {isOnlySelectedActive && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 text-xs font-medium font-body shadow-2xs animate-in fade-in duration-150 shrink-0">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>নির্বাচিত ({toBengaliDigits(selectedIds.length)}টি)</span>
                    <button
                      type="button"
                      onClick={() => {
                        toggleOnlySelected()
                        setPage(1)
                      }}
                      className="rounded-full p-0.5 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 transition-colors cursor-pointer ml-0.5 shrink-0"
                      title="নির্বাচিত ফিল্টার বাদ দিন"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}

                {hasActiveOwnership && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/25 text-xs font-medium font-body shadow-2xs animate-in fade-in duration-150 shrink-0">
                    <Sparkles className="w-3 h-3 text-purple-600 dark:text-purple-400 shrink-0" />
                    <span>নিজস্ব প্রশ্ন</span>
                    <button
                      type="button"
                      onClick={() => {
                        setOwnership("ALL")
                        setPage(1)
                      }}
                      className="rounded-full p-0.5 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 transition-colors cursor-pointer ml-0.5 shrink-0"
                      title="নিজস্ব প্রশ্ন ফিল্টার বাদ দিন"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}

                {hasActiveChapter && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary border border-primary/25 text-xs font-medium font-body shadow-2xs animate-in fade-in duration-150 shrink-0">
                    <BookOpen className="w-3 h-3 text-primary shrink-0" />
                    <span className="truncate max-w-[170px] sm:max-w-[200px]">
                      অধ্যায়:{" "}
                      {chapters.find((ch) => ch.id === chapterId)?.nameBn ||
                        chapters.find((ch) => ch.id === chapterId)?.nameEn}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setChapterId("All")
                        setPage(1)
                      }}
                      className="rounded-full p-0.5 hover:bg-primary/20 text-primary transition-colors cursor-pointer ml-0.5 shrink-0"
                      title="অধ্যায় ফিল্টার বাদ দিন"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}

                {hasActiveMcqType && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary border border-primary/25 text-xs font-medium font-body shadow-2xs animate-in fade-in duration-150 shrink-0">
                    <HelpCircle className="w-3 h-3 text-primary shrink-0" />
                    <span>
                      ধরন:{" "}
                      {MCQ_TYPE_OPTIONS.find((t) => t.value === mcqType)?.labelBn ||
                        mcqType}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setMcqType("All")
                        setPage(1)
                      }}
                      className="rounded-full p-0.5 hover:bg-primary/20 text-primary transition-colors cursor-pointer ml-0.5 shrink-0"
                      title="MCQ ধরন ফিল্টার বাদ দিন"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}

                {hasActiveBoard && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary border border-primary/25 text-xs font-medium font-body shadow-2xs animate-in fade-in duration-150 shrink-0">
                    <Tag className="w-3 h-3 text-primary shrink-0" />
                    <span className="truncate max-w-[150px] sm:max-w-[180px]">
                      বোর্ড: {board}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setBoard("All")
                        setPage(1)
                      }}
                      className="rounded-full p-0.5 hover:bg-primary/20 text-primary transition-colors cursor-pointer ml-0.5 shrink-0"
                      title="রেফারেন্স ফিল্টার বাদ দিন"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}

                {hasActiveSource && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary border border-primary/25 text-xs font-medium font-body shadow-2xs animate-in fade-in duration-150 shrink-0">
                    <FileText className="w-3 h-3 text-primary shrink-0" />
                    <span className="truncate max-w-[150px] sm:max-w-[180px]">
                      উৎস: {source}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSource("All")
                        setPage(1)
                      }}
                      className="rounded-full p-0.5 hover:bg-primary/20 text-primary transition-colors cursor-pointer ml-0.5 shrink-0"
                      title="উৎস ফিল্টার বাদ দিন"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}

                {hasActiveSort && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-muted border border-border/70 text-foreground text-xs font-medium font-body shadow-2xs animate-in fade-in duration-150 shrink-0">
                    <ArrowUpDown className="w-3 h-3 text-muted-foreground shrink-0" />
                    <span className="shrink-0">
                      সাজান:{" "}
                      {sort === "oldest" ? "পুরাতনগুলো আগে" : "নতুনগুলো আগে"}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSort("newest")
                        setPage(1)
                      }}
                      className="rounded-full p-0.5 hover:bg-muted-foreground/20 text-muted-foreground hover:text-foreground transition-colors cursor-pointer ml-0.5 shrink-0"
                      title="ক্রম পরিবর্তন বাদ দিন"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}

                {/* Reset All Filters Button */}
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 transition-colors cursor-pointer shrink-0 font-headline ml-auto active:scale-95 pl-1.5 border-l border-border/50"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span className="hidden xs:inline">সব রিসেট</span>
                  <span className="xs:hidden">রিসেট</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Scrollable Question Cards Container (1 MCQ/row mobile, 2 MCQs/row desktop) */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6 space-y-4">
          {/* Selected questions review notice banner */}
          {isOnlySelectedActive && (
            <div className="p-3 sm:p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-between gap-3 text-emerald-800 dark:text-emerald-300 text-xs shadow-2xs animate-in fade-in duration-200">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>
                  আপনি বর্তমানে শুধুমাত্র নির্বাচিত <strong className="font-bold">{toBengaliDigits(selectedIds.length)}টি</strong> প্রশ্ন দেখছেন।
                </span>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs border-emerald-500/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15 cursor-pointer rounded-lg font-bold shrink-0 bg-transparent"
                onClick={() => {
                  toggleOnlySelected()
                  setPage(1)
                }}
              >
                সকল প্রশ্ন দেখুন
              </Button>
            </div>
          )}

          {isLoading ? (
            <div className="py-24 text-center flex flex-col items-center justify-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
              <p className="text-sm font-semibold text-muted-foreground font-body">
                প্রশ্নসমূহ লোড হচ্ছে...
              </p>
            </div>
          ) : items.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card p-6 space-y-3">
              {isOnlySelectedActive ? (
                <div className="space-y-2">
                  <p>কোনো প্রশ্ন নির্বাচিত করা নেই।</p>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs cursor-pointer rounded-xl font-bold"
                    onClick={() => {
                      toggleOnlySelected()
                      setPage(1)
                    }}
                  >
                    সকল প্রশ্ন দেখুন
                  </Button>
                </div>
              ) : (
                <p>এই ফিল্টারে কোনো এমসিকিউ প্রশ্ন পাওয়া যায়নি।</p>
              )}
            </div>
          ) : (
            <PickerContext.Provider
              value={{
                isBookmarked: (id) => Boolean(bookmarks[id]),
                onToggleBookmark: (id) => {
                  const q = items.find((item) => item.id === id)
                  toggleBookmark({
                    id,
                    category: "MCQ",
                    subjectId: q?.subjectId,
                    chapterId: q?.chapterId,
                    questionText: q?.question,
                  })
                },
              }}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                {items.map((mcq, idx) => (
                  <McqPickerCard
                    key={mcq.id}
                    question={{ ...mcq, marks: marksPerQuestion }}
                    index={(page - 1) * limit + idx + 1}
                    isSelected={selectedSet.has(mcq.id)}
                    onToggle={toggleItem}
                  />
                ))}
              </div>
            </PickerContext.Provider>
          )}

          {/* Pagination (matching QuestionGrid) */}
          {(data?.total ?? 0) > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 bg-card/90 backdrop-blur-xs border border-border/70 rounded-2xl p-2.5 sm:px-4 sm:py-3 shadow-2xs font-display text-xs">
              {/* Summary & Limit Selector */}
              <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap justify-center sm:justify-start w-full sm:w-auto text-xs text-muted-foreground font-body">
                <span>
                  প্রদর্শিত:{" "}
                  <strong className="text-foreground font-headline font-bold">
                    {toBengaliDigits((page - 1) * limit + 1)}–
                    {toBengaliDigits(Math.min(data?.total ?? 0, page * limit))}
                  </strong>
                  <span className="mx-1.5 opacity-40">•</span>
                  মোট:{" "}
                  <strong className="text-primary font-headline font-bold">
                    {toBengaliDigits(data?.total ?? 0)}
                  </strong>
                  টি প্রশ্ন
                </span>

                <div className="flex items-center gap-1.5 pl-2 border-l border-border/60">
                  <Select
                    value={String(limit)}
                    onValueChange={(val) => {
                      setLimit(Number(val) || 20)
                      setPage(1)
                    }}
                  >
                    <SelectTrigger className="h-7 rounded-lg border border-border/60 bg-muted/40 px-2 text-[11px] font-bold text-foreground w-auto gap-1 focus:ring-1 focus:ring-primary shadow-none hover:bg-muted/70 cursor-pointer font-headline">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-popover border border-border shadow-md rounded-xl min-w-[80px] font-body text-xs">
                      <SelectItem value="10">১০টি / পেজ</SelectItem>
                      <SelectItem value="20">২০টি / পেজ</SelectItem>
                      <SelectItem value="30">৩০টি / পেজ</SelectItem>
                      <SelectItem value="50">৫০টি / পেজ</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Navigation Controls */}
              {data && data.totalPages > 1 && (
                <div className="flex items-center gap-2 sm:gap-3 flex-wrap justify-center font-display">
                  {/* Mobile Compact Page Indicator */}
                  <div className="flex sm:hidden items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={page <= 1}
                      onClick={() => setPage(Math.max(1, page - 1))}
                      className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground disabled:opacity-30 active:scale-95 cursor-pointer"
                      title="পূর্ববর্তী পেজ"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>

                    <span className="px-2.5 py-1 rounded-lg bg-muted/50 border border-border/50 text-xs font-bold text-foreground font-headline">
                      {toBengaliDigits(page)} / {toBengaliDigits(data.totalPages)}
                    </span>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={page >= data.totalPages}
                      onClick={() => setPage(Math.min(data.totalPages, page + 1))}
                      className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground disabled:opacity-30 active:scale-95 cursor-pointer"
                      title="পরবর্তী পেজ"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>

                  {/* Desktop Full Navigation */}
                  <div className="hidden sm:flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={page <= 1}
                      onClick={() => setPage(1)}
                      className="h-8 w-8 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30 cursor-pointer transition-all active:scale-95"
                      title="প্রথম পেজ (১)"
                    >
                      <ChevronsLeft className="w-3.5 h-3.5" />
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => setPage(Math.max(1, page - 1))}
                      className="h-8 px-2 rounded-lg text-xs font-semibold gap-1 text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30 cursor-pointer font-headline transition-all active:scale-95"
                      title="পূর্ববর্তী পেজ"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span className="hidden md:inline">পূর্ববর্তী</span>
                    </Button>

                    <div className="flex items-center gap-1 px-1">
                      {getPaginationPages(page, data.totalPages).map((p, idx) => {
                        if (p === "...") {
                          return (
                            <span
                              key={`dots-${idx}`}
                              className="px-1 text-xs text-muted-foreground/60 select-none font-bold tracking-widest"
                            >
                              ...
                            </span>
                          )
                        }
                        const pageNum = p as number
                        const isCurrent = page === pageNum
                        return (
                          <Button
                            key={pageNum}
                            type="button"
                            variant={isCurrent ? "default" : "ghost"}
                            size="icon"
                            onClick={() => setPage(pageNum)}
                            className={cn(
                              "h-8 w-8 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer font-headline",
                              isCurrent
                                ? "bg-primary text-primary-foreground shadow-2xs hover:bg-primary/95 scale-105"
                                : "hover:bg-muted text-muted-foreground hover:text-foreground",
                            )}
                          >
                            {toBengaliDigits(pageNum)}
                          </Button>
                        )
                      })}
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={page >= data.totalPages}
                      onClick={() => setPage(Math.min(data.totalPages, page + 1))}
                      className="h-8 px-2 rounded-lg text-xs font-semibold gap-1 text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30 cursor-pointer font-headline transition-all active:scale-95"
                      title="পরবর্তী পেজ"
                    >
                      <span className="hidden md:inline">পরবর্তী</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={page >= data.totalPages}
                      onClick={() => setPage(data.totalPages)}
                      className="h-8 w-8 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30 cursor-pointer transition-all active:scale-95"
                      title={`শেষ পেজ (${toBengaliDigits(data.totalPages)})`}
                    >
                      <ChevronsRight className="w-3.5 h-3.5" />
                    </Button>
                  </div>

                  {/* Jump to Page Input */}
                  {data.totalPages > 5 && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault()
                        const parsed = parseInt(fromBengaliDigits(jumpPage.trim()), 10)
                        if (!isNaN(parsed) && parsed >= 1 && parsed <= data.totalPages) {
                          setPage(parsed)
                          setJumpPage("")
                        }
                      }}
                      className="hidden sm:flex items-center gap-1.5 pl-2 border-l border-border/60 text-xs font-body text-muted-foreground shrink-0"
                    >
                      <span className="hidden lg:inline text-[11px]">পেজে যান:</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder={toBengaliDigits(page)}
                        value={jumpPage}
                        onChange={(e) => setJumpPage(e.target.value)}
                        className="w-10 h-7 rounded-lg border border-border/60 bg-muted/30 focus:bg-background text-center text-xs font-bold text-foreground font-headline focus:ring-1 focus:ring-primary focus:outline-hidden transition-all shadow-2xs"
                        title={`১ থেকে ${toBengaliDigits(data.totalPages)} এর মধ্যে একটি পেজ নম্বর লিখুন`}
                      />
                      <span className="text-[11px] text-muted-foreground/80">
                        /{toBengaliDigits(data.totalPages)}
                      </span>
                      <Button
                        type="submit"
                        variant="ghost"
                        size="sm"
                        disabled={!jumpPage.trim()}
                        className="h-7 px-2 rounded-lg text-[11px] font-bold text-primary hover:bg-primary/10 disabled:opacity-30 cursor-pointer font-headline transition-all active:scale-95"
                      >
                        যান
                      </Button>
                    </form>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
