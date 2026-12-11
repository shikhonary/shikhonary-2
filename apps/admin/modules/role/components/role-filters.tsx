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

interface RoleFiltersProps {
  searchQuery: string
  onSearchChange: (value: string) => void
  selectedSort: string
  onSortChange: (value: string) => void
  onResetAll?: () => void
}

export function RoleFilters({
  searchQuery,
  onSearchChange,
  selectedSort,
  onSortChange,
  onResetAll,
}: RoleFiltersProps) {
  const getSortLabel = (sort: string) => {
    switch (sort) {
      case "name_asc":
        return "নাম (A থেকে Z)"
      case "name_desc":
        return "নাম (Z থেকে A)"
      case "newest":
        return "নতুন তৈরি"
      case "oldest":
        return "পুরনো তৈরি"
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
          <SelectItem value="newest">নতুন তৈরি</SelectItem>
          <SelectItem value="oldest">পুরনো তৈরি</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )

  return (
    <DataTableFilterBar
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      searchPlaceholder="রোলের নাম বা বিবরণ দিয়ে খুঁজুন..."
      activeFilters={activeFilterChips}
      onResetAll={handleResetAll}
    >
      {renderSelectFilters(false)}
    </DataTableFilterBar>
  )
}
