"use client"
import { QuestionBulkToolbar } from "@/components/shared/question-bulk-toolbar"

import { useState } from "react"
import Link from "next/link"
import { TableProperties, Plus, Trash2 } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { Badge } from "@workspace/ui/components/badge"
import { toast } from "@workspace/ui/components/sonner"
import {
  ConfirmDeleteDialog,
  QuestionCardHeader,
  QuestionCardFooter,
  QuestionCardActions,
} from "@/components/shared"
import { cn } from "@workspace/ui/lib/utils"
import { QUESTION_DIFFICULTY } from "@workspace/utils"
import {
  useDeleteSubstitutionTable,
  useBulkDeleteSubstitutionTables,
  useBulkToggleSubstitutionTableActive,
} from "../services/use-substitution-tables"

export interface SubstitutionTableItem {
  id: string
  columnA: string[]
  columnB: string[]
  columnC: string[]
  answers?: string[]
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
}

/**
 * Renders the 3 columns of a substitution table in a clean bordered grid
 */
export function SubstitutionTableGrid({
  columnA = [],
  columnB = [],
  columnC = [],
}: {
  columnA: string[]
  columnB: string[]
  columnC: string[]
}) {
  const maxRows = Math.max(columnA.length, columnB.length, columnC.length, 1)

  return (
    <div className="w-full overflow-x-auto rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-card">
      <table className="w-full border-collapse text-left text-xs sm:text-sm">
        <thead>
          <tr className="bg-slate-50/80 dark:bg-white/[0.03] border-b border-slate-200/80 dark:border-white/[0.08]">
            <th className="px-3.5 py-2 font-bold text-indigo-600 dark:text-primary border-r border-slate-200/80 dark:border-white/[0.08] w-1/3 text-xs uppercase tracking-wider font-headline">
              Column A
            </th>
            <th className="px-3.5 py-2 font-bold text-indigo-600 dark:text-primary border-r border-slate-200/80 dark:border-white/[0.08] w-1/3 text-xs uppercase tracking-wider font-headline">
              Column B
            </th>
            <th className="px-3.5 py-2 font-bold text-indigo-600 dark:text-primary w-1/3 text-xs uppercase tracking-wider font-headline">
              Column C
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200/60 dark:divide-white/[0.06]">
          {Array.from({ length: maxRows }).map((_, idx) => (
            <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-white/[0.02]">
              <td className="px-3.5 py-2 border-r border-slate-200/80 dark:border-white/[0.08] text-slate-800 dark:text-slate-200 font-body align-top">
                {columnA[idx] || "—"}
              </td>
              <td className="px-3.5 py-2 border-r border-slate-200/80 dark:border-white/[0.08] text-slate-800 dark:text-slate-200 font-body align-top">
                {columnB[idx] || "—"}
              </td>
              <td className="px-3.5 py-2 text-slate-800 dark:text-slate-200 font-body align-top">
                {columnC[idx] || "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

interface SubstitutionTablesTableProps {
  items: SubstitutionTableItem[]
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

export function SubstitutionTablesTable({
  items,
  isLoading,
  isError,
  page = 1,
  limit = 10,
  listQueryString = "",
}: SubstitutionTablesTableProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string
    snippet: string
  } | null>(null)
  const [bulkDeleteTarget, setBulkDeleteTarget] = useState<string[] | null>(null)

  const deleteMutation = useDeleteSubstitutionTable()
  const bulkDeleteMutation = useBulkDeleteSubstitutionTables()
  const bulkToggleActiveMutation = useBulkToggleSubstitutionTableActive()

  const buildEditHref = (id: string) =>
    listQueryString
      ? `/substitution-tables/${id}/edit?${listQueryString}`
      : `/substitution-tables/${id}/edit`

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
          toast.success("Substitution table deleted successfully")
          setDeleteTarget(null)
        },
        onError: (err) => {
          toast.error(err.message || "Failed to delete substitution table")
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
        <p className="font-semibold text-base">
          Failed to load substitution tables
        </p>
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
          <TableProperties className="h-6 w-6" />
        </div>
        <h3 className="text-lg font-semibold">No substitution tables found</h3>
        <p className="mt-1 text-sm text-muted-foreground max-w-sm">
          Try adjusting your search criteria or create a new substitution table.
        </p>
        <Button asChild className="mt-6" size="sm">
          <Link href="/substitution-tables/create">
            <Plus className="mr-2 h-4 w-4" />
            Create Substitution Table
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
      <div className="grid grid-cols-1 gap-4 sm:gap-6">
        {items.map((item, idx) => {
          const globalIndex = (page - 1) * limit + idx + 1
          const isSelected = selectedIds.includes(item.id)
          const itemSnippet =
            item.columnA?.[0] || `Substitution Table #${globalIndex}`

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
                <div className="flex items-start gap-3 md:gap-4 flex-1 min-w-0 w-full">
                  <div className="pt-0.5 shrink-0">
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => toggleSelect(item.id)}
                      aria-label={`Select table ${globalIndex}`}
                    />
                  </div>

                  <div className="flex-1 min-w-0 space-y-4">
                    <QuestionCardHeader
                      globalIndex={globalIndex}
                      academicClassName={(item as any).subject?.classSubjects?.[0]?.academicClass?.nameBn || (item as any).subject?.classSubjects?.[0]?.academicClass?.nameEn || ""}
                      subjectName={item.subject?.nameBn || item.subject?.nameEn}
                    />

                    <Link href={buildEditHref(item.id)} prefetch={true} className="block">
                      <SubstitutionTableGrid
                        columnA={item.columnA}
                        columnB={item.columnB}
                        columnC={item.columnC}
                      />
                    </Link>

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
                    setDeleteTarget({
                      id: item.id,
                      snippet: itemSnippet,
                    })
                  }
                  editTitle="Edit Substitution Table"
                  deleteTitle="Delete Substitution Table"
                />
              </div>
            </div>
          )
        })}
      </div>

      <ConfirmDeleteDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Substitution Table ডিলিট করতে চান?"
        itemName={deleteTarget?.snippet}
        warningText="এই প্রশ্নটি ডিলিট করলে এটি স্থায়ীভাবে মুছে যাবে। এটি আর ফেরানো সম্ভব নয়।"
        isLoading={deleteMutation.isPending}
      />

      <ConfirmDeleteDialog
        isOpen={Boolean(bulkDeleteTarget && bulkDeleteTarget.length > 0)}
        onClose={() => setBulkDeleteTarget(null)}
        onConfirm={handleConfirmBulkDelete}
        title={`${bulkDeleteTarget?.length ?? 0}টি Substitution Table ডিলিট নিশ্চিত করুন`}
        itemName={`${bulkDeleteTarget?.length ?? 0}টি নির্বাচিত প্রশ্ন`}
        warningText="নির্বাচিত সকল প্রশ্ন স্থায়ীভাবে মুছে যাবে। এটি আর ফেরানো সম্ভব নয়।"
        isLoading={bulkDeleteMutation.isPending}
      />
    </div>
  )
}
