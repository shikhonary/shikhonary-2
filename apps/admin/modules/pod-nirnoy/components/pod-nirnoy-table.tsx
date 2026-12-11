"use client"
import { QuestionBulkToolbar } from "@/components/shared/question-bulk-toolbar"

import { useState } from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import { Trash2, FileText, AlertCircle } from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"
import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { RenderMath } from "@workspace/ui/components/render-math"
import { DataTablePagination } from "@/components/shared/data-table-pagination"
import {
  QuestionCardHeader,
  QuestionCardFooter,
  QuestionCardActions,
} from "@/components/shared"

export interface PodNirnoyItem {
  id: string
  content?: string | null
  word?: string | null
  words: string[]
  reference: string[]
  source?: string | null
  session?: string | null
  difficulty: string
  popularityCount: number
  createdAt: Date | string
  updatedAt: Date | string
  subject?: {
    id: string
    nameEn: string
    nameBn: string
  } | null
  academicChapter?: {
    id: string
    nameEn: string
    nameBn: string
  } | null
}

interface PodNirnoyTableProps {
  items: PodNirnoyItem[]
  isLoading: boolean
  isError: boolean
  onDelete: (id: string, titleSnippet: string) => void
  onBulkDelete: (selectedIds: string[]) => void
  onBulkToggleActive?: (selectedIds: string[], isActive: boolean) => Promise<void> | void
  isBulkUpdatingActive?: boolean
  currentPage: number
  itemsPerPage: number
  totalItems: number
  onPageChange: (page: number) => void
  onLimitChange: (limit: number) => void
}

