"use client"

import React from "react"
import { Bookmark, BookOpen, Tag, Flag } from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"

export interface QuestionCardFooterProps {
  source?: string | null
  reference?: string | string[] | null
  isBookmarked?: boolean
  onToggleBookmark?: (e: React.MouseEvent) => void
  onReport?: (e: React.MouseEvent) => void
  bookmarkText?: string
  bookmarkedText?: string
  leftContent?: React.ReactNode
  rightContent?: React.ReactNode
  className?: string
}

export const QuestionCardFooter: React.FC<QuestionCardFooterProps> = ({
  source,
  reference,
  isBookmarked = false,
  onToggleBookmark,
  onReport,
  bookmarkText = "বুকমার্কে যোগ করুন",
  bookmarkedText = "বুকমার্কে সংরক্ষিত",
  leftContent,
  rightContent,
  className,
}) => {
  const refList = Array.isArray(reference)
    ? reference.filter(Boolean)
    : reference
    ? [reference]
    : []
  const displayLabel =
    source !== undefined
      ? source || "শিখনারী প্রশ্নভাণ্ডার"
      : refList.length > 0
      ? refList.join(", ")
      : "শিখনারী প্রশ্নভাণ্ডার"
  const LeftIcon = source !== undefined ? BookOpen : Tag

  return (
    <div
      className={cn(
        "px-4 py-2.5 bg-muted/20 border-t border-border/60 flex items-center justify-between text-xs mt-auto relative z-10",
        className
      )}
    >
      {/* Left Side: Source or Custom Left Content */}
      <div className="flex items-center gap-1.5 min-w-0 pr-2">
        {leftContent ? (
          leftContent
        ) : (
          <span
            className="text-xs text-muted-foreground flex items-center gap-1.5 truncate max-w-[150px] sm:max-w-[220px]"
            title={displayLabel}
          >
            <LeftIcon className="size-3.5 shrink-0 text-muted-foreground/70" />
            <span className="truncate">{displayLabel}</span>
          </span>
        )}
      </div>

      {/* Right Side: Report and Bookmark buttons */}
      <div className="flex items-center gap-1.5 shrink-0">
        {rightContent ? (
          rightContent
        ) : (
          <>
            {onReport && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onReport(e)
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                title="প্রশ্নে ত্রুটি রিপোর্ট করুন"
              >
                <Flag className="size-3.5" />
                <span className="hidden sm:inline">রিপোর্ট</span>
              </button>
            )}

            {onToggleBookmark && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onToggleBookmark(e)
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer border",
                  isBookmarked
                    ? "bg-amber-500/15 border-amber-500/30 text-amber-700 dark:text-amber-300"
                    : "bg-card border-border/70 text-foreground hover:border-amber-500/40 hover:text-amber-600 dark:hover:text-amber-400"
                )}
                title={isBookmarked ? "বুকমার্ক ডিলিট করুন" : "বুকমার্কে সংরক্ষণ করুন"}
              >
                <Bookmark
                  className={cn(
                    "size-3.5",
                    isBookmarked ? "fill-current" : "text-muted-foreground"
                  )}
                />
                <span>{isBookmarked ? bookmarkedText : bookmarkText}</span>
              </button>
            )}
          </>
        )}
      </div>
    </div>
  )
}
