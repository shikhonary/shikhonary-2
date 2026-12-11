"use client"
import { QuestionBulkToolbar } from "@/components/shared/question-bulk-toolbar"

import { useState } from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import { Trash2, BookOpen, AlertCircle, ChevronDown, ChevronUp, Layers } from "lucide-react"
import { toast } from "@workspace/ui/components/sonner"
import { cn } from "@workspace/ui/lib/utils"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { RenderMath } from "@workspace/ui/components/render-math"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/tabs"
import { DataTablePagination } from "@/components/shared/data-table-pagination"
import {
  QuestionCardHeader,
  QuestionCardFooter,
  QuestionCardActions,
} from "@/components/shared"
import { useToggleSeenComprehensionActive } from "../services/use-seen-comprehension"
import {
  InformationTransferPreview,
  getItemAnswerLabel,
  parseInformationTransferTable,
} from "./information-transfer-editor"

export interface SeenComprehensionItem {
  id: string
  title?: string | null
  passage: string
  instruction?: string | null
  source?: string | null
  reference: string[]
  session?: string | null
  comprehensionType: string
  difficulty: string
  totalMarks?: number | null
  popularityCount?: number
  isActive: boolean
  createdAt: Date | string
  updatedAt: Date | string
  subject?: {
    id: string
    nameEn: string
    nameBn: string
    code?: string | null
  } | null
  academicChapter?: {
    id: string
    nameEn: string
    nameBn: string
    position?: number
  } | null
  questions?: Array<{
    id: string
    groupNumber: number
    groupTitle?: string | null
    itemLabel?: string | null
    orderIndex: number
    type: string
    question: string
    options?: any
    answer?: string | null
    answers?: string[]
    marks: number
  }>
}

type SeenComprehensionSubQuestion = NonNullable<SeenComprehensionItem["questions"]>[number]

const QUESTION_TYPE_ORDER = [
  "MCQ",
  "TRUE_FALSE",
  "INFORMATION_TRANSFER",
  "FILL_IN_THE_GAP",
  "SHORT_ANSWER",
  "SUMMARY",
] as const

function normalizeQuestionType(type?: string | null): string {
  if (!type) return "SHORT_ANSWER"
  if (type === "FILL_IN_THE_BLANKS") return "FILL_IN_THE_GAP"
  return type
}

function getQuestionTypeLabel(type: string): string {
  switch (normalizeQuestionType(type)) {
    case "MCQ":
      return "MCQ"
    case "TRUE_FALSE":
      return "True/False"
    case "FILL_IN_THE_GAP":
      return "Fill in the Gap"
    case "INFORMATION_TRANSFER":
      return "Info Transfer"
    case "SHORT_ANSWER":
      return "Short Answer"
    case "SUMMARY":
      return "Summary"
    default:
      return type
  }
}

function parseMcqOptions(raw: any): Array<{ key: string; text: string }> {
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw || "[]") : raw
    if (!Array.isArray(parsed)) return []
    return parsed
      .map((opt, idx) =>
        typeof opt === "string"
          ? { key: String.fromCharCode(105 + idx), text: opt }
          : { key: String(opt?.key ?? idx + 1), text: String(opt?.text ?? opt?.label ?? "") }
      )
      .filter((opt) => opt.text.trim().length > 0)
  } catch {
    return []
  }
}

function groupSubQuestionsByType(questions: SeenComprehensionSubQuestion[]) {
  const map = new Map<string, SeenComprehensionSubQuestion[]>()
  for (const q of questions) {
    const key = normalizeQuestionType(q.type)
    const list = map.get(key) ?? []
    list.push(q)
    map.set(key, list)
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => {
      const idxA = QUESTION_TYPE_ORDER.indexOf(a as (typeof QUESTION_TYPE_ORDER)[number])
      const idxB = QUESTION_TYPE_ORDER.indexOf(b as (typeof QUESTION_TYPE_ORDER)[number])
      if (idxA !== -1 && idxB !== -1) return idxA - idxB
      if (idxA !== -1) return -1
      if (idxB !== -1) return 1
      return a.localeCompare(b)
    })
    .map(([type, items]) => ({
      type,
      label: getQuestionTypeLabel(type),
      items,
      totalMarks: items.reduce((sum, sq) => sum + (Number(sq.marks) || 0), 0),
    }))
}