export function PodNirnoyTable({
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
}: PodNirnoyTableProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const searchParams = useSearchParams()

  const buildEditHref = (id: string) => {
    const qs = searchParams.toString()
    return qs ? `/pod-nirnoy/${id}/edit?${qs}` : `/pod-nirnoy/${id}/edit`
  }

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

  const isAllSelected = items.length > 0 && selectedIds.length === items.length

  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-card border border-border rounded-2xl p-6 space-y-4">
            <div className="flex justify-between items-center">
              <div className="flex gap-2">
                <Skeleton className="h-5 w-16 rounded-md" />
                <Skeleton className="h-5 w-24 rounded-md" />
                <Skeleton className="h-5 w-20 rounded-md" />
              </div>
              <Skeleton className="h-8 w-20 rounded-lg" />
            </div>
            <Skeleton className="h-16 w-full rounded-xl" />
          </div>
        ))}
      </div>
    )
  }

  if (isError) {
    return (
      <div className="bg-destructive/5 border border-destructive/20 rounded-2xl p-10 text-center space-y-3">
        <div className="p-3 bg-destructive/10 text-destructive rounded-full w-fit mx-auto">
          <AlertCircle className="size-8" />
        </div>
        <h3 className="text-lg font-bold text-destructive">তথ্য লোড করতে সমস্যা হয়েছে</h3>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">
          দুঃখিত, পদ নির্ণয়ের তালিকা লোড করা সম্ভব হয়নি। অনুগ্রহ করে পেজটি রিফ্রেশ করে আবার চেষ্টা করুন।
        </p>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="bg-card border border-border rounded-2xl p-12 text-center space-y-4">
        <div className="p-4 bg-muted text-muted-foreground rounded-full w-fit mx-auto">
          <FileText className="size-10 opacity-40" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-foreground">কোনো পদ নির্ণয় পাওয়া যায়নি</h3>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto">
            আপনার অনুসন্ধান বা ফিল্টার অনুযায়ী কোনো প্রশ্ন খুঁজে পাওয়া যায়নি। নতুন প্রশ্ন যোগ করুন অথবা ফিল্টার পরিবর্তন করুন।
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <QuestionBulkToolbar
        totalCount={items.length}
        selectedIds={selectedIds}
        allSelected={isAllSelected}
        onSelectAll={handleSelectAll}
        onBulkDelete={(ids) => {
          onBulkDelete(ids)
          setSelectedIds([])
        }}
          onBulkToggleActive={onBulkToggleActive ? async (ids, isActive) => { await onBulkToggleActive(ids, isActive); setSelectedIds([]); } : undefined}
          isBulkUpdatingActive={isBulkUpdatingActive}
      />

      {/* Cards List */}
      <div className="space-y-4">
        {items.map((item, idx) => {
          const globalIndex = (currentPage - 1) * itemsPerPage + idx + 1
          const isSelected = selectedIds.includes(item.id)
          const snippet = item.content || item.word || item.words?.join(", ") || "Pod Nirnoy"

          return (
            <div
              key={item.id}
              className={cn(
                "bg-card border rounded-2xl p-5 sm:p-6 transition-all hover:border-primary/40 hover:shadow-md relative group",
                isSelected ? "border-primary ring-2 ring-primary/15 bg-primary/5" : "border-border"
              )}
            >
              <div className="flex flex-col md:flex-row justify-between items-start gap-5">
                <div className="flex items-start gap-3 md:gap-4 flex-1 min-w-0 w-full relative md:static">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={(e) => handleSelectOne(item.id, e.target.checked)}
                    className="absolute top-[6px] left-0 md:relative md:top-0 md:left-0 md:mt-1 h-4 w-4 rounded-md border-slate-300 text-indigo-600 focus:ring-indigo-500/20 cursor-pointer shrink-0"
                  />

                  <div className="flex-1 space-y-4 min-w-0">
                    {/* Header Row */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pl-7 md:pl-0">
                      <QuestionCardHeader
                        globalIndex={globalIndex}
                        academicClassName={(item as any).subject?.classSubjects?.[0]?.academicClass?.nameBn || (item as any).subject?.classSubjects?.[0]?.academicClass?.nameEn || ""}
                        subjectName={item.subject?.nameBn || item.subject?.nameEn}
                        chapterName={item.academicChapter?.nameBn || item.academicChapter?.nameEn}
                       />
                    </div>

                    {/* Content / Target Word */}
                    <div className="pl-7 md:pl-0 space-y-3">
                      {item.content ? (
                        <Link
                          href={buildEditHref(item.id)}
                          prefetch={true}
                          className="block font-headline text-base sm:text-lg font-bold text-slate-900 dark:text-foreground leading-snug whitespace-pre-wrap group-hover:text-indigo-600 transition-colors"
                        >
                          <RenderMath text={item.content.replace(/\\n/g, "\n")} isMath={true} />
                        </Link>
                      ) : item.word ? (
                        <Link
                          href={buildEditHref(item.id)}
                          prefetch={true}
                          className="block font-headline text-base sm:text-lg font-bold text-slate-900 dark:text-foreground leading-snug group-hover:text-indigo-600 transition-colors"
                        >
                          {item.word}
                        </Link>
                      ) : null}

                      {Array.isArray(item.words) && item.words.length > 0 && (
                        <div className="space-y-1.5">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground font-headline">
                            নির্দিষ্ট পদসমূহ (Target Words):
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            {item.words.map((word, wIdx) => (
                              <span
                                key={wIdx}
                                className="px-3 py-1 bg-amber-500/10 text-amber-800 dark:text-amber-300 border border-amber-500/30 rounded-lg text-xs font-bold font-body"
                              >
                                {word}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Footer Meta */}
                    <div className="pl-7 md:pl-0">
                      <QuestionCardFooter
                        source={item.source}
                        session={item.session}
                        references={item.reference}
                      />
                    </div>
                  </div>
                </div>

                {/* Actions Column */}
                <QuestionCardActions
                  editHref={buildEditHref(item.id)}
                  onDelete={() => onDelete(item.id, snippet)}
                  editTitle="Edit Pod Nirnoy"
                  deleteTitle="Delete Pod Nirnoy"
                />
              </div>
            </div>
          )
        })}
      </div>

      {/* Pagination */}
      <DataTablePagination
        page={currentPage}
        limit={itemsPerPage}
        totalItems={totalItems}
        onPageChange={onPageChange}
        onLimitChange={onLimitChange}
        pageSizeOptions={[10, 20, 50, 100]}
        entityName="টি প্রশ্ন"
        isLoading={isLoading}
      />
    </div>
  )
}
