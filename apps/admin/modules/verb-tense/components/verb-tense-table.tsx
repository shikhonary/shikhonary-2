"use client"
import { QuestionBulkToolbar } from "@/components/shared/question-bulk-toolbar"

import { useState } from "react"
import Link from "next/link"
import { Feather, Plus, Trash2 } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { Badge } from "@workspace/ui/components/badge"
import { toast } from "@workspace/ui/components/sonner"
import { RenderMath } from "@workspace/ui/components/render-math"
import "katex/dist/katex.min.css"
import {
  ConfirmDeleteDialog,
  QuestionCardHeader,
  QuestionCardFooter,
  QuestionCardActions,
} from "@/components/shared"
import { cn } from "@workspace/ui/lib/utils"
import { QUESTION_DIFFICULTY } from "@workspace/utils"
import {
  useDeleteVerbTense,
  useBulkDeleteVerbTenses,
  useBulkToggleVerbTenseActive,
} from "../services/use-verb-tense"

export interface VerbTenseItem {
  id: string
  verb: string
  presentForm?: string | null
  pastForm?: string | null
  futureForm?: string | null
  content?: string | null
  reference: string[]
  difficulty: string
  popularityCount: number
  source?: string | null
  session?: string | null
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

interface VerbTenseTableProps {
  items: VerbTenseItem[]
  isLoading: boolean
  isError?: boolean
  page?: number
  limit?: number
  listQueryString?: string
}

const DIFFICULTY_STYLES: Record<string, string> = {
  [QUESTION_DIFFICULTY.EASY]:
    "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
  [QUESTION_DIFFICULTY.MEDIUM]:
    "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
  [QUESTION_DIFFICULTY.HARD]:
    "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20",
}

export function VerbTenseTable({
  items,
  isLoading,
  isError,
  page = 1,
  limit = 10,
  listQueryString = "",
}: VerbTenseTableProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string
    verb: string
  } | null>(null)
  const [bulkDeleteTarget, setBulkDeleteTarget] = useState<string[] | null>(null)

  const deleteMutation = useDeleteVerbTense()
  const bulkDeleteMutation = useBulkDeleteVerbTenses()
  const bulkToggleActiveMutation = useBulkToggleVerbTenseActive()

  const buildEditHref = (id: string) =>
    listQueryString ? `/verb-tense/${id}/edit?${listQueryString}` : `/verb-tense/${id}/edit`

