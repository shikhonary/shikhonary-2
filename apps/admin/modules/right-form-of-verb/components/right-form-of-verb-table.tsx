"use client"
import { QuestionBulkToolbar } from "@/components/shared/question-bulk-toolbar"

import { useState } from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import { Trash2, Sparkles, AlertCircle } from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"
import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { DataTablePagination } from "@/components/shared/data-table-pagination"
import {
  QuestionCardHeader,
  QuestionCardFooter,
  QuestionCardActions,
} from "@/components/shared"

export interface RightFormOfVerbItem {
  id: string
  content: string
  words?: string[]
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
  }
  chapter?: {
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

function RenderContentWithBracketHighlights({ text }: { text: string }) {
  if (!text) return null

  const parts = text.split(/(\([a-zA-Z]\)\s*_{2,}|\([a-zA-Z\s\/]+\)|_{2,})/g)

  return (
    <span>
      {parts.map((part, index) => {
        if (/^\([a-zA-Z]\)\s*_{2,}$/.test(part) || /^_{2,}$/.test(part)) {
          return (
            <span
              key={index}
              className="inline-flex items-center px-1.5 py-0.5 mx-0.5 rounded font-mono font-bold text-xs text-indigo-700 dark:text-indigo-300 bg-indigo-500/10 border border-indigo-500/20"
            >
              {part}
            </span>
          )
        }
        if (/^\([a-zA-Z\s\/]+\)$/.test(part)) {
          return (
            <span
              key={index}
              className="inline-block px-1.5 py-0.5 mx-0.5 rounded font-bold font-mono text-xs bg-amber-500/10 text-amber-900 dark:text-amber-300 border border-amber-500/20"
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

interface RightFormOfVerbTableProps {
  items: RightFormOfVerbItem[]
  isLoading: boolean
  isError: boolean
  onDelete: (id: string, contentSnippet: string) => void
  onBulkDelete: (selectedIds: string[]) => void
  onBulkToggleActive?: (selectedIds: string[], isActive: boolean) => Promise<void> | void
  isBulkUpdatingActive?: boolean
  currentPage: number
  itemsPerPage: number
  totalItems: number
  onPageChange: (page: number) => void
  onLimitChange: (limit: number) => void
}

export function RightFormOfVerbTable({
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
}: RightFormOfVerbTableProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const searchParams = useSearchParams()

  const buildEditHref = (id: string) => {
    const qs = searchParams.toString()
    return qs ? `/right-form-of-verbs/${id}/edit?${qs}` : `/right-form-of-verbs/${id}/edit`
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
          দুঃখিত, Right Form of Verbs তালিকা লোড করা সম্ভব হয়নি। অনুগ্রহ করে পেজটি রিফ্রেশ করে আবার চেষ্টা করুন।
        </p>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="bg-card border border-border rounded-2xl p-12 text-center space-y-4">
        <div className="p-4 bg-muted text-muted-foreground rounded-full w-fit mx-auto">
          <Sparkles className="size-10 opacity-40" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-foreground">কোনো প্রশ্ন পাওয়া যায়নি</h3>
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
          const chapterName =
            item.chapter?.nameBn ||
            item.chapter?.nameEn ||
            item.academicChapter?.nameBn ||
            item.academicChapter?.nameEn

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
                        chapterName={chapterName}
                       />
                    </div>

                    {Array.isArray(item.words) && item.words.length > 0 && (
                      <div className="rounded-xl border border-indigo-200/60 dark:border-indigo-800/40 bg-indigo-50/40 dark:bg-indigo-950/20 p-3 ml-7 md:ml-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 block mb-1.5 font-headline">
                          শব্দ বক্স (Words in the Box):
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {item.words.map((word, wIdx) => (
                            <span
                              key={wIdx}
                              className="px-2.5 py-0.5 rounded-lg bg-card text-xs font-semibold text-foreground border border-slate-200/80 dark:border-white/[0.08] shadow-2xs"
                            >
                              {word}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Content with Bracket Highlights */}
                    <Link
                      href={buildEditHref(item.id)}
                      prefetch={true}
                      className="block font-headline text-base sm:text-lg font-bold text-slate-900 dark:text-foreground leading-snug whitespace-pre-wrap group-hover:text-indigo-600 transition-colors pl-7 md:pl-0"
                    >
                      <RenderContentWithBracketHighlights text={item.content} />
                    </Link>

                    {Array.isArray(item.answers) && item.answers.length > 0 && (
                      <div className="rounded-xl border border-emerald-200/70 dark:border-emerald-800/40 bg-emerald-50/40 dark:bg-emerald-950/20 p-3 ml-7 md:ml-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block mb-1.5 font-headline">
                          উত্তরসমূহ (Answers):
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {item.answers.map((ans, aIdx) => (
                            <span
                              key={aIdx}
                              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-card text-xs font-semibold text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/50 shadow-2xs"
                            >
                              <span className="font-bold">({aIdx < 26 ? String.fromCharCode(97 + aIdx) : aIdx + 1})</span>
                              <span>{ans}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Footer Meta */}
                    <div className="pl-7 md:pl-0">
                      <QuestionCardFooter references={item.reference} />
                    </div>
                  </div>
                </div>

                {/* Actions Column */}
                <QuestionCardActions
                  editHref={buildEditHref(item.id)}
                  onDelete={() => onDelete(item.id, item.content)}
                  editTitle="Edit Question"
                  deleteTitle="Delete Question"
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
