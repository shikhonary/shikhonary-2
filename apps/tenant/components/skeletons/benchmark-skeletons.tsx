import React from "react"
import { cn } from "@workspace/ui/lib/utils"

interface PageHeaderSkeletonProps {
  actionCount?: number
  hasBackButton?: boolean
  hasBadge?: boolean
  className?: string
}

/**
 * Matches QuestionPaperPageHeader geometry across mobile and desktop viewports.
 */
export function PageHeaderSkeleton({
  actionCount = 1,
  hasBackButton = false,
  hasBadge = true,
  className,
}: PageHeaderSkeletonProps) {
  return (
    <header
      className={cn(
        "w-full min-w-0 flex flex-col md:flex-row md:items-center md:justify-between gap-2.5 md:gap-4 pb-3 border-b border-border/50 animate-pulse select-none",
        className
      )}
    >
      <div className="flex items-center gap-2.5 md:gap-3.5 min-w-0 max-w-full">
        {hasBackButton && (
          <div className="shrink-0 w-8.5 h-8.5 md:w-10 md:h-10 rounded-xl bg-slate-100 dark:bg-white/[0.06] border border-slate-200/70 dark:border-white/[0.08]" />
        )}
        <div className="shrink-0 w-9 h-9 md:w-12 md:h-12 rounded-xl md:rounded-2xl bg-indigo-50 dark:bg-primary/10 border border-indigo-100/80 dark:border-primary/20" />
        <div className="min-w-0 space-y-1.5 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="h-5 md:h-7 w-40 md:w-56 rounded-lg bg-slate-200/80 dark:bg-white/10" />
            {hasBadge && (
              <div className="h-5 w-20 md:w-24 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/50 dark:border-emerald-800/30" />
            )}
          </div>
          <div className="h-3 md:h-3.5 w-56 sm:w-80 max-w-full rounded bg-slate-100 dark:bg-white/[0.06]" />
        </div>
      </div>

      {actionCount > 0 && (
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {Array.from({ length: actionCount }).map((_, idx) => (
            <div
              key={idx}
              className={cn(
                "flex-1 md:flex-initial h-9 md:h-11 rounded-xl md:rounded-2xl",
                idx === actionCount - 1
                  ? "w-32 md:w-44 bg-indigo-200/60 dark:bg-primary/20"
                  : "w-28 md:w-36 bg-slate-100 dark:bg-white/[0.06] border border-slate-200/70 dark:border-white/[0.08]"
              )}
            />
          ))}
        </div>
      )}
    </header>
  )
}

interface KpiStatsSkeletonProps {
  count?: number
  className?: string
}

/**
 * Matches QuestionPaperStatsCards skeleton:
 * - Mobile (`sm:hidden`): compact 2-column horizontal icon+metric tiles
 * - Desktop (`hidden sm:grid`): detailed KPI cards with right icon box and bottom divider footer
 */
export function KpiStatsSkeleton({ count = 4, className }: KpiStatsSkeletonProps) {
  const desktopCols =
    count === 3 ? "hidden sm:grid grid-cols-1 sm:grid-cols-3 gap-4.5" : "hidden sm:grid grid-cols-2 lg:grid-cols-4 gap-4.5"

  return (
    <div className={className}>
      {/* Mobile Minimal Skeleton */}
      <div className="grid grid-cols-2 gap-2 sm:hidden">
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className="bg-card rounded-xl p-2.5 border border-slate-200/80 dark:border-white/[0.06] shadow-2xs flex items-center gap-2.5 animate-pulse select-none"
          >
            <div className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-white/10 shrink-0" />
            <div className="space-y-1.5 flex-1 min-w-0">
              <div className="h-2.5 w-14 bg-slate-200 dark:bg-white/10 rounded" />
              <div className="h-4 w-10 bg-slate-200 dark:bg-white/10 rounded" />
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Skeleton */}
      <div className={desktopCols}>
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className="bg-card rounded-2xl p-5 border border-slate-200/80 dark:border-white/[0.06] shadow-xs flex flex-col justify-between animate-pulse select-none"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <div className="h-3 w-20 bg-slate-200 dark:bg-white/10 rounded" />
                <div className="h-7 w-24 bg-slate-200 dark:bg-white/10 rounded-md" />
              </div>
              <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-white/10 shrink-0" />
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/[0.06]">
              <div className="h-3 w-32 bg-slate-200 dark:bg-white/10 rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

interface TabsStripSkeletonProps {
  count?: number
  className?: string
}

export function TabsStripSkeleton({ count = 2, className }: TabsStripSkeletonProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 border-b border-border/60 pb-2 md:pb-3 overflow-x-auto no-scrollbar animate-pulse select-none",
        className
      )}
    >
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className={cn(
            "h-8.5 md:h-10 rounded-lg md:rounded-xl flex items-center gap-2 px-3 md:px-4 shrink-0",
            i === 0
              ? "w-28 md:w-36 bg-indigo-100/80 dark:bg-primary/20 border border-indigo-200/60 dark:border-primary/30"
              : "w-24 md:w-32 bg-slate-100 dark:bg-white/[0.06]"
          )}
        />
      ))}
    </div>
  )
}

