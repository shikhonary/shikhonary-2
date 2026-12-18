"use client"

import React from "react"
import { cn } from "@workspace/ui/lib/utils"
import { toBengaliDigits } from "@workspace/utils"

export interface QuestionCardHeaderProps {
  index?: number | null
  chapterName?: string | null
  typeLabel?: string | null
  rightContent?: React.ReactNode
  extraBadges?: React.ReactNode
  className?: string
}

export const QuestionCardHeader: React.FC<QuestionCardHeaderProps> = ({
  index,
  chapterName,
  typeLabel,
  rightContent,
  extraBadges,
  className,
}) => {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-2.5 pb-2.5 border-b border-border/40 select-none",
        className
      )}
    >
      {/* Left Side: Index & Chapter & Type */}
      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
        {index !== undefined && index !== null && (
          <span className="px-2 py-0.5 bg-muted/70 text-muted-foreground text-xs font-semibold tabular-nums rounded-md border border-border/60">
            #{toBengaliDigits(index)}
          </span>
        )}

        {chapterName && (
          <span
            className="px-2.5 py-0.5 bg-primary/10 text-primary border border-primary/25 rounded-md text-xs font-semibold truncate max-w-[160px] sm:max-w-[240px]"
            title={chapterName}
          >
            {chapterName}
          </span>
        )}

        {typeLabel && (
          <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-muted/60 text-muted-foreground border border-border/60">
            {typeLabel}
          </span>
        )}

        {extraBadges}
      </div>

      {/* Right Side: Optional Right Content */}
      {rightContent && (
        <div className="flex items-center gap-1.5 shrink-0">
          {rightContent}
        </div>
      )}
    </div>
  )
}
