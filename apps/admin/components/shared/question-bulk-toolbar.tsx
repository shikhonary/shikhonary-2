"use client"

import * as React from "react"
import { Button } from "@workspace/ui/components/button"
import { toBengaliDigits } from "@workspace/utils"
import { AlertCircle, BookOpen, CheckCircle2, Loader2, Trash2 } from "lucide-react"

export interface QuestionBulkToolbarProps {
  totalCount: number
  selectedIds: string[]
  allSelected: boolean
  onSelectAll: (checked: boolean) => void
  onBulkDelete: (selectedIds: string[]) => void
  onBulkToggleActive?: (selectedIds: string[], isActive: boolean) => Promise<void> | void
  isBulkUpdatingActive?: boolean
  onBulkChangeSource?: (selectedIds: string[]) => void
  isBulkUpdatingSource?: boolean
  selectAllLabel?: string
  deleteLabel?: string
  activateLabel?: string
  deactivateLabel?: string
  changeSourceLabel?: string
}

/**
 * Shared selection and bulk-action toolbar for question bank lists (MCQ, CQ, CS, SA).
 */
export function QuestionBulkToolbar({
  totalCount,
  selectedIds,
  allSelected,
  onSelectAll,
  onBulkDelete,
  onBulkToggleActive,
  isBulkUpdatingActive = false,
  onBulkChangeSource,
  isBulkUpdatingSource = false,
  selectAllLabel,
  deleteLabel = "নির্বাচিতগুলো মুছুন",
  activateLabel = "অ্যাক্টিভ করুন",
  deactivateLabel = "ইনঅ্যাক্টিভ করুন",
  changeSourceLabel = "উৎস পরিবর্তন",
}: QuestionBulkToolbarProps) {
  const [pendingState, setPendingState] = React.useState<boolean | null>(null)

  const isUpdating = isBulkUpdatingActive || isBulkUpdatingSource || pendingState !== null

  const handleToggleActive = async (isActive: boolean) => {
    if (!onBulkToggleActive || selectedIds.length === 0 || isUpdating) return
    setPendingState(isActive)
    try {
      await onBulkToggleActive(selectedIds, isActive)
    } finally {
      setPendingState(null)
    }
  }

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card p-3 sm:p-4 shadow-xs">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={(e) => onSelectAll(e.target.checked)}
            className="h-4 w-4 rounded-md border-slate-300 text-indigo-600 focus:ring-indigo-500/20 cursor-pointer"
          />
          <span className="text-xs font-bold text-foreground font-headline">
            {selectAllLabel ?? `সবগুলো নির্বাচন করুন (${toBengaliDigits(totalCount)}টি)`}
          </span>
        </label>

        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 sm:pl-3 sm:border-l border-slate-200 dark:border-white/[0.08]">
            <span className="text-xs font-semibold text-indigo-600 dark:text-primary font-body">
              {toBengaliDigits(selectedIds.length)}টি নির্বাচিত
            </span>

            {onBulkToggleActive && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isUpdating}
                  onClick={() => handleToggleActive(true)}
                  className="h-8 px-3 rounded-xl text-xs font-bold gap-1.5 cursor-pointer shadow-xs border-emerald-200 dark:border-emerald-800/50 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400"
                >
                  {pendingState === true ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  <span>{activateLabel}</span>
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isUpdating}
                  onClick={() => handleToggleActive(false)}
                  className="h-8 px-3 rounded-xl text-xs font-bold gap-1.5 cursor-pointer shadow-xs border-amber-200 dark:border-amber-800/50 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-950/60 text-amber-700 dark:text-amber-400"
                >
                  {pendingState === false ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5" />
                  )}
                  <span>{deactivateLabel}</span>
                </Button>
              </>
            )}

            {onBulkChangeSource && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isUpdating}
                onClick={() => onBulkChangeSource(selectedIds)}
                className="h-8 px-3 rounded-xl text-xs font-bold gap-1.5 cursor-pointer shadow-xs border-indigo-200 dark:border-indigo-800/50 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400"
              >
                {isBulkUpdatingSource ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <BookOpen className="w-3.5 h-3.5" />
                )}
                <span>{changeSourceLabel}</span>
              </Button>
            )}

            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={isUpdating}
              onClick={() => onBulkDelete(selectedIds)}
              className="h-8 px-3 rounded-xl text-xs font-bold gap-1.5 cursor-pointer shadow-xs"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{deleteLabel}</span>
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
