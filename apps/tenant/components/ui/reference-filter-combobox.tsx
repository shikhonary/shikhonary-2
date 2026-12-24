"use client"

import * as React from "react"
import {
  ArrowLeft,
  Building2,
  Calendar,
  Check,
  ChevronRight,
  ChevronsUpDown,
  FileText,
  Landmark,
  Medal,
  Search,
  Tag,
  X,
} from "lucide-react"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover"
import { cn } from "@workspace/ui/lib/utils"
import {
  toBengaliDigits,
  toEnglishDigits,
  categorizeReference,
  extractReferenceYear,
  formatReferenceFilterLabel,
  formatReferenceTooltip,
  isIgnoredReference,
  type ReferenceCategory,
} from "@workspace/utils"

export type RawReferenceOption =
  | string
  | {
      rawRef?: string
      boardName?: string
      board?: string
      value?: string
      label?: string
      count?: number
      category?: ReferenceCategory
    }

export interface ReferenceFilterComboboxProps {
  value: string
  onChange: (value: string) => void
  options?: RawReferenceOption[]
  disabled?: boolean
  placeholder?: string
  hideTriggerIcon?: boolean
  className?: string
}

type GroupKey = "BOARD" | "CADET" | "SCHOOL" | "OTHER_EXAM"

interface ParsedRefItem {
  rawRef: string
  tooltip: string
  searchText: string
  count: number
  group: GroupKey
  year4: string | null
}

const DIRECT_GROUP_ROWS: Array<{
  key: Exclude<GroupKey, "BOARD">
  filterValue: "CADET_ALL" | "SCHOOL_ALL" | "OTHER_EXAM_ALL"
  label: string
  subtitle: string
  Icon: React.ComponentType<{ className?: string }>
}> = [
  {
    key: "CADET",
    filterValue: "CADET_ALL",
    label: "ক্যাডেট কলেজ",
    subtitle: "সকল ক্যাডেট কলেজের প্রশ্ন",
    Icon: Medal,
  },
  {
    key: "SCHOOL",
    filterValue: "SCHOOL_ALL",
    label: "স্কুল ও কলেজ",
    subtitle: "শীর্ষস্থানীয় সকল বিদ্যালয় ও কলেজ",
    Icon: Building2,
  },
  {
    key: "OTHER_EXAM",
    filterValue: "OTHER_EXAM_ALL",
    label: "নির্বাচনী ও অন্যান্য",
    subtitle: "নির্বাচনী পরীক্ষা, সমাপনী ও অন্যান্য",
    Icon: FileText,
  },
]

const PAGE_SIZE = 25

function mapCategoryToGroup(cat: ReferenceCategory): GroupKey {
  if (cat === "BOARD") return "BOARD"
  if (cat === "CADET") return "CADET"
  if (cat === "SCHOOL") return "SCHOOL"
  return "OTHER_EXAM"
}

