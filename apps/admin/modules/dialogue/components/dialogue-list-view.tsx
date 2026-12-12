"use client"

import { useState } from "react"
import Link from "next/link"
import {
  useDialogueList,
  useDialogueStats,
  useAcademicClassesForSelection,
  useSubjectsForSelection,
  useDeleteDialogue,
  useBulkDeleteDialogues,
  useBulkToggleDialogueActive,
} from "../services/use-dialogue"
import { useDialogueSearchParams } from "../hooks/use-dialogue-search-params"
import { PageHeader } from "@/components/shared/page-header"
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog"
import { Button } from "@workspace/ui/components/button"
import { toast } from "@workspace/ui/components/sonner"
import { MessageSquare, Plus, Upload } from "lucide-react"
import { DialogueStatsCards } from "./dialogue-stats-cards"
import { DialogueFilters } from "./dialogue-filters"
import { DialogueTable } from "./dialogue-table"

export function DialogueListView() {
  const [params, setParams] = useDialogueSearchParams()
  const bulkToggleActiveMutation = useBulkToggleDialogueActive()

  const handleBulkToggleActive = async (ids: string[], isActive: boolean) => {
    try {
      const res = await bulkToggleActiveMutation.mutateAsync({ ids, isActive })
      toast.success(`${res.updatedCount}টি ডায়ালগ ${isActive ? "অ্যাক্টিভ" : "ইনঅ্যাক্টিভ"} করা হয়েছে`)
    } catch (err: any) {
      toast.error(err.message || "স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে")
    }
  }

  const selectedAcademicClassId = params.classId || "All"
  const selectedSubjectId = params.subjectId || "All"

  const { data: academicClasses = [] } = useAcademicClassesForSelection()
  const { data: subjects = [] } = useSubjectsForSelection(
    selectedAcademicClassId !== "All" ? { academicClassId: selectedAcademicClassId } : undefined
  )

  const [deleteTarget, setDeleteTarget] = useState<{ id: string; snippet: string } | null>(null)
  const [bulkDeleteTarget, setBulkDeleteTarget] = useState<string[] | null>(null)

  const deleteMutation = useDeleteDialogue()
  const bulkDeleteMutation = useBulkDeleteDialogues()

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteMutation.mutateAsync({ id: deleteTarget.id })
      toast.success("ডায়ালগটি সফলভাবে মুছে ফেলা হয়েছে।")
      setDeleteTarget(null)
    } catch (err: any) {
      toast.error(err.message || "ডায়ালগ ডিলিট করা সম্ভব হয়নি")
    }
  }

  const handleConfirmBulkDelete = async () => {
    if (!bulkDeleteTarget) return
    try {
      const res = await bulkDeleteMutation.mutateAsync({ ids: bulkDeleteTarget })
      toast.success(`সফলভাবে ${res.deletedCount}টি ডায়ালগ মুছে ফেলা হয়েছে।`)
      setBulkDeleteTarget(null)
    } catch (err: any) {
      toast.error(err.message || "ডায়ালগ ডিলিট করা সম্ভব হয়নি")
    }
  }

  const { data: statsData, isLoading: isStatsLoading } = useDialogueStats(
    params.subjectId !== "All" || params.classId !== "All"
      ? {
          academicClassId: params.classId !== "All" ? params.classId : undefined,
          subjectId: params.subjectId !== "All" ? params.subjectId : undefined,
        }
      : undefined
  )

  const { data: listData, isLoading: isListLoading, isError } = useDialogueList({
    page: params.page,
    limit: params.limit,
    query: params.query || undefined,
    academicClassId: params.classId !== "All" ? params.classId : undefined,
    subjectId: params.subjectId !== "All" ? params.subjectId : undefined,
    difficulty: params.difficulty !== "All" ? params.difficulty : undefined,
    isActive: params.isActive === "ACTIVE" ? true : params.isActive === "INACTIVE" ? false : undefined,
    sort: params.sort !== "All" ? params.sort : undefined,
  })

  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto space-y-6 sm:space-y-8 animate-in fade-in duration-200">
      <PageHeader
        title="ডায়ালগ ব্যাংক (Dialogue)"
        description="ডায়ালগ / সংলাপ রচনার বিষয় ও রেফারেন্স পরিচালনা করুন।"
        icon={MessageSquare}
        badge={{ label: "Dialogue", variant: "indigo" }}
        action={{
          label: "নতুন ডায়ালগ যোগ করুন",
          href: "/dialogues/create",
          icon: Plus,
        }}
      >
        <Button
          asChild
          variant="outline"
          className="h-10 px-4 rounded-xl border-slate-200 dark:border-white/[0.08] hover:bg-slate-50 dark:hover:bg-white/[0.04] text-foreground font-semibold text-xs sm:text-sm gap-2"
        >
          <Link href="/dialogues/import" prefetch={true}>
            <Upload className="w-4 h-4" />
            <span>JSON ইমপোর্ট</span>
          </Link>
        </Button>
      </PageHeader>

      <DialogueStatsCards
        totalCount={statsData?.totalCount}
        activeCount={statsData?.activeCount}
        inactiveCount={statsData?.inactiveCount}
        mediumCount={statsData?.difficultyCounts?.MEDIUM}
        isLoading={isStatsLoading}
      />

      <DialogueFilters
        searchQuery={params.query}
        onSearchChange={(query) => setParams({ query, page: 1 })}
        selectedAcademicClassId={selectedAcademicClassId}
        onAcademicClassChange={(clsId) => {
          setParams({ classId: clsId, subjectId: "All", page: 1 })
        }}
        academicClasses={academicClasses}
        selectedSubjectId={selectedSubjectId}
        onSubjectChange={(subjectId) => setParams({ subjectId, page: 1 })}
        subjects={subjects}
        selectedDifficulty={params.difficulty}
        onDifficultyChange={(difficulty) => setParams({ difficulty, page: 1 })}
        selectedIsActive={params.isActive}
        onIsActiveChange={(isActive) => setParams({ isActive, page: 1 })}
        selectedSort={params.sort}
        onSortChange={(sort) => setParams({ sort: sort as any, page: 1 })}
      />

      <DialogueTable
        onBulkToggleActive={handleBulkToggleActive}
        isBulkUpdatingActive={bulkToggleActiveMutation.isPending}
        items={(listData?.items ?? []) as any}
        isLoading={isListLoading}
        isError={isError}
        currentPage={params.page}
        itemsPerPage={params.limit}
        totalItems={listData?.totalItems ?? 0}
        totalPages={listData?.totalPages ?? 1}
        onPageChange={(page) => setParams({ page })}
        onLimitChange={(limit) => setParams({ limit, page: 1 })}
        onDelete={(id, snippet) => setDeleteTarget({ id, snippet })}
        onBulkDelete={(ids) => setBulkDeleteTarget(ids)}
      />

      <ConfirmDeleteDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="ডায়ালগ ডিলিট করতে চান?"
        itemName={deleteTarget?.snippet}
        warningText="এই ডায়ালগটি ডিলিট করলে এটি প্রশ্ন ব্যাংক থেকে স্থায়ীভাবে মুছে যাবে।"
        isLoading={deleteMutation.isPending}
      />

      <ConfirmDeleteDialog
        isOpen={Boolean(bulkDeleteTarget && bulkDeleteTarget.length > 0)}
        onClose={() => setBulkDeleteTarget(null)}
        onConfirm={handleConfirmBulkDelete}
        title={`${bulkDeleteTarget?.length ?? 0}টি ডায়ালগ ডিলিট নিশ্চিত করুন`}
        itemName={`${bulkDeleteTarget?.length ?? 0}টি নির্বাচিত ডায়ালগ`}
        warningText="নির্বাচিত সকল ডায়ালগ স্থায়ীভাবে মুছে যাবে।"
        isLoading={bulkDeleteMutation.isPending}
      />
    </div>
  )
}
