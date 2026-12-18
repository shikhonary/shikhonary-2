"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { RenderMath } from "@workspace/ui/components/render-math"
import { QuestionAttachments, type QuestionAttachmentItemData } from "@workspace/ui/components/question-attachments"
import { DataTablePagination } from "@/components/shared/data-table-pagination"
import { DataTableEmptyState } from "@/components/shared/data-table-empty-state"
import {
  QuestionCardHeader,
  QuestionCardFooter,
  QuestionCardActions,
  QuestionBulkToolbar,
  type QuestionReportItem,
} from "@/components/shared"
import { toBengaliDigits, MCQ_TYPE_OPTIONS } from "@workspace/utils"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@workspace/ui/components/dropdown-menu"
import {
  Edit3,
  FileQuestion,
  Calculator,
  Tag,
  BookOpen,
  Check,
  CheckCircle2,
  AlertTriangle,
  UserPlus,
  UserCheck,
  Flag,
  ChevronDown,
  Loader2,
} from "lucide-react"

export type { QuestionReportItem }

export interface McqItem {
  id: string
  question: string
  answer: string
  options: string[]
  statements: string[]
  type: string
  isMath: boolean
  reference: string[]
  explanation?: string | null
  questionUrl?: string | null
  context?: string | null
  contextUrl?: string | null
  subjectId: string
  chapterId: string
  isActive: boolean
  hasReport?: boolean
  reports?: QuestionReportItem[]
  createdAt: Date | string
  updatedAt: Date | string
  difficulty?: string | null
  source?: string | null
  session?: string | null
  year?: number | null
  attachments?: QuestionAttachmentItemData[]
  subject: {
    id: string
    nameEn: string
    nameBn: string
    code?: string | null
    group?: string | null
    classSubjects?: {
      academicClass?: {
        id: string
        nameEn: string
        nameBn: string
      } | null
    }[]
  }
  chapter: {
    id: string
    nameEn: string
    nameBn: string
    position: number
  }
}

interface McqTableProps {
  items: McqItem[]
  isLoading: boolean
  isError: boolean
  onDelete: (id: string, question: string) => void
  onBulkDelete: (selectedIds: string[]) => void
  onBulkToggleActive?: (selectedIds: string[], isActive: boolean) => Promise<void> | void
  isBulkUpdatingActive?: boolean
  onBulkChangeSource?: (selectedIds: string[]) => void
  isBulkUpdatingSource?: boolean
  onUpdateAnswer?: (id: string, answer: string) => Promise<void> | void
  onResolveReport?: (item: McqItem) => void
  onAssignReport?: (item: McqItem) => void
  currentPage: number
  itemsPerPage: number
  totalItems: number
  totalPages: number
  onPageChange: (page: number) => void
  onLimitChange?: (limit: number) => void
}

