"use client"

import { useState } from "react"
import Link from "next/link"
import {
  usePunctuationList,
  usePunctuationStats,
  useAcademicClassesForSelection,
  useSubjectsForSelection,
  useChaptersForSelection,
  useDeletePunctuation,
  useBulkDeletePunctuation,
  useBulkTogglePunctuationActive,
} from "../services/use-punctuation"
import { usePunctuationSearchParams } from "../hooks/use-punctuation-search-params"
import { PageHeader } from "@/components/shared/page-header"
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog"
import { Button } from "@workspace/ui/components/button"
import { toast } from "@workspace/ui/components/sonner"
import { Quote, Plus, Upload } from "lucide-react"
import { PunctuationStatsCards } from "./punctuation-stats-cards"
import { PunctuationFilters } from "./punctuation-filters"
import { PunctuationTable } from "./punctuation-table"

export function PunctuationListView() {
  const [params, setParams] = usePunctuationSearchParams()
  const bulkToggleActiveMutation = useBulkTogglePunctuationActive()

  const handleBulkToggleActive = async (ids: string[], isActive: boolean) => {
    try {
      const res = await bulkToggleActiveMutation.mutateAsync({ ids, isActive })
      toast.success(`${res.updatedCount}টি প্রশ্ন ${isActive ? "অ্যাক্টিভ" : "ইনঅ্যাক্টিভ"} করা হয়েছে`)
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
  const { data: chapters = [] } = useChaptersForSelection(
    selectedSubjectId !== "All" ? { subjectId: selectedSubjectId } : undefined
  )

  const [deleteTarget, setDeleteTarget] = useState<{ id: string; snippet: string } | null>(null)
  const [bulkDeleteTarget, setBulkDeleteTarget] = useState<string[] | null>(null)

  const deleteMutation = useDeletePunctuation()
  const bulkDeleteMutation = useBulkDeletePunctuation()

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteMutation.mutateAsync({ id: deleteTarget.id })
      toast.success("যতিচিহ্ন প্রশ্নটি সফলভাবে মুছে ফেলা হয়েছে।")
      setDeleteTarget(null)
    } catch (err: any) {
      toast.error(err.message || "যতিচিহ্ন ডিলিট করা সম্ভব হয়নি")
    }
  }

  const handleConfirmBulkDelete = async () => {
    if (!bulkDeleteTarget) return
    try {
      const res = await bulkDeleteMutation.mutateAsync({ ids: bulkDeleteTarget })
      toast.success(`সফলভাবে ${res.deletedCount}টি যতিচিহ্ন প্রশ্ন মুছে ফেলা হয়েছে।`)
      setBulkDeleteTarget(null)
    } catch (err: any) {
      toast.error(err.message || "যতিচিহ্ন ডিলিট করা সম্ভব হয়নি")
    }
  }

  const { data: statsData, isLoading: isStatsLoading } = usePunctuationStats(
    params.subjectId !== "All"
      ? {
          subjectId: params.subjectId,
          chapterId: params.chapterId !== "All" ? params.chapterId : undefined,
        }
      : undefined
  )

  const { data: listData, isLoading: isListLoading, isError } = usePunctuationList({
    page: params.page,
    limit: params.limit,
    query: params.query || undefined,
    subjectId: params.subjectId !== "All" ? params.subjectId : undefined,
    chapterId: params.chapterId !== "All" ? params.chapterId : undefined,
    difficulty: params.difficulty !== "All" ? params.difficulty : undefined,
    isActive: params.isActive === "ACTIVE" ? true : params.isActive === "INACTIVE" ? false : undefined,
    sort: params.sort !== "All" ? params.sort : undefined,
  })

  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto space-y-6 sm:space-y-8 animate-in fade-in duration-200">
      <PageHeader
        title="যতিচিহ্ন প্রশ্ন ব্যাংক (Punctuation)"
        description="শ্রেণি ও বিষয়ভিত্তিক যতিচিহ্ন ও ক্যাপিটালাইজেশন অনুচ্ছেদ, বাক্য, উত্তর এবং রেফারেন্স পরিচালনা করুন।"
        icon={Quote}
        badge={{ label: "Punctuation", variant: "indigo" }}
        action={{
          label: "নতুন প্রশ্ন যোগ করুন",
          href: "/punctuation/create",
          icon: Plus,
        }}
      >
        <Button
          asChild
          variant="outline"
          className="h-10 px-4 rounded-xl border-slate-200 dark:border-white/[0.08] hover:bg-slate-50 dark:hover:bg-white/[0.04] text-foreground font-semibold text-xs sm:text-sm gap-2"
        >
          <Link href="/punctuation/import" prefetch={true}>
            <Upload className="w-4 h-4" />
            <span>JSON ইমপোর্ট</span>
          </Link>
        </Button>
      </PageHeader>

      <PunctuationStatsCards
        totalCount={statsData?.totalCount}
        activeCount={statsData?.activeCount}
        inactiveCount={statsData?.inactiveCount}
        difficultyCounts={statsData?.difficultyCounts}
        isLoading={isStatsLoading}
      />

      <PunctuationFilters
        searchQuery={params.query}
        onSearchChange={(query) => setParams({ query, page: 1 })}
        selectedAcademicClassId={selectedAcademicClassId}
        onAcademicClassChange={(clsId) => {
          setParams({ classId: clsId, subjectId: "All", chapterId: "All", page: 1 })
        }}
        academicClasses={academicClasses}
        selectedSubjectId={selectedSubjectId}
        onSubjectChange={(subjectId) => setParams({ subjectId, chapterId: "All", page: 1 })}
        subjects={subjects}
        selectedChapterId={params.chapterId}
        onChapterChange={(chapterId) => setParams({ chapterId, page: 1 })}
        chapters={chapters}
        selectedDifficulty={params.difficulty}
        onDifficultyChange={(difficulty) => setParams({ difficulty, page: 1 })}
        selectedIsActive={params.isActive}
        onIsActiveChange={(isActive) => setParams({ isActive, page: 1 })}
        selectedSort={params.sort}
        onSortChange={(sort) => setParams({ sort: sort as any, page: 1 })}
      />

      <PunctuationTable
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
        title="যতিচিহ্ন প্রশ্ন ডিলিট করতে চান?"
        itemName={deleteTarget?.snippet}
        warningText="এই প্রশ্নটি ডিলিট করলে এটি প্রশ্ন ব্যাংক থেকে স্থায়ীভাবে মুছে যাবে।"
        isLoading={deleteMutation.isPending}
      />

      <ConfirmDeleteDialog
        isOpen={Boolean(bulkDeleteTarget && bulkDeleteTarget.length > 0)}
        onClose={() => setBulkDeleteTarget(null)}
        onConfirm={handleConfirmBulkDelete}
        title={`${bulkDeleteTarget?.length ?? 0}টি যতিচিহ্ন প্রশ্ন ডিলিট নিশ্চিত করুন`}
        itemName={`${bulkDeleteTarget?.length ?? 0}টি নির্বাচিত প্রশ্ন`}
        warningText="নির্বাচিত সকল প্রশ্ন স্থায়ীভাবে মুছে যাবে। এটি আর ফেরানো সম্ভব নয়।"
        isLoading={bulkDeleteMutation.isPending}
      />
    </div>
  )
}
