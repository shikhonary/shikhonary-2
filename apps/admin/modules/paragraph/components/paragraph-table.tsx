"use client"
import { QuestionBulkToolbar } from "@/components/shared/question-bulk-toolbar"

import { useState } from "react"
import Link from "next/link"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { RenderMath } from "@workspace/ui/components/render-math"
import { DataTablePagination } from "@/components/shared/data-table-pagination"
import {
  QuestionCardHeader,
  QuestionCardFooter,
  QuestionCardActions,
  type QuestionReportItem,
} from "@/components/shared"
import { toBengaliDigits, QUESTION_DIFFICULTY_OPTIONS } from "@workspace/utils"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@workspace/ui/components/dropdown-menu"
import {
  Trash2,
  BookOpen,
  Plus,
  AlertTriangle,
  CheckCircle2,
  UserPlus,
  UserCheck,
  Flag,
  ChevronDown,
} from "lucide-react"

export type { QuestionReportItem }

export interface ParagraphItem {
  id: string
  name: string
  word?: number | null
  questions?: string[]
  reference: string[]
  difficulty: string
  popularityCount: number
  source?: string | null
  session?: string | null
  isActive?: boolean
  hasReport?: boolean
  reports?: QuestionReportItem[]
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
  academicChapter?: {
    id: string
    nameEn: string
    nameBn: string
  } | null
  chapter?: {
    id: string
    nameEn: string
    nameBn: string
  } | null
  questionType?: {
    id: string
    nameEn: string
    nameBn: string
    label?: string | null
    mark?: number | null
  } | null
}

interface ParagraphTableProps {
  items: ParagraphItem[]
  isLoading: boolean
  isError: boolean
  onDelete: (id: string, nameSnippet: string) => void
  buildEditHref?: (id: string) => string
  onBulkDelete: (selectedIds: string[]) => void
  onBulkToggleActive?: (selectedIds: string[], isActive: boolean) => Promise<void> | void
  isBulkUpdatingActive?: boolean
  onResolveReport?: (item: ParagraphItem) => void
  onAssignReport?: (item: ParagraphItem) => void
  currentPage: number
  itemsPerPage: number
  totalItems: number
  totalPages: number
  onPageChange: (page: number) => void
  onLimitChange?: (limit: number) => void
}

