"use client"

import { Input } from "@workspace/ui/components/input"
import { Button } from "@workspace/ui/components/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { cn } from "@workspace/ui/lib/utils"
import { LayoutGrid, List, RotateCcw, Search, X } from "lucide-react"

export type OnlineExamViewMode = "table" | "grid"

interface OnlineExamFilterBarProps {
  searchQuery: string
  onSearchChange: (val: string) => void
  selectedStatus: string
  onStatusChange: (val: string) => void
  viewMode: OnlineExamViewMode
  onViewModeChange: (mode: OnlineExamViewMode) => void
  onResetAll: () => void
}

export function OnlineExamFilterBar({
  searchQuery,
  onSearchChange,
  selectedStatus,
  onStatusChange,
  viewMode,
  onViewModeChange,
  onResetAll,
}: OnlineExamFilterBarProps) {
  const hasFilters = Boolean(searchQuery.trim() || selectedStatus !== "ALL")

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
      {/* Search Input */}
      <div className="relative flex-1 max-w-md">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="পরীক্ষার নাম, কোড বা শ্রেণি দিয়ে খুঁজুন..."
          className="pl-10 pr-9 h-10 rounded-xl border-slate-200 dark:border-white/[0.08] bg-card text-sm"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Filters + View Toggle */}
      <div className="flex items-center gap-2.5 flex-wrap">
        <div className="min-w-[160px]">
          <Select value={selectedStatus} onValueChange={onStatusChange}>
            <SelectTrigger className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-card text-foreground py-2 px-3.5 text-xs font-medium h-10">
              <SelectValue placeholder="সকল অবস্থা" />
            </SelectTrigger>
            <SelectContent className="bg-popover border border-slate-200 dark:border-white/[0.08] shadow-lg rounded-xl">
              <SelectItem value="ALL">সকল অবস্থা</SelectItem>
              <SelectItem value="LIVE">লাইভ (চলমান)</SelectItem>
              <SelectItem value="SCHEDULED">শিডিউলড</SelectItem>
              <SelectItem value="DRAFT">ড্রাফট</SelectItem>
              <SelectItem value="ENDED">সমাপ্ত</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {hasFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onResetAll}
            className="h-10 px-3 rounded-xl text-xs text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
            রিসেট
          </Button>
        )}

        {/* Desktop Table / Grid Toggle per DESIGN_CONCEPT.md */}
        <div className="hidden md:flex items-center border border-slate-200 dark:border-white/[0.08] bg-card rounded-xl p-0.5">
          <button
            type="button"
            onClick={() => onViewModeChange("table")}
            title="টেবিল ভিউ"
            className={cn(
              "p-1.5 rounded-lg transition-colors",
              viewMode === "table"
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange("grid")}
            title="গ্রিড ভিউ"
            className={cn(
              "p-1.5 rounded-lg transition-colors",
              viewMode === "grid"
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
