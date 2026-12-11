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

interface SubscriptionPlanFiltersProps {
  searchQuery: string
  onSearchChange: (value: string) => void
  selectedSort: string
  onSortChange: (value: string) => void
  onResetAll?: () => void
}

export function SubscriptionPlanFilters({
  searchQuery,
  onSearchChange,
  selectedSort,
  onSortChange,
  onResetAll,
}: SubscriptionPlanFiltersProps) {
  const getSortLabel = (sort: string) => {
    switch (sort) {
      case "name_asc":
        return "নাম (A থেকে Z)"
      case "name_desc":
        return "নাম (Z থেকে A)"
      case "price_asc":
        return "মূল্য (কম থেকে বেশি)"
      case "price_desc":
        return "মূল্য (বেশি থেকে কম)"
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
          <SelectItem value="name_asc">নাম (A থেকে Z)</SelectItem>
          <SelectItem value="name_desc">নাম (Z থেকে A)</SelectItem>
          <SelectItem value="price_asc">মূল্য (কম থেকে বেশি)</SelectItem>
          <SelectItem value="price_desc">মূল্য (বেশি থেকে কম)</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )

  return (
    <DataTableFilterBar
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      searchPlaceholder="সাবস্ক্রিপশন প্ল্যানের নাম দিয়ে খুঁজুন..."
      activeFilters={activeFilterChips}
      onResetAll={handleResetAll}
    >
      {renderSelectFilters(false)}
    </DataTableFilterBar>
  )
}