export function ReferenceFilterCombobox({
  value,
  onChange,
  options = [],
  disabled,
  placeholder = "সকল রেফারেন্স",
  hideTriggerIcon = false,
  className,
}: ReferenceFilterComboboxProps) {
  const [open, setOpen] = React.useState(false)
  const [search, setSearch] = React.useState("")
  const [inBoardView, setInBoardView] = React.useState(false)
  const [visibleCount, setVisibleCount] = React.useState(PAGE_SIZE)

  const {
    allItems,
    questionTotalsByGroup,
    boardYearRows,
    boardNoYearTotal,
  } = React.useMemo(() => {
    const merged = new Map<string, ParsedRefItem>()

    for (const opt of options) {
      const rawRef =
        typeof opt === "string"
          ? opt.trim()
          : (
              opt.rawRef ||
              opt.boardName ||
              opt.board ||
              opt.value ||
              opt.label ||
              ""
            ).trim()
      if (!rawRef || isIgnoredReference(rawRef)) continue

      const count =
        typeof opt === "object" && typeof opt.count === "number" ? opt.count : 1

      const existing = merged.get(rawRef)
      if (existing) {
        existing.count += count
        continue
      }

      const rawCategory =
        typeof opt === "object" && opt.category
          ? opt.category
          : categorizeReference(rawRef)
      const group = mapCategoryToGroup(rawCategory)
      const year4 = extractReferenceYear(rawRef)
      const year2 = year4 && year4.length === 4 ? year4.slice(2) : null
      const tooltip = formatReferenceTooltip(rawRef)

      const searchText = [
        rawRef,
        tooltip,
        toEnglishDigits(rawRef),
        toEnglishDigits(tooltip),
        year4 || "",
        year2 || "",
      ]
        .join(" ")
        .toLowerCase()

      merged.set(rawRef, {
        rawRef,
        tooltip,
        searchText,
        count,
        group,
        year4,
      })
    }

    const sortedAll = Array.from(merged.values()).sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count
      return a.rawRef.localeCompare(b.rawRef, "bn")
    })

    const totals: Record<GroupKey, number> = {
      BOARD: 0,
      CADET: 0,
      SCHOOL: 0,
      OTHER_EXAM: 0,
    }

    const yearTotals = new Map<string, number>()
    let noYearCount = 0

    for (const item of sortedAll) {
      totals[item.group] += item.count
      if (item.group === "BOARD") {
        if (item.year4) {
          yearTotals.set(
            item.year4,
            (yearTotals.get(item.year4) || 0) + item.count
          )
        } else {
          noYearCount += item.count
        }
      }
    }

    const sortedYears = Array.from(yearTotals.keys()).sort((a, b) => {
      const na = Number(toEnglishDigits(a)) || 0
      const nb = Number(toEnglishDigits(b)) || 0
      return nb - na
    })

    const yearRows = sortedYears.map((yr) => ({
      year: yr,
      filterValue: `BOARD_YEAR:${yr}`,
      totalCount: yearTotals.get(yr)!,
    }))

    return {
      allItems: sortedAll,
      questionTotalsByGroup: totals,
      boardYearRows: yearRows,
      boardNoYearTotal: noYearCount,
    }
  }, [options])

  const hasNonBoardGroups =
    questionTotalsByGroup.CADET > 0 ||
    questionTotalsByGroup.SCHOOL > 0 ||
    questionTotalsByGroup.OTHER_EXAM > 0

  React.useEffect(() => {
    if (!open) return
    setSearch("")
    setVisibleCount(PAGE_SIZE)

    const isBoardSelected =
      value === "BOARD_ALL" ||
      value === "BOARD_NO_YEAR" ||
      Boolean(value?.startsWith("BOARD_YEAR:")) ||
      allItems.some((i) => i.rawRef === value && i.group === "BOARD")

    if (isBoardSelected) {
      setInBoardView(true)
    } else if (questionTotalsByGroup.BOARD > 0 && !hasNonBoardGroups) {
      setInBoardView(true)
    } else {
      setInBoardView(false)
    }
  }, [open, value, allItems, questionTotalsByGroup.BOARD, hasNonBoardGroups])

  React.useEffect(() => {
    setVisibleCount(PAGE_SIZE)
  }, [search])

  const searchResults = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return null
    const qEn = toEnglishDigits(q)
    return allItems.filter(
      (item) => item.searchText.includes(q) || item.searchText.includes(qEn)
    )
  }, [allItems, search])

  const isDisabled = disabled ?? allItems.length === 0
  const hasValue = Boolean(value && value !== "All" && value !== "all")

  const displayLabel = !hasValue
    ? placeholder
    : formatReferenceFilterLabel(value)

  const displayTooltip = !hasValue
    ? placeholder
    : formatReferenceTooltip(value)

  const handleSelect = (nextValue: string) => {
    onChange(nextValue)
    setOpen(false)
  }

  const isBoardActive =
    value === "BOARD_ALL" ||
    value === "BOARD_NO_YEAR" ||
    Boolean(value?.startsWith("BOARD_YEAR:")) ||
    allItems.some((i) => i.rawRef === value && i.group === "BOARD")

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          disabled={isDisabled}
          title={displayTooltip}
          className={cn(
            "w-full h-9 rounded-xl border border-border/70 bg-background text-foreground px-3 text-xs font-medium hover:bg-muted/40 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-between gap-2 min-w-0 font-body shadow-2xs",
            hasValue && "border-primary/40 bg-primary/[0.03]",
            className
          )}
        >
          <span className="flex items-center gap-1.5 min-w-0 flex-1 text-left">
            {!hideTriggerIcon && (
              <Tag className="size-3.5 shrink-0 text-muted-foreground/70" />
            )}
            <span
              className={cn("truncate", !hasValue && "text-muted-foreground")}
            >
              {displayLabel}
            </span>
          </span>
          <span className="flex items-center gap-1 shrink-0">
            {hasValue && !isDisabled && (
              <span
                role="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.stopPropagation()
                  onChange("All")
                }}
                className="p-0.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                title="ফিল্টার সরান"
              >
                <X className="size-3" />
              </span>
            )}
            <ChevronsUpDown className="size-3.5 text-muted-foreground/70" />
          </span>
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        onWheel={(e) => e.stopPropagation()}
        className="w-[300px] sm:w-[330px] p-0 rounded-xl border border-border bg-popover shadow-xl overflow-hidden font-body z-50"
      >
        {/* 1. Single Clean Search Input */}
        <div className="p-2.5 border-b border-border/60">
          <div className="relative flex items-center">
            <Search className="size-3.5 text-muted-foreground absolute left-2.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="বোর্ড, সাল বা স্কুল খুঁজুন..."
              className="w-full h-8 pl-8 pr-7 text-xs rounded-lg bg-muted/50 border border-border/60 focus:outline-none focus:ring-1 focus:ring-primary/50 text-foreground placeholder:text-muted-foreground"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* 2A. Direct Search Results */}
        {searchResults !== null ? (
          <div className="max-h-72 overflow-y-auto p-1.5 space-y-0.5">
            {searchResults.length === 0 ? (
              <div className="py-6 text-center text-xs text-muted-foreground">
                কোনো রেফারেন্স পাওয়া যায়নি
              </div>
            ) : (
              <>
                {searchResults.slice(0, visibleCount).map((item) => {
                  const isSelected = value === item.rawRef
                  return (
                    <button
                      key={item.rawRef}
                      type="button"
                      title={item.tooltip}
                      onClick={() => handleSelect(item.rawRef)}
                      className={cn(
                        "w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer text-left",
                        isSelected
                          ? "bg-primary/10 text-primary font-semibold"
                          : "hover:bg-muted/70 text-foreground"
                      )}
                    >
                      <span className="truncate flex-1">{item.rawRef}</span>
                      <span className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[10.5px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground tabular-nums">
                          {toBengaliDigits(item.count)}
                        </span>
                        {isSelected && <Check className="size-3.5 shrink-0" />}
                      </span>
                    </button>
                  )
                })}
                {searchResults.length > visibleCount && (
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                    className="w-full mt-1 py-1.5 text-center text-[11px] font-semibold text-primary hover:bg-primary/5 rounded-lg transition-colors cursor-pointer"
                  >
                    আরও{" "}
                    {toBengaliDigits(searchResults.length - visibleCount)}টি
                    দেখুন...
                  </button>
                )}
              </>
            )}
          </div>
        ) : !inBoardView ? (
          /* 2B. Root Menu: Board drills into years; Cadet, School, & Other trigger directly in 1 click */
          <div className="p-1.5 space-y-1">
            <button
              type="button"
              onClick={() => handleSelect("All")}
              className={cn(
                "w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs transition-colors cursor-pointer text-left",
                !hasValue
                  ? "bg-primary/10 text-primary font-semibold"
                  : "hover:bg-muted/70 text-foreground font-medium"
              )}
            >
              <span>সকল প্রশ্ন / রেফারেন্স</span>
              {!hasValue && <Check className="size-3.5 shrink-0" />}
            </button>

            <div className="h-px bg-border/50 my-1" />

            {/* Board Questions -> drills into Board Years */}
            {questionTotalsByGroup.BOARD > 0 && (
              <button
                type="button"
                onClick={() => setInBoardView(true)}
                className={cn(
                  "w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer group",
                  isBoardActive
                    ? "bg-primary/[0.06] border border-primary/25"
                    : "hover:bg-muted/70"
                )}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={cn(
                      "size-7 rounded-lg flex items-center justify-center shrink-0",
                      isBoardActive
                        ? "bg-primary/15 text-primary"
                        : "bg-muted text-muted-foreground group-hover:text-foreground"
                    )}
                  >
                    <Landmark className="size-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-foreground leading-tight">
                      বোর্ড প্রশ্ন
                    </div>
                    <div className="text-[10.5px] text-muted-foreground truncate mt-0.5">
                      সাল অনুযায়ী বোর্ড প্রশ্ন দেখুন
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[10.5px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground tabular-nums">
                    {toBengaliDigits(questionTotalsByGroup.BOARD)}
                  </span>
                  <ChevronRight className="size-3.5 text-muted-foreground" />
                </div>
              </button>
            )}

            {/* Cadet, School, & Other -> Direct 1-click trigger */}
            {DIRECT_GROUP_ROWS.map(
              ({ key, filterValue, label, subtitle, Icon }) => {
                const total = questionTotalsByGroup[key]
                if (total === 0 && value !== filterValue) return null
                const isSelected = value === filterValue

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSelect(filterValue)}
                    className={cn(
                      "w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer group",
                      isSelected
                        ? "bg-primary/10 border border-primary/30"
                        : "hover:bg-muted/70"
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={cn(
                          "size-7 rounded-lg flex items-center justify-center shrink-0",
                          isSelected
                            ? "bg-primary/15 text-primary"
                            : "bg-muted text-muted-foreground group-hover:text-foreground"
                        )}
                      >
                        <Icon className="size-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div
                          className={cn(
                            "text-xs font-semibold leading-tight",
                            isSelected ? "text-primary" : "text-foreground"
                          )}
                        >
                          {label}
                        </div>
                        <div className="text-[10.5px] text-muted-foreground truncate mt-0.5">
                          {subtitle}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={cn(
                          "text-[10.5px] px-1.5 py-0.5 rounded tabular-nums",
                          isSelected
                            ? "bg-primary/15 text-primary font-semibold"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        {toBengaliDigits(total)}
                      </span>
                      {isSelected && (
                        <Check className="size-3.5 text-primary shrink-0" />
                      )}
                    </div>
                  </button>
                )
              }
            )}
          </div>
        ) : (
          /* 2C. Board Years Flat List */
          <div>
            {hasNonBoardGroups && (
              <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-border/60 bg-muted/20">
                <button
                  type="button"
                  onClick={() => setInBoardView(false)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground hover:text-primary transition-colors cursor-pointer py-0.5"
                >
                  <ArrowLeft className="size-3.5" />
                  <span>বোর্ড প্রশ্ন</span>
                </button>
                {hasValue && (
                  <button
                    type="button"
                    onClick={() => handleSelect("All")}
                    className="text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    সব রিসেট
                  </button>
                )}
              </div>
            )}

            <div className="max-h-72 overflow-y-auto p-1.5 space-y-0.5">
              {questionTotalsByGroup.BOARD > 0 && (
                <button
                  type="button"
                  onClick={() => handleSelect("BOARD_ALL")}
                  className={cn(
                    "w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs transition-colors cursor-pointer text-left mb-1 border",
                    value === "BOARD_ALL"
                      ? "bg-primary/10 border-primary/30 text-primary font-semibold"
                      : "border-primary/20 bg-primary/[0.03] hover:bg-primary/10 text-primary font-medium"
                  )}
                >
                  <span className="flex items-center gap-1.5">
                    <Landmark className="size-3.5 shrink-0" />
                    <span>সকল বোর্ড প্রশ্ন</span>
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[10.5px] px-1.5 py-0.5 rounded bg-primary/10 text-primary tabular-nums">
                      {toBengaliDigits(questionTotalsByGroup.BOARD)}
                    </span>
                    {value === "BOARD_ALL" && (
                      <Check className="size-3.5 shrink-0" />
                    )}
                  </span>
                </button>
              )}

              {boardYearRows.map((row) => {
                const isSelected = value === row.filterValue
                return (
                  <button
                    key={row.year}
                    type="button"
                    onClick={() => handleSelect(row.filterValue)}
                    className={cn(
                      "w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer text-left",
                      isSelected
                        ? "bg-primary/10 text-primary font-semibold"
                        : "hover:bg-muted/70 text-foreground"
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <Calendar className="size-3.5 text-muted-foreground/75 shrink-0" />
                      <span>বোর্ড প্রশ্ন {row.year}</span>
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[10.5px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground tabular-nums">
                        {toBengaliDigits(row.totalCount)}
                      </span>
                      {isSelected && <Check className="size-3.5 shrink-0" />}
                    </span>
                  </button>
                )
              })}

              {boardNoYearTotal > 0 && (
                <button
                  type="button"
                  onClick={() => handleSelect("BOARD_NO_YEAR")}
                  className={cn(
                    "w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer text-left",
                    value === "BOARD_NO_YEAR"
                      ? "bg-primary/10 text-primary font-semibold"
                      : "hover:bg-muted/70 text-foreground"
                  )}
                >
                  <span className="truncate flex-1">
                    সাল উল্লেখ ছাড়া বোর্ড প্রশ্ন
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[10.5px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground tabular-nums">
                      {toBengaliDigits(boardNoYearTotal)}
                    </span>
                    {value === "BOARD_NO_YEAR" && (
                      <Check className="size-3.5 shrink-0" />
                    )}
                  </span>
                </button>
              )}
            </div>
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}