interface FilterToolbarSkeletonProps {
  selectCount?: number
  showViewToggle?: boolean
  className?: string
}

export function FilterToolbarSkeleton({
  selectCount = 3,
  showViewToggle = true,
  className,
}: FilterToolbarSkeletonProps) {
  return (
    <div className={cn("animate-pulse select-none", className)}>
      {/* Mobile Compact Filter Toolbar */}
      <div className="md:hidden bg-card rounded-xl border border-slate-200/80 dark:border-white/[0.06] p-2.5 shadow-2xs flex items-center gap-2">
        <div className="h-9 flex-1 rounded-xl bg-slate-100 dark:bg-white/[0.06]" />
        <div className="h-9 w-20 rounded-xl bg-slate-100 dark:bg-white/[0.06] shrink-0" />
        {showViewToggle && (
          <div className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-white/[0.06] shrink-0" />
        )}
      </div>

      {/* Desktop Filter Toolbar */}
      <div className="hidden md:flex items-center justify-between gap-3 bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.06] p-3.5 shadow-xs">
        <div className="h-10 flex-1 max-w-sm rounded-xl bg-slate-100 dark:bg-white/[0.06]" />
        <div className="flex items-center gap-2.5 shrink-0">
          {Array.from({ length: selectCount }).map((_, i) => (
            <div key={i} className="h-10 w-32 rounded-xl bg-slate-100 dark:bg-white/[0.06]" />
          ))}
          {showViewToggle && (
            <div className="h-10 w-20 rounded-xl bg-slate-100 dark:bg-white/[0.06]" />
          )}
        </div>
      </div>
    </div>
  )
}

export type BenchmarkCardVariant = "paper" | "question" | "plan" | "notification" | "subject"

interface CardGridSkeletonProps {
  count?: number
  variant?: BenchmarkCardVariant
  columnsClassName?: string
  className?: string
}

/**
 * Benchmark card skeletons tuned for both mobile (compact rounded-xl) and desktop (rounded-2xl).
 */
