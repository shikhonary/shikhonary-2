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

interface QuestionTypeFiltersProps {
  searchQuery: string
  onSearchChange: (value: string) => void
  selectedSort: string
  onSortChange: (value: string) => void
  onResetAll?: () => void
}

export function QuestionTypeFilters({
  searchQuery,
  onSearchChange,
  selectedSort,
  onSortChange,
  onResetAll,
}: QuestionTypeFiltersProps) {
  const getSortLabel = (sort: string) => {
    switch (sort) {
      case "name_asc":
        return "নাম (A থেকে Z)"
      case "name_desc":
        return "নাম (Z থেকে A)"
      case "position_desc":
        return "অবস্থান (বড় থেকে ছোট)"
      case "mark_asc":
        return "নম্বর (কম থেকে বেশি)"
      case "mark_desc":
        return "নম্বর (বেশি থেকে কম)"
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
          <SelectValue placeholder="সাজান" />
        </SelectTrigger>
        <SelectContent className="rounded-xl border-border/80">
          <SelectItem value="All">অবস্থান (ছোট থেকে বড়)</SelectItem>
          <SelectItem value="name_asc">নাম (A থেকে Z)</SelectItem>
          <SelectItem value="name_desc">নাম (Z থেকে A)</SelectItem>
          <SelectItem value="position_desc">অবস্থান (বড় থেকে ছোট)</SelectItem>
          <SelectItem value="mark_asc">নম্বর (কম থেকে বেশি)</SelectItem>
          <SelectItem value="mark_desc">নম্বর (বেশি থেকে কম)</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )

  return (
    <DataTableFilterBar
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      searchPlaceholder="নাম বা লেবেল দিয়ে খুঁজুন..."
      activeFilters={activeFilterChips}
      onResetAll={handleResetAll}
    >
      {renderSelectFilters(false)}
    </DataTableFilterBar>
  )
}