  const toggleSelectAll = () => {
    if (selectedIds.length === items.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(items.map((item) => item.id))
    }
  }

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const handleBulkToggleActive = async (ids: string[], isActive: boolean) => {
    if (ids.length === 0) return
    await bulkToggleActiveMutation.mutateAsync(
      { ids, isActive },
      {
        onSuccess: (res: any) => {
          toast.success(`${res.updatedCount}টি প্রশ্ন ${isActive ? "অ্যাক্টিভ" : "ইনঅ্যাক্টিভ"} করা হয়েছে`)
          setSelectedIds([])
        },
        onError: (err: any) => {
          toast.error(err.message || "স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে")
        },
      }
    )
  }

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return
    setBulkDeleteTarget(selectedIds)
  }

  const handleConfirmBulkDelete = () => {
    if (!bulkDeleteTarget || bulkDeleteTarget.length === 0) return

    bulkDeleteMutation.mutate(
      { ids: bulkDeleteTarget },
      {
        onSuccess: (res) => {
          toast.success(`${res.deletedCount}টি প্রশ্ন সফলভাবে ডিলিট করা হয়েছে`)
          setSelectedIds([])
          setBulkDeleteTarget(null)
        },
        onError: (err) => {
          toast.error(err.message || "ডিলিট করতে সমস্যা হয়েছে")
        },
      }
    )
  }

  const handleConfirmDelete = () => {
    if (!deleteTarget) return
    deleteMutation.mutate(
      { id: deleteTarget.id },
      {
        onSuccess: () => {
          toast.success("Verb tense deleted successfully")
          setDeleteTarget(null)
        },
        onError: (err) => {
          toast.error(err.message || "Failed to delete verb tense")
        },
      }
    )
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
          <div
            key={i}
            className="h-40 w-full rounded-xl border border-border/50 bg-muted/20 animate-pulse"
          />
        ))}
      </div>
    )
  }

  if (isError) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-8 text-center text-destructive">
        <p className="font-semibold text-base">Failed to load verb tenses</p>
        <p className="text-xs mt-1 text-muted-foreground">
          Please check your network connection or try refreshing the page.
        </p>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/60 bg-muted/10 p-12 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary mb-4">
          <Feather className="h-6 w-6" />
        </div>
        <h3 className="text-lg font-semibold">No verb tense entries found</h3>
        <p className="mt-1 text-sm text-muted-foreground max-w-sm">
          Try adjusting your search criteria or create a new verb tense entry.
        </p>
        <Button asChild className="mt-6" size="sm">
          <Link href="/verb-tense/create">
            <Plus className="mr-2 h-4 w-4" />
            Create Verb Tense
          </Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <QuestionBulkToolbar
        totalCount={items.length}
        selectedIds={selectedIds}
        allSelected={items.length > 0 && selectedIds.length === items.length}
        onSelectAll={() => toggleSelectAll()}
        onBulkDelete={() => handleBulkDelete()}
        onBulkToggleActive={handleBulkToggleActive}
        isBulkUpdatingActive={bulkToggleActiveMutation.isPending}
      />

      {/* Cards */}
      <div className="space-y-3">
        {items.map((item, idx) => {
          const globalIndex = (page - 1) * limit + idx + 1
          const isSelected = selectedIds.includes(item.id)

          return (
            <div
              key={item.id}
              className={cn(
                "group relative rounded-xl border bg-card transition-all duration-200 hover:shadow-md",
                isSelected
                  ? "border-primary/50 bg-primary/[0.02] ring-1 ring-primary/20"
                  : "border-border/60 hover:border-border"
              )}
            >
              <div className="p-4 sm:p-5">
                <div className="flex flex-col md:flex-row justify-between items-start gap-4 sm:gap-5">
                  <div className="flex items-start gap-3 sm:gap-4 flex-1 min-w-0 w-full">
                    <div className="pt-0.5">
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => toggleSelect(item.id)}
                        aria-label={`Select verb tense ${globalIndex}`}
                      />
                    </div>

                    <div className="flex-1 min-w-0 space-y-3">
                      <QuestionCardHeader
                        globalIndex={globalIndex}
                        academicClassName={(item as any).subject?.classSubjects?.[0]?.academicClass?.nameBn || (item as any).subject?.classSubjects?.[0]?.academicClass?.nameEn || ""}
                        subjectName={item.subject?.nameBn || item.subject?.nameEn}
                        chapterName={
                          item.academicChapter?.nameBn ||
                          item.academicChapter?.nameEn
                        }
                      />

                    {/* Main Verb Presentation */}
                    {item.verb && (
                      <Link
                        href={buildEditHref(item.id)}
                        prefetch={true}
                        className="block font-headline text-lg sm:text-xl font-bold text-slate-900 dark:text-foreground leading-snug group-hover:text-indigo-600 transition-colors"
                      >
                        <RenderMath text={item.verb} isMath={/[\$\\]/.test(item.verb)} />
                      </Link>
                    )}

                    {/* Target Tense Forms Box */}
                    {(item.presentForm || item.pastForm || item.futureForm || item.content) && (
                      <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3.5 text-xs text-foreground leading-relaxed space-y-2">
                        {(item.presentForm || item.pastForm || item.futureForm) && (
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm font-body">
                            {item.presentForm && (
                              <span className="inline-flex items-center gap-1.5">
                                <span className="font-bold text-emerald-700 dark:text-emerald-400 text-[11px] font-headline">Present:</span>
                                <RenderMath text={item.presentForm} isMath={/[\$\\]/.test(item.presentForm)} />
                              </span>
                            )}
                            {item.pastForm && (
                              <span className="inline-flex items-center gap-1.5">
                                <span className="font-bold text-emerald-700 dark:text-emerald-400 text-[11px] font-headline">Past:</span>
                                <RenderMath text={item.pastForm} isMath={/[\$\\]/.test(item.pastForm)} />
                              </span>
                            )}
                            {item.futureForm && (
                              <span className="inline-flex items-center gap-1.5">
                                <span className="font-bold text-emerald-700 dark:text-emerald-400 text-[11px] font-headline">Future:</span>
                                <RenderMath text={item.futureForm} isMath={/[\$\\]/.test(item.futureForm)} />
                              </span>
                            )}
                          </div>
                        )}
                        {item.content && (
                          <div className="flex items-start gap-2 text-xs text-muted-foreground">
                            <span className="font-bold text-emerald-700 dark:text-emerald-400 shrink-0 text-[11px] font-headline">
                              নোট:
                            </span>
                            <RenderMath text={item.content} isMath={/[\$\\]/.test(item.content)} />
                          </div>
                        )}
                      </div>
                    )}

                    <QuestionCardFooter
                      source={item.source}
                      session={item.session}
                      references={item.reference}
                    />
                    </div>
                  </div>

                  <QuestionCardActions
                    editHref={buildEditHref(item.id)}
                    onDelete={() =>
                      setDeleteTarget({ id: item.id, verb: item.verb })
                    }
                    editTitle="Edit Verb Tense"
                    deleteTitle="Delete Verb Tense"
                  />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <ConfirmDeleteDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="ক্রিয়ার কাল ডিলিট করতে চান?"
        itemName={deleteTarget?.verb}
        warningText="এই প্রশ্নটি ডিলিট করলে এটি স্থায়ীভাবে মুছে যাবে। এটি আর ফেরানো সম্ভব নয়।"
        isLoading={deleteMutation.isPending}
      />

      <ConfirmDeleteDialog
        isOpen={Boolean(bulkDeleteTarget && bulkDeleteTarget.length > 0)}
        onClose={() => setBulkDeleteTarget(null)}
        onConfirm={handleConfirmBulkDelete}
        title={`${bulkDeleteTarget?.length ?? 0}টি ক্রিয়ার কাল ডিলিট নিশ্চিত করুন`}
        itemName={`${bulkDeleteTarget?.length ?? 0}টি নির্বাচিত প্রশ্ন`}
        warningText="নির্বাচিত সকল প্রশ্ন স্থায়ীভাবে মুছে যাবে। এটি আর ফেরানো সম্ভব নয়।"
        isLoading={bulkDeleteMutation.isPending}
      />
    </div>
  )
}
