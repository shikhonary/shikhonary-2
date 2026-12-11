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
import { useRolesForSelection } from "../services/use-user"

interface UserFiltersProps {
  searchQuery: string
  onSearchChange: (value: string) => void
  selectedRole: string
  onRoleChange: (value: string) => void
  selectedStatus: string
  onStatusChange: (value: string) => void
  selectedSort: string
  onSortChange: (value: string) => void
  onResetAll?: () => void
}

export function UserFilterBar({
  searchQuery,
  onSearchChange,
  selectedRole,
  onRoleChange,
  selectedStatus,
  onStatusChange,
  selectedSort,
  onSortChange,
  onResetAll,
}: UserFiltersProps) {
  const { data: roles = [] } = useRolesForSelection()

  const getSortLabel = (sort: string) => {
    switch (sort) {
      case "name_asc":
        return "নাম (A-Z)"
      case "name_desc":
        return "নাম (Z-A)"
      case "newest":
        return "নতুন যুক্ত"
      case "oldest":
        return "পুরনো যুক্ত"
      case "asc":
        return "আরোহী ক্রম"
      case "desc":
        return "অবরোহী ক্রম"
      default:
        return sort
    }
  }

  const activeFilterChips: ActiveFilterChip[] = []

  if (selectedRole && selectedRole !== "All") {
    activeFilterChips.push({
      id: "role",
      label: `রোল: ${selectedRole}`,
      onRemove: () => onRoleChange("All"),
    })
  }

  if (selectedStatus && selectedStatus !== "All") {
    activeFilterChips.push({
      id: "status",
      label: `অবস্থা: ${selectedStatus === "Verified" ? "যাচাইকৃত" : "অপেক্ষমাণ"}`,
      onRemove: () => onStatusChange("All"),
    })
  }

  if (selectedSort && selectedSort !== "All") {
    activeFilterChips.push({
      id: "sort",
      label: `সর্টিং: ${getSortLabel(selectedSort)}`,
      onRemove: () => onSortChange("All"),
    })
  }

  const handleResetAll = () => {
    onSearchChange("")
    onRoleChange("All")
    onStatusChange("All")
    onSortChange("All")
    onResetAll?.()
  }

  const renderSelectFilters = (isMobile = false) => (
    <>
      <div className={isMobile ? "space-y-1.5" : "min-w-[160px]"}>
        {isMobile && (
          <label className="text-xs font-bold text-foreground font-headline">নির্ধারিত রোল</label>
        )}
        <Select value={selectedRole} onValueChange={(val) => onRoleChange(val ?? "All")}>
          <SelectTrigger className="w-full h-10 rounded-xl border-border/80 bg-background text-sm">
            <SelectValue placeholder="সব রোল" />
          </SelectTrigger>
          <SelectContent className="rounded-xl border-border/80">
            <SelectItem value="All">সব রোল</SelectItem>
            {roles.map((role) => (
              <SelectItem key={role.id} value={role.name}>
                {role.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className={isMobile ? "space-y-1.5" : "min-w-[160px]"}>
        {isMobile && (
          <label className="text-xs font-bold text-foreground font-headline">যাচাইকৃত অবস্থা</label>
        )}
        <Select value={selectedStatus} onValueChange={(val) => onStatusChange(val ?? "All")}>
          <SelectTrigger className="w-full h-10 rounded-xl border-border/80 bg-background text-sm">
            <SelectValue placeholder="সব অবস্থা" />
          </SelectTrigger>
          <SelectContent className="rounded-xl border-border/80">
            <SelectItem value="All">সব অবস্থা</SelectItem>
            <SelectItem value="Verified">শুধু যাচাইকৃত</SelectItem>
            <SelectItem value="Pending">শুধু অপেক্ষমাণ</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className={isMobile ? "space-y-1.5" : "min-w-[160px]"}>
        {isMobile && (
          <label className="text-xs font-bold text-foreground font-headline">সাজানোর ক্রম</label>
        )}
        <Select value={selectedSort} onValueChange={(val) => onSortChange(val ?? "All")}>
          <SelectTrigger className="w-full h-10 rounded-xl border-border/80 bg-background text-sm">
            <SelectValue placeholder="সব ক্রম" />
          </SelectTrigger>
          <SelectContent className="rounded-xl border-border/80">
            <SelectItem value="All">সব ক্রম</SelectItem>
            <SelectItem value="name_asc">নাম (A থেকে Z)</SelectItem>
            <SelectItem value="name_desc">নাম (Z থেকে A)</SelectItem>
            <SelectItem value="newest">নতুন যুক্ত</SelectItem>
            <SelectItem value="oldest">পুরনো যুক্ত</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </>
  )

  return (
    <DataTableFilterBar
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      searchPlaceholder="নাম, ইমেইল বা ফোন নম্বর দিয়ে খুঁজুন..."
      activeFilters={activeFilterChips}
      onResetAll={handleResetAll}
    >
      {renderSelectFilters(false)}
    </DataTableFilterBar>
  )
}
