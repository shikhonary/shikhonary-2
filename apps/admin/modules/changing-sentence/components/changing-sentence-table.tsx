"use client"
import { QuestionBulkToolbar } from "@/components/shared/question-bulk-toolbar"

import { useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { DataTablePagination } from "@/components/shared/data-table-pagination"
import {
  QuestionCardHeader,
  QuestionCardFooter,
  QuestionCardActions,
} from "@/components/shared"
import { toBengaliDigits } from "@workspace/utils"
import { Trash2, Sparkles, Plus } from "lucide-react"

export interface ChangingSentenceItem {
  id: string
  content?: string | null
  options: string[]
  answers?: string[]
  reference: string[]
  difficulty: string
  popularityCount: number
  createdAt: Date | string
  updatedAt: Date | string
  subject: {
    id: string
    nameEn: string
    nameBn: string
    classSubjects?: {
      academicClass?: {
        id: string
        nameEn: string
        nameBn: string
      } | null
    }[]
  }
}

interface ChangingSentenceTableProps {
  items: ChangingSentenceItem[]
  isLoading: boolean
  isError: boolean
  onDelete: (id: string, contentSnippet: string) => void
  onBulkDelete: (selectedIds: string[]) => void
  onBulkToggleActive?: (selectedIds: string[], isActive: boolean) => Promise<void> | void
  isBulkUpdatingActive?: boolean
  currentPage: number
  itemsPerPage: number
  totalItems: number
  totalPages: number
  onPageChange: (page: number) => void
  onLimitChange?: (limit: number) => void
}

function RenderDirectiveHighlights({ text }: { text: string }) {
  if (!text) return null

  const parts = text.split(/(\([a-zA-Z\s\/-]+\))/g)

  return (
    <span>
      {parts.map((part, index) => {
        if (/^\([a-zA-Z\s\/-]+\)$/.test(part)) {
          return (
            <span
              key={index}
              className="inline-block px-1.5 py-0.5 mx-0.5 rounded font-bold font-mono text-xs bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20"
            >
              {part}
            </span>
          )
        }
        return <span key={index}>{part}</span>
      })}
    </span>
  )
}

export function ChangingSentenceTable({
  items,
  isLoading,
  isError,
  onDelete,
  onBulkDelete,
  onBulkToggleActive,
  isBulkUpdatingActive = false,
  currentPage,
  itemsPerPage,
  totalItems,
  onPageChange,
  onLimitChange,
}: ChangingSentenceTableProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const searchParams = useSearchParams()
  const queryString = searchParams?.toString()
  const buildEditHref = (id: string) =>
    queryString ? `/changing-sentences/${id}/edit?${queryString}` : `/changing-sentences/${id}/edit`

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(items.map((item) => item.id))
    } else {
      setSelectedIds([])
    }
  }

  const handleSelectOne = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedIds((prev) => [...prev, id])
    } else {
      setSelectedIds((prev) => prev.filter((item) => item !== id))
    }
  }

  const allSelected =
    items.length > 0 && items.every((item) => selectedIds.includes(item.id))

  const getDifficultyBadge = (difficulty: string) => {
    switch (difficulty) {
      case "EASY":
        return (
          <span className="px-2 py-0.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 rounded-lg text-[11px] font-bold border border-emerald-200/60 dark:border-emerald-800/40 font-body">
            সহজ (Easy)
          </span>
        )
      case "HARD":
        return (
          <span className="px-2 py-0.5 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 rounded-lg text-[11px] font-bold border border-rose-200/60 dark:border-rose-800/40 font-body">
            কঠিন (Hard)
          </span>
        )
      default:
        return (
          <span className="px-2 py-0.5 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 rounded-lg text-[11px] font-bold border border-amber-200/60 dark:border-amber-800/40 font-body">
            মাঝারি (Medium)
          </span>
        )
    }
  }

  return (
    <div className="w-full space-y-6">
      {!isLoading && !isError && items.length > 0 && (
        <QuestionBulkToolbar
          totalCount={items.length}
          selectedIds={selectedIds}
          allSelected={allSelected}
          onSelectAll={handleSelectAll}
          onBulkDelete={(ids) => {
            onBulkDelete(ids)
            setSelectedIds([])
          }}
          onBulkToggleActive={onBulkToggleActive ? async (ids, isActive) => { await onBulkToggleActive(ids, isActive); setSelectedIds([]); } : undefined}
          isBulkUpdatingActive={isBulkUpdatingActive}
        />
      )}

      {/* Loading Skeleton State */}
      {isLoading && (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.06] p-6 shadow-xs animate-pulse space-y-4"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-md bg-slate-200 dark:bg-white/10" />
                <div className="h-5 w-24 bg-slate-200 dark:bg-white/10 rounded-lg" />
                <div className="h-5 w-32 bg-slate-200 dark:bg-white/10 rounded-lg" />
              </div>
              <div className="h-20 w-full bg-slate-100 dark:bg-white/[0.04] rounded-xl border border-slate-200/60" />
            </div>
          ))}
        </div>
      )}

      {/* Error State */}
      {isError && !isLoading && (
        <div className="overflow-hidden rounded-2xl border border-red-200 dark:border-red-900/30 bg-red-50/20 dark:bg-red-950/10 shadow-xs p-12 text-center text-red-600 font-headline">
          <Sparkles className="h-10 w-10 mx-auto text-red-500 mb-3" />
          <p className="text-base font-bold">বাক্য রূপান্তর প্রশ্ন লোড করা সম্ভব হয়নি।</p>
          <p className="text-xs text-muted-foreground mt-1 font-body">
            অনুগ্রহ করে পৃষ্ঠাটি রিলোড দিন অথবা কিছুক্ষণ পর চেষ্টা করুন।
          </p>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !isError && items.length === 0 && (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card shadow-xs py-16 px-6 text-center select-none">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-primary/10 border border-indigo-100/80 dark:border-primary/20 text-indigo-600 dark:text-primary mx-auto flex items-center justify-center mb-4 shadow-sm shadow-indigo-100/50 dark:shadow-none">
            <Sparkles className="w-8 h-8 stroke-[1.8]" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-foreground font-headline">
            কোনো বাক্য রূপান্তর প্রশ্ন পাওয়া যায়নি
          </h3>
          <p className="mt-1.5 text-xs sm:text-sm text-slate-500 dark:text-muted-foreground max-w-md mx-auto font-body">
            ফিল্টার পরিবর্তন করে দেখুন অথবা প্রশ্ন ব্যাংকে নতুন বাক্য রূপান্তর প্রশ্ন যুক্ত করুন।
          </p>
          <div className="mt-6">
            <Button
              asChild
              className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold h-10 px-5 gap-2 shadow-sm shadow-indigo-200 dark:shadow-none transition-all font-headline cursor-pointer"
            >
              <Link href="/changing-sentences/create" prefetch={true}>
                <Plus className="w-4 h-4" />
                <span>নতুন বাক্য রূপান্তর যোগ করুন</span>
              </Link>
            </Button>
          </div>
        </div>
      )}

      {/* Populated Question Cards List */}
      {!isLoading && !isError && items.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:gap-6">
          {items.map((item, idx) => {
            const isSelected = selectedIds.includes(item.id)
            const globalIndex = (currentPage - 1) * itemsPerPage + idx + 1
            const displayPreview = item.content || item.options?.[0] || "Changing Sentence"
            const snippet =
              displayPreview.length > 80
                ? displayPreview.substring(0, 80) + "..."
                : displayPreview

            const classNames = item.subject?.classSubjects
              ?.map((cs) => cs.academicClass?.nameBn || cs.academicClass?.nameEn)
              .filter(Boolean)
            const className = classNames && classNames.length > 0 ? classNames.join(", ") : null

            return (
              <div
                key={item.id}
                className={cn(
                  "bg-card border rounded-2xl p-5 sm:p-6 transition-all duration-200 relative group shadow-xs hover:shadow-md",
                  isSelected
                    ? "border-indigo-600 ring-2 ring-indigo-500/20 bg-indigo-50/15"
                    : "border-slate-200/80 dark:border-white/[0.08] hover:border-indigo-300"
                )}
              >
                <div className="flex flex-col md:flex-row justify-between items-start gap-4 sm:gap-6">
                  {/* Selection Checkbox & Main Info */}
                  <div className="flex items-start gap-3 md:gap-4 flex-1 min-w-0 w-full relative md:static">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={(e) => handleSelectOne(item.id, e.target.checked)}
                      className="absolute top-[6px] left-0 md:relative md:top-0 md:left-0 md:mt-1 h-4 w-4 rounded-md border-slate-300 text-indigo-600 focus:ring-indigo-500/20 cursor-pointer shrink-0"
                    />

                    <div className="flex-1 space-y-4 min-w-0">
                      {/* Shared Header Badges Row */}
                      <QuestionCardHeader
                        globalIndex={globalIndex}
                        academicClassName={className}
                        subjectName={item.subject?.nameBn || item.subject?.nameEn}
                       />

                      {/* Prompt & Sentence Options */}
                      <div className="space-y-3">
                        {item.content && (
                          <Link
                            href={buildEditHref(item.id)}
                            prefetch={true}
                            className="block font-headline text-base sm:text-lg font-bold text-slate-900 dark:text-foreground leading-snug group-hover:text-indigo-600 transition-colors"
                          >
                            <RenderDirectiveHighlights text={item.content} />
                          </Link>
                        )}
                        {Array.isArray(item.options) && item.options.length > 0 && (
                          <div className="space-y-1.5 pl-3 border-l-2 border-indigo-400/50">
                            {item.options.map((opt, oIdx) => (
                              <div key={oIdx} className="text-xs sm:text-sm font-body text-slate-700 dark:text-slate-300 leading-relaxed">
                                <RenderDirectiveHighlights text={opt} />
                              </div>
                            ))}
                          </div>
                        )}

                        {Array.isArray(item.answers) && item.answers.length > 0 && (
                          <div className="rounded-xl border border-emerald-200/70 dark:border-emerald-800/40 bg-emerald-50/40 dark:bg-emerald-950/20 p-3 space-y-1.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block font-headline">
                              উত্তরসমূহ (Answers):
                            </span>
                            <div className="space-y-1">
                              {item.answers.map((ans, aIdx) => (
                                <div key={aIdx} className="text-xs sm:text-sm font-body text-emerald-800 dark:text-emerald-300 flex gap-1.5">
                                  <span className="font-bold shrink-0">({aIdx < 26 ? String.fromCharCode(97 + aIdx) : aIdx + 1})</span>
                                  <span>{ans}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Shared Footer */}
                      <QuestionCardFooter references={item.reference} />
                    </div>
                  </div>

                  {/* Actions Column */}
                  <QuestionCardActions
                    editHref={buildEditHref(item.id)}
                    onDelete={() => onDelete(item.id, snippet)}
                    editTitle="বাক্য রূপান্তর সম্পাদনা করুন"
                    deleteTitle="বাক্য রূপান্তর মুছুন"
                  />
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Pagination */}
      {!isLoading && !isError && totalItems > 0 && (
        <DataTablePagination
          page={currentPage}
          limit={itemsPerPage}
          totalItems={totalItems}
          entityName="টি প্রশ্ন"
          isLoading={isLoading}
          onPageChange={onPageChange}
          onLimitChange={onLimitChange}
          pageSizeOptions={[10, 20, 50, 100]}
        />
      )}
    </div>
  )
}
