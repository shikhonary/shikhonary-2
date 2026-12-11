"use client"

import { useState } from "react"
import Link from "next/link"
import { BookOpenCheck, Plus, Upload } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { toast } from "@workspace/ui/components/sonner"
import { PageHeader } from "@/components/shared/page-header"
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog"
import {
  useUnseenComprehensionList,
  useUnseenComprehensionStats,
  useAcademicClassesForSelection,
  useSubjectsForSelection,
  useChaptersForSelection,
  useDeleteUnseenComprehension,
  useBulkDeleteUnseenComprehensions,
  useBulkToggleUnseenComprehensionActive,
} from "../services/use-unseen-comprehension"
import { useUnseenComprehensionSearchParams } from "../hooks/use-unseen-comprehension-search-params"
import { UnseenComprehensionStatsCards } from "./unseen-comprehension-stats-cards"
import { UnseenComprehensionFilters } from "./unseen-comprehension-filters"
import { UnseenComprehensionTable } from "./unseen-comprehension-table"

export function UnseenComprehensionListView() {
  const [params, setParams] = useUnseenComprehensionSearchParams()
  const bulkToggleActiveMutation = useBulkToggleUnseenComprehensionActive()

  const handleBulkToggleActive = async (ids: string[], isActive: boolean) => {
    try {
      const res = await bulkToggleActiveMutation.mutateAsync({ ids, isActive })
      toast.success(`${res.updatedCount}টি প্যাসেজ ${isActive ? "অ্যাক্টিভ" : "ইনঅ্যাক্টিভ"} করা হয়েছে`)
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

  const deleteMutation = useDeleteUnseenComprehension()
  const bulkDeleteMutation = useBulkDeleteUnseenComprehensions()

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteMutation.mutateAsync({ id: deleteTarget.id })
      toast.success("আনসিন প্যাসেজটি সফলভাবে মুছে ফেলা হয়েছে।")
      setDeleteTarget(null)
    } catch (err: any) {
      toast.error(err.message || "আনসিন প্যাসেজ ডিলিট করা সম্ভব হয়নি")
    }
  }

  const handleConfirmBulkDelete = async () => {
    if (!bulkDeleteTarget) return
    try {
      const res = await bulkDeleteMutation.mutateAsync({ ids: bulkDeleteTarget })
      toast.success(`সফলভাবে ${res.deletedCount}টি আনসিন প্যাসেজ মুছে ফেলা হয়েছে।`)
      setBulkDeleteTarget(null)
    } catch (err: any) {
      toast.error(err.message || "আনসিন প্যাসেজ ডিলিট করা সম্ভব হয়নি")
    }
  }

  const { data: statsData, isLoading: isStatsLoading } = useUnseenComprehensionStats(
    params.subjectId !== "All"
      ? {
          subjectId: params.subjectId,
          academicChapterId: params.chapterId !== "All" ? params.chapterId : undefined,
        }
      : undefined
  )

  const { data: listData, isLoading: isListLoading, isError } = useUnseenComprehensionList({
    page: params.page,
    limit: params.limit,
    query: params.query || undefined,
    subjectId: params.subjectId !== "All" ? params.subjectId : undefined,
    academicChapterId: params.chapterId !== "All" ? params.chapterId : undefined,
    subQuestionType: params.subQuestionType !== "All" ? (params.subQuestionType as any) : undefined,
    difficulty: params.difficulty !== "All" ? params.difficulty : undefined,
    isActive: params.isActive === "ACTIVE" ? true : params.isActive === "INACTIVE" ? false : undefined,
    sort: params.sort !== "All" ? params.sort : undefined,
  })

  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto space-y-6 sm:space-y-8 animate-in fade-in duration-200">
      <PageHeader
        title="আনসিন কম্প্রিহেনশন (Unseen Passage)"
        description="শ্রেণি ও বিষয়ভিত্তিক আনসিন প্যাসেজ, ইনফরমেশন ট্রান্সফার টেবিল, সারাংশ ও অন্যান্য প্রশ্ন পরিচালনা করুন।"
        icon={BookOpenCheck}
        badge={{ label: "Unseen Comprehension", variant: "indigo" }}
        action={{
          label: "নতুন আনসিন যোগ করুন",
          href: "/unseen-comprehensions/create",
          icon: Plus,
        }}
      >
        <Button
          asChild
          variant="outline"
          className="h-10 px-4 rounded-xl border-slate-200 dark:border-white/[0.08] hover:bg-slate-50 dark:hover:bg-white/[0.04] text-foreground font-semibold text-xs sm:text-sm gap-2"
        >
          <Link href="/unseen-comprehensions/import" prefetch={true}>
            <Upload className="w-4 h-4" />
            <span>JSON ইমপোর্ট</span>
          </Link>
        </Button>
      </PageHeader>

      <UnseenComprehensionStatsCards
        total={statsData?.total}
        active={statsData?.active}
        inactive={statsData?.inactive}
        hardCount={statsData?.byDifficulty?.hard}
        isLoading={isStatsLoading}
      />

      <UnseenComprehensionFilters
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
        selectedSubQuestionType={params.subQuestionType}
        onSubQuestionTypeChange={(subQuestionType) => setParams({ subQuestionType, page: 1 })}
        selectedDifficulty={params.difficulty}
        onDifficultyChange={(difficulty) => setParams({ difficulty, page: 1 })}
        selectedIsActive={params.isActive}
        onIsActiveChange={(isActive) => setParams({ isActive, page: 1 })}
        selectedSort={params.sort}
        onSortChange={(sort) => setParams({ sort: sort as any, page: 1 })}
      />

      <UnseenComprehensionTable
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
        title="আনসিন প্যাসেজ ডিলিট করতে চান?"
        itemName={deleteTarget?.snippet}
        warningText="এই আনসিন প্যাসেজটি ডিলিট করলে এটি তালিকা থেকে মুছে যাবে।"
        isLoading={deleteMutation.isPending}
      />

      <ConfirmDeleteDialog
        isOpen={Boolean(bulkDeleteTarget && bulkDeleteTarget.length > 0)}
        onClose={() => setBulkDeleteTarget(null)}
        onConfirm={handleConfirmBulkDelete}
        title={`${bulkDeleteTarget?.length ?? 0}টি আনসিন প্যাসেজ ডিলিট নিশ্চিত করুন`}
        itemName={`${bulkDeleteTarget?.length ?? 0}টি নির্বাচিত প্যাসেজ`}
        warningText="নির্বাচিত সকল আনসিন প্যাসেজ মুছে যাবে।"
        isLoading={bulkDeleteMutation.isPending}
      />
    </div>
  )
}
