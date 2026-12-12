"use client"

import { useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { QuestionBulkToolbar } from "@/components/shared/question-bulk-toolbar"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { DataTablePagination } from "@/components/shared/data-table-pagination"
import {
  QuestionCardHeader,
  QuestionCardFooter,
  QuestionCardActions,
} from "@/components/shared"
import { BookOpen, Plus } from "lucide-react"

export interface StoryItem {
  id: string
  title?: string | null
  preview: string
  reference: string[]
  source?: string | null
  session?: string | null
  difficulty: string
  popularityCount: number
  isActive?: boolean
  createdAt: Date | string
  updatedAt: Date | string
  subject?: {
    id: string
    nameEn: string
    nameBn?: string
    classSubjects?: {
      academicClass?: {
        id: string
        nameEn: string
        nameBn?: string
      } | null
    }[]
  } | null
  chapter?: {
    id: string
    nameEn: string
    nameBn?: string
  } | null
  academicChapter?: {
    id: string
    nameEn: string
    nameBn?: string
  } | null
}

interface StoryTableProps {
  items: StoryItem[]
  isLoading: boolean
  isError: boolean
  onDelete: (id: string, snippet: string) => void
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

export function StoryTable({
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
}: StoryTableProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const searchParams = useSearchParams()
  const queryString = searchParams?.toString()
  const buildEditHref = (id: string) =>
    queryString ? `/stories/${id}/edit?${queryString}` : `/stories/${id}/edit`

  const handleSelectAll = (checked: boolean) => {
    setSelectedIds(checked ? items.map((item) => item.id) : [])
  }

  const handleSelectOne = (id: string, checked: boolean) => {
    setSelectedIds((prev) =>
      checked ? [...prev, id] : prev.filter((item) => item !== id)
    )
  }

  const allSelected =
    items.length > 0 && items.every((item) => selectedIds.includes(item.id))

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
          onBulkToggleActive={
            onBulkToggleActive
              ? async (ids, isActive) => {
                  await onBulkToggleActive(ids, isActive)
                  setSelectedIds([])
                }
              : undefined
          }
          isBulkUpdatingActive={isBulkUpdatingActive}
        />
      )}

      {isLoading && (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.06] p-6 shadow-xs animate-pulse space-y-4"
            >
              <div className="h-5 w-40 bg-slate-200 dark:bg-white/10 rounded-lg" />
              <div className="h-14 w-full bg-slate-100 dark:bg-white/[0.04] rounded-xl" />
            </div>
          ))}
        </div>
      )}

      {isError && !isLoading && (
        <div className="overflow-hidden rounded-2xl border border-red-200 dark:border-red-900/30 bg-red-50/20 p-12 text-center text-red-600 font-headline">
          <BookOpen className="h-10 w-10 mx-auto text-red-500 mb-3" />
          <p className="text-base font-bold">গল্পের তালিকা লোড করা সম্ভব হয়নি।</p>
        </div>
      )}

      {!isLoading && !isError && items.length === 0 && (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card shadow-xs py-16 px-6 text-center select-none">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-800/40 text-amber-600 dark:text-amber-400 mx-auto flex items-center justify-center mb-4">
            <BookOpen className="w-8 h-8 stroke-[1.8]" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-foreground font-headline">
            কোনো গল্প পাওয়া যায়নি
          </h3>
          <p className="mt-1.5 text-xs sm:text-sm text-slate-500 dark:text-muted-foreground max-w-md mx-auto font-body">
            ফিল্টার পরিবর্তন করে দেখুন অথবা নতুন গল্প (Completing Story) যুক্ত করুন।
          </p>
          <div className="mt-6">
            <Button
              asChild
              className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold h-10 px-5 gap-2"
            >
              <Link href="/stories/create" prefetch={true}>
                <Plus className="w-4 h-4" />
                <span>নতুন গল্প যোগ করুন</span>
              </Link>
            </Button>
          </div>
        </div>
      )}

      {!isLoading && !isError && items.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:gap-6">
          {items.map((item, idx) => {
            const isSelected = selectedIds.includes(item.id)
            const globalIndex = (currentPage - 1) * itemsPerPage + idx + 1
            const displayLabel = item.title || item.preview
            const snippet =
              displayLabel.length > 80
                ? displayLabel.substring(0, 80) + "..."
                : displayLabel

            const classNames = item.subject?.classSubjects
              ?.map((cs) => cs.academicClass?.nameBn || cs.academicClass?.nameEn)
              .filter(Boolean)
            const className = classNames && classNames.length > 0 ? classNames.join(", ") : null
            const chap = item.chapter || item.academicChapter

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
                  <div className="flex items-start gap-3 md:gap-4 flex-1 min-w-0 w-full relative md:static">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={(e) => handleSelectOne(item.id, e.target.checked)}
                      className="absolute top-[6px] left-0 md:relative md:top-0 md:left-0 md:mt-1 h-4 w-4 rounded-md border-slate-300 text-indigo-600 focus:ring-indigo-500/20 cursor-pointer shrink-0"
                    />

                    <div className="flex-1 space-y-3 min-w-0">
                      <QuestionCardHeader
                        globalIndex={globalIndex}
                        academicClassName={className}
                        subjectName={item.subject?.nameBn || item.subject?.nameEn}
                        chapterName={chap?.nameBn || chap?.nameEn}
                      >
                        {item.isActive === false && (
                          <span className="px-2 py-0.5 bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 rounded-lg text-[11px] font-bold font-body">
                            ইনঅ্যাক্টিভ
                          </span>
                        )}
                      </QuestionCardHeader>

                      <Link
                        href={buildEditHref(item.id)}
                        prefetch={true}
                        className="block space-y-2 group-hover:text-indigo-600 transition-colors"
                      >
                        {item.title && (
                          <h3 className="font-headline text-base sm:text-lg font-bold text-slate-900 dark:text-foreground">
                            {item.title}
                          </h3>
                        )}
                        <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                          {item.preview}
                        </p>
                      </Link>

                      <QuestionCardFooter
                        source={item.source}
                        session={item.session}
                        references={item.reference}
                      />
                    </div>
                  </div>

                  <QuestionCardActions
                    editHref={buildEditHref(item.id)}
                    onDelete={() => onDelete(item.id, snippet)}
                    editTitle="গল্প সম্পাদনা করুন"
                    deleteTitle="গল্প মুছুন"
                  />
                </div>
              </div>
            )
          })}
        </div>
      )}

      {!isLoading && !isError && totalItems > 0 && (
        <DataTablePagination
          page={currentPage}
          limit={itemsPerPage}
          totalItems={totalItems}
          entityName="টি গল্প"
          isLoading={isLoading}
          onPageChange={onPageChange}
          onLimitChange={onLimitChange}
          pageSizeOptions={[10, 20, 50, 100]}
        />
      )}
    </div>
  )
}