export function McqTable({
  items,
  isLoading,
  isError,
  onDelete,
  onBulkDelete,
  onBulkToggleActive,
  isBulkUpdatingActive = false,
  onBulkChangeSource,
  isBulkUpdatingSource = false,
  onUpdateAnswer,
  onResolveReport,
  onAssignReport,
  currentPage,
  itemsPerPage,
  totalItems,
  onPageChange,
  onLimitChange,
}: McqTableProps) {
  const searchParams = useSearchParams()
  const queryString = searchParams?.toString()
  const buildEditHref = (id: string) =>
    queryString ? `/mcqs/${id}/edit?${queryString}` : `/mcqs/${id}/edit`

  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [updatingAnswerKey, setUpdatingAnswerKey] = useState<string | null>(null)

  const activeSelectedIds = useMemo(() => {
    const itemIds = new Set(items.map((item) => item.id))
    return selectedIds.filter((id) => itemIds.has(id))
  }, [items, selectedIds])

  const optionLetters = ["ক", "খ", "গ", "ঘ", "ঙ", "চ", "ছ", "জ"]
  const romanNumerals = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii"]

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
    items.length > 0 && items.every((item) => activeSelectedIds.includes(item.id))

  const handleBulkToggleActive = async (ids: string[], isActive: boolean) => {
    if (!onBulkToggleActive) return
    await onBulkToggleActive(ids, isActive)
    setSelectedIds([])
  }

  const handleSelectCorrectOption = async (
    mcqId: string,
    optionText: string,
    optIdx: number
  ) => {
    if (!onUpdateAnswer || updatingAnswerKey) return
    const key = `${mcqId}:${optIdx}`
    setUpdatingAnswerKey(key)
    try {
      await onUpdateAnswer(mcqId, optionText)
    } finally {
      setUpdatingAnswerKey(null)
    }
  }

  return (
    <div className="w-full space-y-6">
      {/* Selection Toolbar */}
      {!isLoading && !isError && items.length > 0 && (
        <QuestionBulkToolbar
          totalCount={items.length}
          selectedIds={activeSelectedIds}
          allSelected={allSelected}
          onSelectAll={handleSelectAll}
          onBulkDelete={onBulkDelete}
          onBulkToggleActive={onBulkToggleActive ? handleBulkToggleActive : undefined}
          isBulkUpdatingActive={isBulkUpdatingActive}
          onBulkChangeSource={onBulkChangeSource}
          isBulkUpdatingSource={isBulkUpdatingSource}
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
              <div className="h-6 w-3/4 bg-slate-200 dark:bg-white/10 rounded-md" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                {[1, 2, 3, 4].map((j) => (
                  <div key={j} className="h-10 bg-slate-100 dark:bg-white/[0.04] rounded-xl border border-slate-200/60" />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error State */}
      {isError && !isLoading && (
        <div className="overflow-hidden rounded-2xl border border-red-200 dark:border-red-900/30 bg-red-50/20 dark:bg-red-950/10 shadow-xs p-12 text-center text-red-600 font-headline">
          <FileQuestion className="h-10 w-10 mx-auto text-red-500 mb-3" />
          <p className="text-base font-bold">MCQ প্রশ্ন লোড করা সম্ভব হয়নি।</p>
          <p className="text-xs text-muted-foreground mt-1 font-body">
            অনুগ্রহ করে পৃষ্ঠাটি রিলোড দিন অথবা কিছুক্ষণ পর চেষ্টা করুন।
          </p>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !isError && items.length === 0 && (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card shadow-xs py-16 px-6 text-center select-none">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-primary/10 border border-indigo-100/80 dark:border-primary/20 text-indigo-600 dark:text-primary mx-auto flex items-center justify-center mb-4 shadow-sm shadow-indigo-100/50 dark:shadow-none">
            <FileQuestion className="w-8 h-8 stroke-[1.8]" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-foreground font-headline">
            কোনো MCQ প্রশ্ন পাওয়া যায়নি
          </h3>
          <p className="mt-1.5 text-xs sm:text-sm text-slate-500 dark:text-muted-foreground max-w-md mx-auto font-body">
            ফিল্টার পরিবর্তন করে দেখুন অথবা প্রশ্ন ব্যাংকে নতুন MCQ যোগ করুন।
          </p>
          <div className="mt-6">
            <Button
              asChild
              className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold h-10 px-5 gap-2 shadow-sm shadow-indigo-200 dark:shadow-none transition-all font-headline cursor-pointer"
            >
              <Link href="/mcqs/create" prefetch={true}>
                <span>নতুন MCQ যোগ করুন</span>
              </Link>
            </Button>
          </div>
        </div>
      )}

      {/* Populated Question Cards List */}
      {!isLoading && !isError && items.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:gap-6">
          {items.map((item, idx) => {
            const isSelected = activeSelectedIds.includes(item.id)
            const globalIndex = (currentPage - 1) * itemsPerPage + idx + 1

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
                        subjectName={item.subject.nameBn || item.subject.nameEn}
                        chapterName={item.chapter.nameBn || item.chapter.nameEn}
                        isMath={item.isMath}
                      >
                        {item.type && (
                          <span className="px-2 py-0.5 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 rounded-lg text-[11px] font-semibold border border-blue-200/60 dark:border-blue-800/40 font-body">
                            {MCQ_TYPE_OPTIONS.find((t) => t.value === item.type)?.labelBn || item.type}
                          </span>
                        )}

                        {!item.isActive && (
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

                      {/* Attachments Section */}
                      {Array.isArray(item.attachments) && item.attachments.length > 0 && (
                        <div className="space-y-1.5 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/50 dark:bg-white/[0.02] p-3.5">
                          <QuestionAttachments attachments={item.attachments} isMath={item.isMath} />
                        </div>
                      )}

                      {/* Question Text */}
                      <Link
                        href={buildEditHref(item.id)}
                        prefetch={true}
                        className="block font-headline text-base sm:text-lg font-bold text-slate-900 dark:text-foreground leading-snug group-hover:text-indigo-600 transition-colors"
                      >
                        <RenderMath text={item.question} isMath={item.isMath} />
                      </Link>

                      {/* Statements / Sub-questions */}
                      {Array.isArray(item.statements) && item.statements.length > 0 && (
                        <div className="space-y-1.5 pl-3 border-l-2 border-indigo-500 py-1 bg-slate-50/80 dark:bg-white/[0.02] rounded-r-xl p-3">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1 font-headline">
                            বিবৃতিসমূহ:
                          </span>
                          {item.statements.map((stmt, sIdx) => (
                            <div
                              key={sIdx}
                              className="flex items-start gap-2 text-xs text-slate-700 dark:text-muted-foreground font-medium font-body"
                            >
                              <span className="font-mono font-bold text-indigo-600 dark:text-primary shrink-0">
                                {romanNumerals[sIdx] || `${sIdx + 1}.`}
                              </span>
                              <span>
                                <RenderMath text={stmt} isMath={item.isMath} />
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Option Choices Grid */}
                      {Array.isArray(item.options) && item.options.length > 0 && (() => {
                        const hasMatchingAnswer = item.options.some((opt) => opt === item.answer)
                        const isCardUpdatingAnswer = Boolean(
                          updatingAnswerKey?.startsWith(`${item.id}:`)
                        )

                        return (
                          <div className="space-y-2 pt-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block font-headline">
                                বিকল্প অপশনসমূহ ({toBengaliDigits(item.options.length)}টি)
                                {onUpdateAnswer ? " — সঠিক উত্তর বদলাতে অপশনে ক্লিক করুন:" : ":"}
                              </span>

                              {!hasMatchingAnswer && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-800/40 text-[10px] font-bold text-rose-700 dark:text-rose-300 font-body">
                                  <AlertTriangle className="w-3 h-3 shrink-0" />
                                  <span>
                                    উত্তর অমিল ({item.answer ? `"${item.answer}"` : "ফাঁকা"})
                                  </span>
                                </span>
                              )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {item.options.map((opt, optIdx) => {
                                const isCorrect = item.answer === opt
                                const letter = optionLetters[optIdx] || String(optIdx + 1)
                                const isThisUpdating =
                                  updatingAnswerKey === `${item.id}:${optIdx}`

                                return (
                                  <button
                                    key={optIdx}
                                    type="button"
                                    disabled={!onUpdateAnswer || isCorrect || isCardUpdatingAnswer}
                                    onClick={() =>
                                      handleSelectCorrectOption(item.id, opt, optIdx)
                                    }
                                    title={
                                      isCorrect
                                        ? "বর্তমান সঠিক উত্তর"
                                        : onUpdateAnswer
                                          ? "সঠিক উত্তর হিসেবে নির্ধারণ করুন"
                                          : undefined
                                    }
                                    className={cn(
                                      "group/opt flex items-center gap-2.5 rounded-xl border p-2.5 text-xs text-left transition-colors font-body w-full",
                                      isCorrect
                                        ? "border-emerald-300 dark:border-emerald-700 bg-emerald-50/90 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-200 font-bold ring-1 ring-emerald-500/20"
                                        : onUpdateAnswer
                                          ? "border-slate-200/80 dark:border-white/[0.08] bg-slate-50/50 dark:bg-white/[0.02] text-slate-800 dark:text-slate-200 hover:border-emerald-300 dark:hover:border-emerald-700/70 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                                          : "border-slate-200/80 dark:border-white/[0.08] bg-slate-50/50 dark:bg-white/[0.02] text-slate-800 dark:text-slate-200"
                                    )}
                                  >
                                    <span
                                      className={cn(
                                        "flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold font-headline",
                                        isCorrect
                                          ? "bg-emerald-600 text-white"
                                          : "bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-muted-foreground group-hover/opt:bg-emerald-100 group-hover/opt:text-emerald-700 dark:group-hover/opt:bg-emerald-900/50 dark:group-hover/opt:text-emerald-300"
                                      )}
                                    >
                                      {letter}
                                    </span>
                                    <span className="flex-1 min-w-0 whitespace-normal break-words">
                                      <RenderMath text={opt} isMath={item.isMath} />
                                    </span>
                                    {isCorrect && (
                                      <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 rounded-md shrink-0 flex items-center gap-0.5">
                                        <Check className="w-3 h-3 stroke-[2.5]" />
                                        <span>সঠিক</span>
                                      </span>
                                    )}
                                    {!isCorrect && isThisUpdating && (
                                      <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 px-2 py-0.5 rounded-md shrink-0 flex items-center gap-1">
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                        <span>সেভ হচ্ছে...</span>
                                      </span>
                                    )}
                                    {!isCorrect && !isThisUpdating && onUpdateAnswer && (
                                      <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/40 px-2 py-0.5 rounded-md shrink-0 opacity-0 group-hover/opt:opacity-100 focus-visible:opacity-100 transition-opacity">
                                        সঠিক করুন
                                      </span>
                                    )}
                                  </button>
                                )
                              })}
                            </div>
                          </div>
                        )
                      })()}

                      {/* Explanation Notes */}
                      {item.explanation && (
                        <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02] p-3 text-xs text-slate-700 dark:text-muted-foreground font-body">
                          <span className="font-bold text-foreground block mb-0.5 font-headline">ব্যাখ্যা:</span>
                          <p className="whitespace-pre-wrap">
                            <RenderMath text={item.explanation} isMath={item.isMath} />
                          </p>
                        </div>
                      )}

                      {/* Shared Footer */}
                      <QuestionCardFooter
                        source={item.source}
                        session={item.session}
                        references={item.reference}
                      />
                    </div>
                  </div>

                  {/* Shared Actions Column */}
                  <QuestionCardActions
                    editHref={buildEditHref(item.id)}
                    onDelete={() => onDelete(item.id, item.question)}
                    editTitle="MCQ সম্পাদনা করুন"
                    deleteTitle="MCQ মুছুন"
                  >
                    {(onAssignReport || onResolveReport) && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            className={cn(
                              "inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl font-bold text-xs transition-all cursor-pointer border shadow-xs flex-1 md:flex-initial md:w-24 font-headline",
                              hasPending
                                ? "bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-200/80 dark:border-rose-800/40 hover:border-rose-300"
                                : isAssigned
                                  ? "bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border-blue-200/80 dark:border-blue-800/40 hover:border-blue-300"
                                  : resolvedReports.length > 0
                                    ? "bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-800/40 hover:border-emerald-300"
                                    : "bg-slate-50 hover:bg-slate-100 dark:bg-white/[0.04] text-slate-700 dark:text-slate-300 border-slate-200/80 dark:border-white/[0.08] hover:border-slate-300"
                            )}
                            title="রিপোর্ট ও অ্যাসাইনমেন্ট অপশনসমূহ"
                          >
                            <Flag className="w-3.5 h-3.5 shrink-0" />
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
