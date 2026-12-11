"use client"

import * as React from "react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { DataTableFilterBar, type ActiveFilterChip } from "@/components/shared/data-table-filter-bar"

interface FiscalYearFiltersProps {
  searchQuery: string
  onSearchChange: (value: string) => void
  selectedSort: string
  onSortChange: (value: string) => void
  onResetAll?: () => void
}

export function FiscalYearFilters({
  searchQuery,
  onSearchChange,
  selectedSort,
  onSortChange,
  onResetAll,
}: FiscalYearFiltersProps) {
  const getSortLabel = (sort: string) => {
    switch (sort) {
      case "name_asc":
        return "বছর (ছোট থেকে বড়)"
      case "name_desc":
        return "বছর (বড় থেকে ছোট)"
      case "newest":
        return "নতুন শুরুর তারিখ"
      case "oldest":
        return "পুরনো শুরুর তারিখ"
      default:
        return sort
    }
  }

  const activeFilterChips: ActiveFilterChip[] = []

  if (selectedSort && selectedSort !== "All") {
    activeFilterChips.push({
      id: "sort",
      label: `সর্টিং: ${getSortLabel(selectedSort)}`,
      onRemove: () => onSortChange("All"),
    })
  }

  const handleResetAll = () => {
    onSearchChange("")
    onSortChange("All")
    onResetAll?.()
  }

  const renderSelectFilters = (isMobile = false) => (
    <div className={isMobile ? "space-y-1.5" : "min-w-[200px]"}>
      {isMobile && (
        <label className="text-xs font-bold text-foreground font-headline">
          সাজানোর ক্রম
        </label>
      )}
      <Select
        value={selectedSort}
        onValueChange={(val) => onSortChange(val ?? "All")}
      >
        <SelectTrigger className="w-full h-10 rounded-xl border-border/80 bg-background text-sm">
          <SelectValue placeholder="সব ক্রম" />
        </SelectTrigger>
        <SelectContent className="rounded-xl border-border/80">
          <SelectItem value="All">সব ক্রম</SelectItem>
          <SelectItem value="name_asc">বছর (ছোট থেকে বড়)</SelectItem>
          <SelectItem value="name_desc">বছর (বড় থেকে ছোট)</SelectItem>
          <SelectItem value="newest">নতুন শুরুর তারিখ</SelectItem>
          <SelectItem value="oldest">পুরনো শুরুর তারিখ</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )

  return (
    <DataTableFilterBar
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      searchPlaceholder="অর্থবছরের নাম দিয়ে ফিল্টার করুন..."
      activeFilters={activeFilterChips}
      onResetAll={handleResetAll}
    >
      {renderSelectFilters(false)}
    </DataTableFilterBar>
  )
}