interface SeenComprehensionTableProps {
  items: SeenComprehensionItem[]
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

export function SeenComprehensionTable({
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
}: SeenComprehensionTableProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set())
  const toggleActiveMutation = useToggleSeenComprehensionActive()
  const searchParams = useSearchParams()

  const buildEditHref = (id: string) => {
    const qs = searchParams.toString()
    return qs ? `/seen-comprehensions/${id}/edit?${qs}` : `/seen-comprehensions/${id}/edit`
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

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleToggleActive = async (id: string, currentActive: boolean) => {
    try {
      await toggleActiveMutation.mutateAsync({
        id,
        isActive: !currentActive,
      })
      toast.success(!currentActive ? "প্যাসেজটি সক্রিয় করা হয়েছে।" : "প্যাসেজটি নিষ্ক্রিয় করা হয়েছে।")
    } catch (error: any) {
      toast.error(error?.message || "স্ট্যাটাস পরিবর্তন করতে সমস্যা হয়েছে।")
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
            <Skeleton className="h-24 w-full rounded-xl" />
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
          দুঃখিত, Seen Comprehension তালিকা লোড করা সম্ভব হয়নি। অনুগ্রহ করে পেজটি রিফ্রেশ করে আবার চেষ্টা করুন।
        </p>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="bg-card border border-border rounded-2xl p-12 text-center space-y-4">
        <div className="p-4 bg-muted text-muted-foreground rounded-full w-fit mx-auto">
          <BookOpen className="size-10 opacity-40" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-foreground">কোনো Seen Comprehension পাওয়া যায়নি</h3>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto">
            আপনার অনুসন্ধান বা ফিল্টার অনুযায়ী কোনো প্যাসেজ খুঁজে পাওয়া যায়নি। নতুন প্যাসেজ যোগ করুন অথবা ফিল্টার পরিবর্তন করুন।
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
          const isExpanded = expandedIds.has(item.id)
          const isSeen2 = item.comprehensionType === "SEEN_COMPREHENSION_2"
          const subQuestions = item.questions || []
          const subQuestionTabs = groupSubQuestionsByType(subQuestions)
          const snippet = item.title || item.passage || "Seen Comprehension"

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

                    {/* Title & Passage */}
                    <Link href={buildEditHref(item.id)} className="block pl-7 md:pl-0 space-y-2">
                      {item.title && (
                        <h3 className="font-bold text-base text-primary group-hover:underline">
                          <RenderMath text={item.title} />
                        </h3>
                      )}

                      <div
                        className={cn(
                          "rounded-xl border border-border bg-muted/30 p-4 text-xs sm:text-sm text-foreground leading-relaxed",
                          !isExpanded && "line-clamp-3"
                        )}
                      >
                        <RenderMath text={item.passage} />
                      </div>
                    </Link>

                    {/* Sub-Questions Expandable Summary */}
                    <div className="pl-7 md:pl-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2.5 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-primary">
                          <Layers className="size-3.5" />
                          {subQuestions.length} Sub-Questions
                        </span>
                        <span className="font-semibold text-foreground">
                          Total {item.totalMarks ?? 20} Marks
                        </span>
                        {subQuestionTabs.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {subQuestionTabs.map((tab) => (
                              <Badge
                                key={tab.type}
                                variant="outline"
                                className="text-[10px] font-medium px-1.5 py-0"
                              >
                                {tab.label}: {tab.items.length}
                              </Badge>
                            ))}
                          </div>
                        )}
                        {subQuestions.length > 0 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleExpand(item.id)}
                            className="h-7 px-2 text-xs gap-1 text-primary"
                          >
                            {isExpanded ? (
                              <>
                                <ChevronUp className="size-3.5" />
                                <span>সংক্ষিপ্ত করুন</span>
                              </>
                            ) : (
                              <>
                                <ChevronDown className="size-3.5" />
                                <span>প্রশ্নগুলো দেখুন</span>
                              </>
                            )}
                          </Button>
                        )}
                      </div>