export function ParagraphTable({
  items,
  buildEditHref,
  isLoading,
  isError,
  onDelete,
  onBulkDelete,
  onBulkToggleActive,
  isBulkUpdatingActive = false,
  onResolveReport,
  onAssignReport,
  currentPage,
  itemsPerPage,
  totalItems,
  totalPages,
  onPageChange,
  onLimitChange,
}: ParagraphTableProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([])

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
              <div className="h-16 w-full bg-slate-100 dark:bg-white/[0.04] rounded-xl border border-slate-200/60" />
            </div>
          ))}
        </div>
      )}

      {/* Error State */}
      {isError && !isLoading && (
        <div className="overflow-hidden rounded-2xl border border-red-200 dark:border-red-900/30 bg-red-50/20 dark:bg-red-950/10 shadow-xs p-12 text-center text-red-600 font-headline">
          <BookOpen className="h-10 w-10 mx-auto text-red-500 mb-3" />
          <p className="text-base font-bold">অনুচ্ছেদসমূহ লোড করা সম্ভব হয়নি।</p>
          <p className="text-xs text-muted-foreground mt-1 font-body">
            অনুগ্রহ করে পৃষ্ঠাটি রিলোড দিন অথবা কিছুক্ষণ পর চেষ্টা করুন।
          </p>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !isError && items.length === 0 && (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card shadow-xs py-16 px-6 text-center select-none">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-primary/10 border border-indigo-100/80 dark:border-primary/20 text-indigo-600 dark:text-primary mx-auto flex items-center justify-center mb-4 shadow-sm shadow-indigo-100/50 dark:shadow-none">
            <BookOpen className="w-8 h-8 stroke-[1.8]" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-foreground font-headline">
            কোনো অনুচ্ছেদ পাওয়া যায়নি
          </h3>
          <p className="mt-1.5 text-xs sm:text-sm text-slate-500 dark:text-muted-foreground max-w-md mx-auto font-body">
            ফিল্টার পরিবর্তন করে দেখুন অথবা প্রশ্ন ব্যাংকে নতুন অনুচ্ছেদ যুক্ত করুন।
          </p>
          <div className="mt-6">
            <Button
              asChild
              className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold h-10 px-5 gap-2 shadow-sm shadow-indigo-200 dark:shadow-none transition-all font-headline cursor-pointer"
            >
              <Link href="/paragraphs/create" prefetch={true}>
                <Plus className="w-4 h-4" />
                <span>নতুন অনুচ্ছেদ যোগ করুন</span>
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
            const snippet =
              item.name.length > 80 ? item.name.substring(0, 80) + "..." : item.name

            const itemReports = Array.isArray(item.reports) ? item.reports : []
            const pendingReports = itemReports.filter((r) => r.status === "PENDING")
            const assignedReports = itemReports.filter((r) => r.status === "ASSIGNED")
            const resolvedReports = itemReports.filter((r) => r.status === "RESOLVED")
            const hasPending = pendingReports.length > 0 || (Boolean(item.hasReport) && assignedReports.length === 0)
            const isAssigned = assignedReports.length > 0
            const assignedName = assignedReports[0]?.resolver?.name || assignedReports[0]?.resolver?.email

            const classNames = item.subject?.classSubjects
              ?.map((cs) => cs.academicClass?.nameBn || cs.academicClass?.nameEn)
              .filter(Boolean)
            const className = classNames && classNames.length > 0 ? classNames.join(", ") : null
            const chapterName =
              item.academicChapter?.nameBn ||
              item.academicChapter?.nameEn ||
              item.chapter?.nameBn ||
              item.chapter?.nameEn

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
                        chapterName={chapterName}
                      >
                        <span className="px-2 py-0.5 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 rounded-lg text-[11px] font-semibold border border-blue-200/60 dark:border-blue-800/40 font-body">
                          {item.questionType?.nameBn || item.questionType?.nameEn || "অনুচ্ছেদ"}
                        </span>

                        {typeof item.word === "number" && item.word > 0 && (
                          <span className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 rounded-lg text-[11px] font-semibold border border-indigo-200/60 dark:border-indigo-800/40 font-body">
                            শব্দ সীমা: {toBengaliDigits(item.word)}
                          </span>
                        )}

                        {item.isActive === false && (
                          <span className="px-2 py-0.5 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 rounded-lg text-[11px] font-bold border border-amber-200/60 dark:border-amber-800/40 font-body">
                            ইনঅ্যাক্টিভ
                          </span>
                        )}

                        {hasPending && !isAssigned && (
                          <button
                            type="button"
                            onClick={() => onResolveReport?.(item)}
                            className="px-2 py-0.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-950/60 text-rose-700 dark:text-rose-400 rounded-lg text-[11px] font-bold border border-rose-200/60 dark:border-rose-800/40 flex items-center gap-1 font-body cursor-pointer transition-colors"
                            title="রিপোর্ট দেখুন ও সমাধান করুন (Resolve Report)"
                          >
                            <AlertTriangle className="w-3 h-3 text-rose-500" />
                            <span>রিপোর্ট ({toBengaliDigits(pendingReports.length || itemReports.length || 1)})</span>
                          </button>
                        )}

                        {isAssigned && (
                          <button
                            type="button"
                            onClick={() => onAssignReport?.(item)}
                            className="px-2 py-0.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-950/60 text-blue-700 dark:text-blue-400 rounded-lg text-[11px] font-bold border border-blue-200/60 dark:border-blue-800/40 flex items-center gap-1 font-body cursor-pointer transition-colors"
                            title="অ্যাসাইন দেখুন বা পরিবর্তন করুন"
                          >
                            <UserCheck className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                            <span>
                              অ্যাসাইনকৃত
                              {assignedName ? ` (${assignedName})` : ` (${toBengaliDigits(assignedReports.length)})`}
                            </span>
                          </button>
                        )}

                        {!hasPending && !isAssigned && resolvedReports.length > 0 && (
                          <button
                            type="button"
                            onClick={() => onResolveReport?.(item)}
                            className="px-2 py-0.5 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 rounded-lg text-[11px] font-bold border border-emerald-200/60 dark:border-emerald-800/40 flex items-center gap-1 font-body cursor-pointer transition-colors"
                            title="সমাধানকৃত রিপোর্ট হিস্ট্রি দেখুন"
                          >
                            <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                            <span>সমাধানকৃত ({toBengaliDigits(resolvedReports.length)})</span>
                          </button>
                        )}
                      </QuestionCardHeader>

                      {/* Paragraph Passage / Text Content */}
                      <Link
                        href={`/paragraphs/${item.id}/edit`}
                        prefetch={true}
                        className="block font-headline text-base sm:text-lg font-bold text-slate-900 dark:text-foreground leading-relaxed group-hover:text-indigo-600 transition-colors whitespace-pre-wrap"
                      >
                        <RenderMath text={item.name} isMath={true} />
                      </Link>

                      {Array.isArray(item.questions) && item.questions.length > 0 && (
                        <div className="space-y-1 pl-3 border-l-2 border-indigo-400/50">
                          {item.questions.map((q, qIdx) => (
                            <div
                              key={qIdx}
                              className="text-xs sm:text-sm font-body text-slate-700 dark:text-slate-300 leading-relaxed"
                            >
                              <span className="font-semibold text-indigo-600 dark:text-indigo-400 mr-1.5">
                                ({String.fromCharCode(97 + qIdx)})
                              </span>
                              <span>{q}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Shared Footer with Reference Tags */}
                      <QuestionCardFooter
                        references={item.reference}
                        source={item.source}
                        session={item.session}
                      />
                    </div>
                  </div>

                  {/* Actions Column */}
                  <QuestionCardActions
                    editHref={buildEditHref ? buildEditHref(item.id) : `/paragraphs/${item.id}/edit`}
                    onDelete={() => onDelete(item.id, snippet)}
                    editTitle="অনুচ্ছেদ সম্পাদনা করুন"
                    deleteTitle="অনুচ্ছেদ মুছুন"
                  >
                    {/* Report Actions Dropdown (Assign / Resolve / History) */}
                    {(onAssignReport || onResolveReport) && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            className={cn(
                              "inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl font-bold text-xs transition-all cursor-pointer border shadow-xs flex-1 md:flex-initial md:w-24 font-headline select-none",
                              isAssigned
                                ? "bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-950/60 text-blue-700 dark:text-blue-400 border-blue-200/80 dark:border-blue-800/40 hover:border-blue-300"
                                : hasPending
                                  ? "bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-950/60 text-rose-700 dark:text-rose-400 border-rose-200/80 dark:border-rose-800/40 hover:border-rose-300"
                                  : resolvedReports.length > 0
                                    ? "bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-800/40 hover:border-emerald-300"
                                    : "bg-slate-50 hover:bg-slate-100 dark:bg-slate-900/50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200/80 dark:border-white/[0.08]"
                            )}
                            title="রিপোর্ট অ্যাকশন মেন্যু"
                          >
                            {isAssigned ? (
                              <UserCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                            ) : (
                              <Flag className="w-3.5 h-3.5 shrink-0" />
                            )}
                            <span>রিপোর্ট</span>
                            <ChevronDown className="w-3 h-3 opacity-60 shrink-0" />
                          </button>
                        </DropdownMenuTrigger>

                        <DropdownMenuContent
                          align="end"
                          className="w-56 rounded-2xl p-1.5 shadow-xl border border-slate-200/80 dark:border-white/[0.08] bg-card text-foreground"
                        >
                          {onAssignReport && (
                            <DropdownMenuItem
                              onClick={() => onAssignReport(item)}
                              className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold rounded-xl cursor-pointer normal-case tracking-normal hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-950/50 dark:hover:text-blue-300 transition-colors"
                            >
                              <UserPlus className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                              <div className="flex flex-col text-left">
                                <span className="font-headline font-bold">
                                  {isAssigned ? "রিপোর্ট রি-অ্যাসাইন করুন" : "রিপোর্ট অ্যাসাইন করুন"}
                                </span>
                                <span className="text-[10px] text-muted-foreground font-normal font-body">
                                  {isAssigned
                                    ? assignedName
                                      ? `বর্তমান: ${assignedName}`
                                      : "দায়িত্বপ্রাপ্ত সদস্য পরিবর্তন"
                                    : "পর্যালোচনার দায়িত্ব অর্পণ"}
                                </span>
                              </div>
                            </DropdownMenuItem>
                          )}

                          {onAssignReport && onResolveReport && (
                            <DropdownMenuSeparator className="my-1 border-slate-100 dark:border-white/[0.06]" />
                          )}

                          {onResolveReport && (
                            <DropdownMenuItem
                              onClick={() => onResolveReport(item)}
                              className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold rounded-xl cursor-pointer normal-case tracking-normal hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-950/50 dark:hover:text-emerald-300 transition-colors"
                            >
                              {hasPending ? (
                                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                              ) : (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                              )}
                              <div className="flex flex-col text-left">
                                <span className="font-headline font-bold">
                                  {hasPending ? "রিপোর্ট সমাধান করুন" : "রিপোর্ট হিস্ট্রি দেখুন"}
                                </span>
                                <span className="text-[10px] text-muted-foreground font-normal font-body">
                                  {hasPending
                                    ? `${toBengaliDigits(pendingReports.length || 1)}টি অমীমাংসিত রিপোর্ট`
                                    : resolvedReports.length > 0
                                      ? `${toBengaliDigits(resolvedReports.length)}টি সমাধানকৃত রিপোর্ট`
                                      : "কোনো রিপোর্ট হিস্ট্রি নেই"}
                                </span>
                              </div>
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </QuestionCardActions>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Reusable Data Table Pagination */}
      {!isLoading && !isError && totalItems > 0 && (
        <DataTablePagination
          page={currentPage}
          limit={itemsPerPage}
          totalItems={totalItems}
          entityName="টি অনুচ্ছেদ"
          isLoading={isLoading}
          onPageChange={onPageChange}
          onLimitChange={onLimitChange}
          pageSizeOptions={[10, 20, 50, 100]}
        />
      )}
    </div>
  )
}
