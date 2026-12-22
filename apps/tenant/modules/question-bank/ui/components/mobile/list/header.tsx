"use client"

import React from "react"
import { Search, SlidersHorizontal, X } from "lucide-react"
import { Input } from "@workspace/ui/components/input"
import { toBengaliDigits } from "@/modules/subscription-plan/utils"

interface MobileHeaderProps {
  search: string
  onSearchChange: (val: string) => void
  onOpenFilterSheet: () => void
  activeFiltersCount: number
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({
  search,
  onSearchChange,
  onOpenFilterSheet,
  activeFiltersCount,
}) => {
  return (
    <header className="sticky top-0 bg-background/95 backdrop-blur-md z-40 border-b border-border/60 px-4 py-3 flex flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold font-headline text-foreground">
          প্রশ্ন ব্যাংক
        </h1>
        <button
          type="button"
          onClick={onOpenFilterSheet}
          className={`h-9.5 px-3 rounded-xl border inline-flex items-center gap-1.5 text-xs font-bold font-solaiman tracking-normal transition-colors shrink-0 cursor-pointer ${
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
      </div>

      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="প্রশ্ন বা উদ্দীপক খুঁজুন..."
          className="pl-9 pr-8 h-10 rounded-xl text-xs font-solaiman bg-card border-border/70 text-foreground focus:border-primary/40"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </header>
  )
}