                      {isExpanded && subQuestionTabs.length > 0 && (
                        <div className="rounded-xl border border-border bg-muted/20 p-3.5">
                          <Tabs defaultValue={subQuestionTabs[0]?.type} className="w-full gap-3">
                            <TabsList className="h-auto w-full flex-wrap justify-start gap-1 rounded-lg bg-muted/70 p-1">
                              {subQuestionTabs.map((tab) => (
                                <TabsTrigger
                                  key={tab.type}
                                  value={tab.type}
                                  className="h-7 rounded-md px-2.5 text-xs font-medium cursor-pointer data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-xs"
                                >
                                  <span>{tab.label}</span>
                                  <span className="ml-1.5 rounded bg-muted px-1 py-0.2 text-[10px] text-muted-foreground">
                                    {tab.items.length}
                                  </span>
                                </TabsTrigger>
                              ))}
                            </TabsList>

                            {subQuestionTabs.map((tab) => {
                              const groupTitle = tab.items[0]?.groupTitle
                              return (
                                <TabsContent key={tab.type} value={tab.type} className="mt-0 space-y-2.5">
                                  {groupTitle && (
                                    <div className="flex items-center justify-between gap-2 rounded-lg bg-background/70 border border-border/60 px-3 py-1.5 text-xs">
                                      <span className="font-semibold text-foreground">
                                        <RenderMath text={groupTitle} />
                                      </span>
                                      <Badge variant="secondary" className="text-[10px] shrink-0">
                                        {tab.totalMarks} Marks
                                      </Badge>
                                    </div>
                                  )}

                                  <div className="space-y-2.5">
                                    {tab.items.map((sq, sqIdx) => {
                                      const options =
                                        tab.type === "MCQ" ? parseMcqOptions(sq.options) : []
                                      const isContentGap =
                                        tab.type === "FILL_IN_THE_GAP" &&
                                        tab.items.length === 1 &&
                                        !sq.itemLabel
                                      return (
                                        <div
                                          key={sq.id || sqIdx}
                                          className="text-xs space-y-1.5 border-b border-border/50 last:border-0 pb-2.5 last:pb-0"
                                        >
                                          <div className="flex items-start justify-between gap-2">
                                            <span
                                              className={cn(
                                                "font-semibold text-foreground",
                                                isContentGap && "font-normal leading-relaxed whitespace-pre-wrap"
                                              )}
                                            >
                                              {!isContentGap &&
                                                (sq.itemLabel ? `(${sq.itemLabel}) ` : `${sqIdx + 1}. `)}
                                              <RenderMath text={sq.question} />
                                            </span>
                                            <Badge variant="secondary" className="text-[10px] shrink-0">
                                              {sq.marks}m
                                            </Badge>
                                          </div>

                                          {options.length > 0 && (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 pl-4 text-[11px] text-muted-foreground">
                                              {options.map((opt, oIdx) => (
                                                <div key={oIdx} className="flex items-baseline gap-1">
                                                  <span className="font-semibold text-foreground/80">
                                                    ({opt.key})
                                                  </span>
                                                  <RenderMath text={opt.text} />
                                                </div>
                                              ))}
                                            </div>
                                          )}

                                          {tab.type === "INFORMATION_TRANSFER" && (
                                            <div className="pt-1">
                                              <InformationTransferPreview
                                                tableData={parseInformationTransferTable(sq.options)}
                                                answers={sq.answers}
                                              />
                                            </div>
                                          )}

                                          {tab.type !== "INFORMATION_TRANSFER" &&
                                            Array.isArray(sq.answers) &&
                                            sq.answers.length > 0 && (
                                              <div className="flex flex-wrap gap-1.5 pl-4">
                                                {sq.answers.map((ans, aIdx) => (
                                                  <span
                                                    key={aIdx}
                                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/30 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/50"
                                                  >
                                                    <span className="font-bold">
                                                      {getItemAnswerLabel(aIdx, false)}
                                                    </span>
                                                    <span>{ans}</span>
                                                  </span>
                                                ))}
                                              </div>
                                            )}

                                          {sq.answer && (
                                            <p className="text-emerald-700 dark:text-emerald-400 font-medium pl-4 whitespace-pre-wrap">
                                              উত্তর: {sq.answer}
                                            </p>
                                          )}
                                        </div>
                                      )
                                    })}
                                  </div>
                                </TabsContent>
                              )
                            })}
                          </Tabs>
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
                  editTitle="Edit Seen Comprehension"
                  deleteTitle="Delete Seen Comprehension"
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
        entityName="টি প্যাসেজ"
        isLoading={isLoading}
      />
    </div>
  )
}