export function CardGridSkeleton({
  count = 6,
  variant = "paper",
  columnsClassName,
  className,
}: CardGridSkeletonProps) {
  const defaultColumns =
    variant === "notification"
      ? "grid-cols-1 gap-2.5"
      : variant === "plan"
      ? "grid-cols-1 md:grid-cols-3 gap-3.5 md:gap-6"
      : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-5"

  return (
    <div className={cn("grid", columnsClassName ?? defaultColumns, className)}>
      {Array.from({ length: count }).map((_, i) => {
        if (variant === "notification") {
          return (
            <div
              key={i}
              className="p-3.5 md:p-4 rounded-xl md:rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-card shadow-2xs flex items-start gap-3.5 animate-pulse select-none"
            >
              <div className="size-9 rounded-xl bg-indigo-50 dark:bg-primary/10 border border-indigo-100 dark:border-primary/20 shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="h-4 w-44 sm:w-64 bg-slate-200/80 dark:bg-white/10 rounded-md" />
                  <div className="h-3 w-16 bg-slate-100 dark:bg-white/[0.06] rounded shrink-0" />
                </div>
                <div className="h-3.5 w-full bg-slate-100 dark:bg-white/[0.06] rounded" />
                <div className="h-3.5 w-3/4 bg-slate-100 dark:bg-white/[0.04] rounded" />
              </div>
              <div className="size-8 rounded-lg bg-slate-100 dark:bg-white/[0.05] shrink-0 hidden sm:block" />
            </div>
          )
        }

        if (variant === "plan") {
          return (
            <div
              key={i}
              className="bg-card rounded-2xl md:rounded-3xl border border-slate-200/80 dark:border-white/[0.08] p-4 sm:p-6 shadow-xs flex flex-col justify-between overflow-hidden animate-pulse select-none space-y-4 md:space-y-5"
            >
              <div className="space-y-3 md:space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="h-5 md:h-6 w-28 bg-slate-200/80 dark:bg-white/10 rounded-md" />
                  <div className="h-5 w-16 bg-indigo-50 dark:bg-indigo-950/40 rounded-full border border-indigo-100 dark:border-indigo-800/30" />
                </div>
                <div className="h-8 md:h-10 w-32 bg-slate-200/80 dark:bg-white/10 rounded-lg" />
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="h-12 rounded-xl bg-slate-100 dark:bg-white/[0.05]" />
                  <div className="h-12 rounded-xl bg-slate-100 dark:bg-white/[0.05]" />
                </div>
                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-white/[0.06]">
                  {[1, 2, 3].map((j) => (
                    <div key={j} className="flex items-center gap-2">
                      <div className="w-3.5 h-3.5 rounded-full bg-emerald-500/20 shrink-0" />
                      <div className="h-3 w-4/5 bg-slate-100 dark:bg-white/[0.06] rounded" />
                    </div>
                  ))}
                </div>
              </div>
              <div className="h-10 md:h-11 w-full bg-indigo-200/60 dark:bg-primary/20 rounded-xl" />
            </div>
          )
        }

        if (variant === "question") {
          return (
            <div
              key={i}
              className="bg-card rounded-xl md:rounded-2xl border border-slate-200/80 dark:border-white/[0.08] shadow-xs flex flex-col justify-between overflow-hidden animate-pulse select-none"
            >
              <div className="p-3.5 sm:p-5 pb-3 space-y-3">
                {/* Header badges */}
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-white/[0.06]">
                  <div className="flex items-center gap-1.5">
                    <div className="h-5 w-8 bg-slate-200/80 dark:bg-white/10 rounded-md" />
                    <div className="h-5 w-24 bg-indigo-50 dark:bg-indigo-950/40 rounded-md border border-indigo-100 dark:border-indigo-800/30" />
                    <div className="h-5 w-16 bg-slate-100 dark:bg-white/[0.06] rounded-md" />
                  </div>
                </div>
                {/* Question stem */}
                <div className="space-y-2">
                  <div className="h-4 w-full bg-slate-200/80 dark:bg-white/10 rounded" />
                  <div className="h-4 w-4/5 bg-slate-100 dark:bg-white/[0.06] rounded" />
                </div>
                {/* Options grid */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  {[1, 2, 3, 4].map((j) => (
                    <div key={j} className="h-7 rounded-lg bg-slate-100 dark:bg-white/[0.05]" />
                  ))}
                </div>
                {/* Reference strip */}
                <div className="pt-2.5 border-t border-slate-100 dark:border-white/[0.05] flex items-center gap-2">
                  <div className="h-3 w-36 bg-slate-100 dark:bg-white/[0.05] rounded" />
                </div>
              </div>
              {/* Footer bar */}
              <div className="px-3.5 sm:px-4 py-2.5 bg-slate-50/80 dark:bg-white/[0.02] border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between">
                <div className="h-3.5 w-24 bg-slate-200/70 dark:bg-white/[0.06] rounded" />
                <div className="flex items-center gap-1.5">
                  <div className="h-7 w-7 sm:w-16 bg-slate-100 dark:bg-white/[0.06] rounded-lg" />
                  <div className="h-7 w-24 bg-indigo-200/60 dark:bg-primary/20 rounded-lg" />
                </div>
              </div>
            </div>
          )
        }

        if (variant === "subject") {
          return (
            <div
              key={i}
              className="bg-card rounded-xl md:rounded-2xl border border-slate-200/80 dark:border-white/[0.08] shadow-xs flex flex-col justify-between overflow-hidden animate-pulse select-none"
            >
              <div className="p-4 md:p-6 pb-3 md:pb-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-10 h-10 md:w-11 md:h-11 rounded-xl bg-indigo-50 dark:bg-primary/10 border border-indigo-100 dark:border-primary/20 shrink-0" />
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="h-5 w-32 bg-slate-200/80 dark:bg-white/10 rounded-md" />
                      <div className="h-3.5 w-20 bg-slate-100 dark:bg-white/[0.06] rounded" />
                    </div>
                  </div>
                  <div className="h-5 w-12 bg-indigo-50 dark:bg-indigo-950/40 rounded-full shrink-0" />
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <div className="h-6 w-20 bg-slate-100 dark:bg-white/[0.06] rounded-full" />
                  <div className="h-6 w-24 bg-slate-100 dark:bg-white/[0.06] rounded-full" />
                  <div className="h-6 w-16 bg-slate-100 dark:bg-white/[0.06] rounded-full" />
                </div>
              </div>
              <div className="px-4 md:px-5 py-2.5 md:py-3 bg-slate-50/60 dark:bg-white/[0.02] border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between">
                <div className="h-3.5 w-20 bg-slate-200/60 dark:bg-white/[0.05] rounded" />
                <div className="h-7 w-24 bg-indigo-200/60 dark:bg-primary/20 rounded-lg" />
              </div>
            </div>
          )
        }

        // Default: "paper" (Exact benchmark QuestionPaperCardGrid skeleton)
        return (
          <div
            key={i}
            className="bg-card rounded-xl md:rounded-2xl border border-slate-200/80 dark:border-white/[0.08] shadow-xs flex flex-col justify-between overflow-hidden animate-pulse select-none"
          >
            <div className="p-3.5 pb-2.5 md:p-6 md:pb-4 space-y-3 md:space-y-4">
              <div className="flex items-start justify-between gap-2.5 md:gap-3 mb-2 md:mb-3.5">
                <div className="flex items-start gap-2.5 md:gap-3 min-w-0 flex-1">
                  <div className="w-9 h-9 md:w-11 md:h-11 rounded-lg md:rounded-xl bg-indigo-50 dark:bg-primary/10 border border-indigo-100 dark:border-primary/20 shrink-0 mt-0.5" />
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="h-5 w-3/4 bg-slate-200/80 dark:bg-white/10 rounded-md" />
                    <div className="h-3.5 w-1/2 bg-slate-100 dark:bg-white/[0.06] rounded" />
                  </div>
                </div>
                <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-white/[0.06] shrink-0" />
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <div className="h-6 w-16 bg-indigo-50 dark:bg-indigo-950/40 rounded-lg border border-indigo-100 dark:border-indigo-800/30" />
                <div className="h-6 w-20 bg-slate-100 dark:bg-white/[0.06] rounded-lg" />
                <div className="h-6 w-16 bg-slate-100 dark:bg-white/[0.06] rounded-lg" />
              </div>

              <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-100 dark:border-white/[0.04]">
                <div className="h-5 w-16 bg-slate-100 dark:bg-white/[0.06] rounded-full" />
                <div className="h-3.5 w-20 bg-slate-100 dark:bg-white/[0.04] rounded" />
              </div>
            </div>

            <div className="px-3.5 md:px-5 py-2.5 md:py-3 bg-slate-50/60 dark:bg-white/[0.02] border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <div className="h-8 w-8 bg-slate-200/60 dark:bg-white/[0.04] rounded-lg" />
                <div className="h-8 w-16 bg-slate-200/60 dark:bg-white/[0.04] rounded-lg" />
              </div>
              <div className="h-8 w-24 bg-indigo-200/60 dark:bg-primary/20 rounded-lg" />
            </div>
          </div>
        )
      })}
    </div>
  )
}

interface DataTableSkeletonProps {
  rows?: number
  mobileVariant?: BenchmarkCardVariant
  className?: string
}

/**
 * Matches QuestionPaperDataTable loading state:
 * - Mobile (`md:hidden`): CardGridSkeleton
 * - Desktop (`hidden md:block`): Table header strip + structured row skeletons
 */
export function DataTableSkeleton({
  rows = 6,
  mobileVariant = "paper",
  className,
}: DataTableSkeletonProps) {
  return (
    <div className={className}>
      {/* Mobile View Skeleton: Card Grid */}
      <div className="md:hidden">
        <CardGridSkeleton count={rows} variant={mobileVariant} />
      </div>

      {/* Desktop View Skeleton: Table */}
      <div className="hidden md:block overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card shadow-xs">
        <div className="bg-slate-50/70 dark:bg-card/70 border-b border-slate-200/80 dark:border-white/[0.06] px-6 py-3.5 flex items-center justify-between">
          <div className="h-4 w-32 bg-slate-200/80 dark:bg-white/10 rounded animate-pulse" />
          <div className="h-4 w-20 bg-slate-200/60 dark:bg-white/[0.06] rounded animate-pulse" />
        </div>
        <div className="divide-y divide-slate-100 dark:divide-white/[0.04] p-2">
          {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="flex items-center justify-between gap-6 px-4 py-4 animate-pulse">
              <div className="flex items-center gap-3.5 min-w-0 flex-1">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-primary/10 border border-indigo-100 dark:border-primary/20 shrink-0" />
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="h-4 w-48 bg-slate-200/80 dark:bg-white/10 rounded" />
                  <div className="h-3 w-32 bg-slate-100 dark:bg-white/[0.06] rounded" />
                </div>
              </div>
              <div className="h-6 w-20 bg-indigo-50 dark:bg-indigo-950/40 rounded-lg border border-indigo-100 dark:border-indigo-800/30 shrink-0" />
              <div className="h-4 w-28 bg-slate-100 dark:bg-white/[0.06] rounded shrink-0 hidden lg:block" />
              <div className="h-6 w-20 bg-slate-100 dark:bg-white/[0.06] rounded-full shrink-0" />
              <div className="h-4 w-24 bg-slate-100 dark:bg-white/[0.06] rounded shrink-0 hidden xl:block" />
              <div className="flex items-center gap-2 shrink-0">
                <div className="h-8 w-24 bg-indigo-100/70 dark:bg-primary/20 rounded-xl" />
                <div className="h-8 w-8 bg-slate-100 dark:bg-white/[0.06] rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

interface TableRowsSkeletonProps {
  rows?: number
  columns?: number
}

/**
 * Drop-in <TableBody> row skeletons so inline desktop tables avoid plain "লোড হচ্ছে..." text rows.
 */
export function TableRowsSkeleton({ rows = 5, columns = 5 }: TableRowsSkeletonProps) {
  return (
    <>
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <tr
          key={rowIdx}
          className="border-b border-slate-100 dark:border-white/[0.04] animate-pulse"
        >
          <td className="py-4 px-6">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-primary/10 border border-indigo-100 dark:border-primary/20 shrink-0" />
              <div className="space-y-1.5">
                <div className="h-4 w-36 bg-slate-200/80 dark:bg-white/10 rounded" />
                <div className="h-3 w-24 bg-slate-100 dark:bg-white/[0.06] rounded" />
              </div>
            </div>
          </td>
          {Array.from({ length: Math.max(0, columns - 2) }).map((__, colIdx) => (
            <td key={colIdx} className="py-4 px-6">
              <div
                className={cn(
                  "h-5 rounded-lg mx-auto",
                  colIdx === 0
                    ? "w-24 bg-slate-100 dark:bg-white/[0.06]"
                    : "w-20 bg-slate-100 dark:bg-white/[0.05] rounded-full"
                )}
              />
            </td>
          ))}
          <td className="py-4 px-6 text-right">
            <div className="h-8 w-20 bg-slate-100 dark:bg-white/[0.06] rounded-lg ml-auto" />
          </td>
        </tr>
      ))}
    </>
  )
}

export function FormCardSkeleton({ fields = 6 }: { fields?: number }) {
  return (
    <div className="rounded-xl md:rounded-2xl bg-card border border-slate-200/80 dark:border-white/[0.08] p-4 sm:p-6 md:p-8 shadow-xs space-y-5 md:space-y-6 animate-pulse select-none">
      <div className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-white/[0.06]">
        <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-primary/10 border border-indigo-100 dark:border-primary/20 shrink-0" />
        <div className="space-y-1.5">
          <div className="h-5 w-40 bg-slate-200/80 dark:bg-white/10 rounded-md" />
          <div className="h-3 w-56 bg-slate-100 dark:bg-white/[0.06] rounded" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
        {Array.from({ length: fields }).map((_, i) => (
          <div key={i} className="space-y-2">
            <div className="h-3.5 w-24 bg-slate-200/70 dark:bg-white/[0.08] rounded" />
            <div className="h-10 md:h-11 w-full rounded-xl bg-slate-100/80 dark:bg-white/[0.04] border border-slate-200/60 dark:border-white/[0.06]" />
          </div>
        ))}
      </div>

      <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-white/[0.06]">
        <div className="h-9 md:h-10 w-24 rounded-xl bg-slate-100 dark:bg-white/[0.06]" />
        <div className="h-9 md:h-10 w-36 rounded-xl bg-indigo-200/60 dark:bg-primary/20" />
      </div>
    </div>
  )
}

export function WorkspaceBuilderSkeleton() {
  return (
    <div className="flex flex-col w-full h-full min-h-screen bg-background animate-pulse select-none">
      {/* Top Toolbar */}
      <div className="h-14 sm:h-16 border-b border-border/70 bg-card/95 px-3 sm:px-6 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-8.5 w-8.5 sm:h-9 sm:w-9 rounded-xl bg-slate-100 dark:bg-white/[0.06] shrink-0" />
          <div className="space-y-1.5">
            <div className="h-4.5 w-36 sm:w-52 bg-slate-200/80 dark:bg-white/10 rounded" />
            <div className="h-3 w-24 sm:w-36 bg-slate-100 dark:bg-white/[0.06] rounded" />
          </div>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="h-8.5 w-8.5 sm:w-24 rounded-xl bg-slate-100 dark:bg-white/[0.06]" />
          <div className="h-8.5 w-8.5 sm:w-24 rounded-xl bg-slate-100 dark:bg-white/[0.06]" />
          <div className="h-8.5 w-24 sm:w-32 rounded-xl bg-indigo-200/60 dark:bg-primary/20" />
        </div>
      </div>

      {/* Mobile Drawer Pill Strip */}
      <div className="lg:hidden px-3 py-2 border-b border-border/50 bg-card flex items-center gap-2 overflow-x-auto no-scrollbar">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-8 w-24 rounded-xl bg-slate-100 dark:bg-white/[0.06] shrink-0" />
        ))}
      </div>

      {/* Main Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Sidebar (Desktop) */}
        <aside className="hidden lg:flex w-72 border-r border-border/60 bg-card p-4 flex-col gap-3 shrink-0">
          <div className="h-9 w-full rounded-xl bg-slate-100 dark:bg-white/[0.06]" />
          <div className="space-y-2 pt-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-12 rounded-xl bg-slate-100/80 dark:bg-white/[0.04]" />
            ))}
          </div>
        </aside>

        {/* Center Paper Sheet Preview */}
        <main className="flex-1 p-3 sm:p-6 overflow-hidden flex justify-center">
          <div className="w-full max-w-3xl bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.08] shadow-xs p-4 sm:p-8 space-y-5 h-full">
            <div className="space-y-2 pb-4 border-b border-slate-100 dark:border-white/[0.06] flex flex-col items-center">
              <div className="h-6 w-48 sm:w-64 bg-slate-200/80 dark:bg-white/10 rounded" />
              <div className="h-4 w-36 sm:w-44 bg-slate-100 dark:bg-white/[0.06] rounded" />
            </div>
            <div className="space-y-4">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="rounded-xl border border-slate-100 dark:border-white/[0.05] p-3.5 space-y-2.5"
                >
                  <div className="h-4 w-full bg-slate-200/70 dark:bg-white/[0.08] rounded" />
                  <div className="h-4 w-3/4 bg-slate-100 dark:bg-white/[0.05] rounded" />
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div className="h-5 rounded bg-slate-100/70 dark:bg-white/[0.04]" />
                    <div className="h-5 rounded bg-slate-100/70 dark:bg-white/[0.04]" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </main>

        {/* Right Panel (Desktop) */}
        <aside className="hidden xl:flex w-72 border-l border-border/60 bg-card p-4 flex-col gap-3 shrink-0">
          <div className="h-8 w-36 rounded-lg bg-slate-200/80 dark:bg-white/10" />
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 rounded-xl bg-slate-100/80 dark:bg-white/[0.04]" />
          ))}
        </aside>
      </div>
    </div>
  )
}
