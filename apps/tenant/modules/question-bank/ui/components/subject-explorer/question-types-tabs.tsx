"use client"

import React, { useRef, useEffect } from "react"
import { ChevronLeft, ChevronRight, Bookmark } from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"
import { toBengaliDigits } from "@/modules/subscription-plan/utils"
import type { QuestionTypeSummary } from "../../../types"

interface QuestionTypesTabsProps {
  questionTypes: QuestionTypeSummary[]
  activeCategory: string
  onSelectCategory: (code: string) => void
  totalQuestions: number
  bookmarkedCount?: number
  isBookmarkedOnly?: boolean
  onToggleBookmarkedOnly?: () => void
  isLoading?: boolean
  className?: string
}

export const QuestionTypesTabs: React.FC<QuestionTypesTabsProps> = ({
  questionTypes,
  activeCategory,
  onSelectCategory,
  totalQuestions,
  bookmarkedCount = 0,
  isBookmarkedOnly = false,
  onToggleBookmarkedOnly,
  isLoading,
  className,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = scrollContainerRef.current
    if (!el) return
    const handleWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault()
        el.scrollLeft += e.deltaY
      }
    }
    el.addEventListener("wheel", handleWheel, { passive: false })
    return () => el.removeEventListener("wheel", handleWheel)
  }, [])

  const scrollBy = (dir: "left" | "right") => {
    scrollContainerRef.current?.scrollBy({
      left: dir === "left" ? -240 : 240,
      behavior: "smooth",
    })
  }

  if (isLoading) {
    return (
      <div className="px-4 py-3 flex items-center gap-2 overflow-hidden">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="h-8 w-24 rounded-lg bg-muted animate-pulse shrink-0"
          />
        ))}
      </div>
    )
  }

  return (
    <div
      className={cn(
        "px-4 py-2.5 bg-muted/20 flex items-center justify-between gap-2 min-w-0",
        className
      )}
    >
      <div className="flex items-center gap-1 min-w-0 flex-1">
        <button
          type="button"
          onClick={() => scrollBy("left")}
          className="size-7 rounded-lg hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
          aria-label="বামে স্ক্রল করুন"
        >
          <ChevronLeft className="size-4" />
        </button>

        <div
          ref={scrollContainerRef}
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0 flex-1"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === "ALL" && !isBookmarkedOnly}
            onClick={() => {
              if (isBookmarkedOnly && onToggleBookmarkedOnly) {
                onToggleBookmarkedOnly()
              }
              onSelectCategory("ALL")
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeCategory === "ALL" && !isBookmarkedOnly
                ? "bg-card text-foreground border border-border/70 shadow-2xs"
                : "text-muted-foreground hover:text-foreground border border-transparent"
            }`}
          >
            <span>সকল প্রশ্ন</span>
            <span className="tabular-nums text-primary">
              ({toBengaliDigits(totalQuestions)})
            </span>
          </button>

          {questionTypes.map((qt) => {
            const isActive =
              activeCategory === qt.code && !isBookmarkedOnly
            return (
              <button
                key={qt.code}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  if (isBookmarkedOnly && onToggleBookmarkedOnly) {
                    onToggleBookmarkedOnly()
                  }
                  onSelectCategory(qt.code)
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? "bg-card text-foreground border border-border/70 shadow-2xs"
                    : "text-muted-foreground hover:text-foreground border border-transparent"
                }`}
              >
                <span>{qt.nameBn}</span>
                <span className="tabular-nums text-muted-foreground">
                  ({toBengaliDigits(qt.count)})
                </span>
              </button>
            )
          })}
        </div>

        <button
          type="button"
          onClick={() => scrollBy("right")}
          className="size-7 rounded-lg hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
          aria-label="ডানে স্ক্রল করুন"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>

      {onToggleBookmarkedOnly && (
        <button
          type="button"
          onClick={onToggleBookmarkedOnly}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
            isBookmarkedOnly
              ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30"
              : "bg-card text-muted-foreground hover:text-foreground border-border/70"
          }`}
        >
          <Bookmark
            className={`size-3.5 ${isBookmarkedOnly ? "fill-current" : ""}`}
          />
          <span>বুকমার্ক</span>
          <span className="tabular-nums">
            ({toBengaliDigits(bookmarkedCount)})
          </span>
        </button>
      )}
    </div>
  )
}
