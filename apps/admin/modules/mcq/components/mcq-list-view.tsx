"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  useMcqsList,
  useMcqStats,
  useAcademicClassesForSelection,
  useSubjectsForSelection,
  useChaptersForSelection,
  useDeleteMcq,
  useBulkDeleteMcqs,
  useBulkToggleMcqActive,
  useBulkUpdateMcqSource,
  useUpdateMcq,
  useResolveMcqReport,
  useAssignMcqReport,
} from "../services/use-mcq"
import { useApplySpellingFixAction } from "@/modules/content-tracker/services/use-content-tracker"
import { PageHeader } from "@/components/shared/page-header"
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog"
import { ChangeSourceDialog } from "@/components/shared/change-source-dialog"
import { ResolveReportDialog } from "@/components/shared/resolve-report-dialog"
import { AssignReportDialog } from "@/components/shared/assign-report-dialog"
import { Button } from "@workspace/ui/components/button"
import { toast } from "@workspace/ui/components/sonner"
import { toBengaliDigits } from "@workspace/utils"
import { HelpCircle, Plus, Upload } from "lucide-react"
import { McqStatsCards } from "./mcq-stats-cards"
import { McqFilters } from "./mcq-filters"
import { McqTable, type McqItem } from "./mcq-table"
import { useMcqSearchParams } from "../hooks/use-mcq-search-params"

export function McqListView() {
  const [selectedAcademicClassId, setSelectedAcademicClassId] = useState<string>("All")
  const { data: academicClasses = [] } = useAcademicClassesForSelection()

  const [
    {
      query: searchQuery,
      subjectId: selectedSubjectId,
      chapterId: selectedChapterId,
      board: selectedBoard,
      type: selectedType,
      isActive: selectedIsActive,
      hasReport: selectedHasReport,
      sort: selectedSort,
      page: currentPage,
      limit,
    },
    setSearchParams,
  ] = useMcqSearchParams()

  const searchParams = useSearchParams()
  const queryString = searchParams?.toString()
  const buildEditHref = (id: string) =>
    queryString ? `/mcqs/${id}/edit?${queryString}` : `/mcqs/${id}/edit`

  const handleAcademicClassChange = (classId: string) => {
    setSelectedAcademicClassId(classId)
    setSearchParams({
      subjectId: "All",
      chapterId: "All",
      board: "All",
      page: 1,
    })
  }

  // Local state for delete dialogs (replaces Zustand delete modal store)
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; question: string } | null>(null)
  const [bulkDeleteTarget, setBulkDeleteTarget] = useState<string[] | null>(null)
  const [bulkSourceTarget, setBulkSourceTarget] = useState<string[] | null>(null)
  const [resolveTarget, setResolveTarget] = useState<McqItem | null>(null)
  const [assignTarget, setAssignTarget] = useState<McqItem | null>(null)

  const deleteMutation = useDeleteMcq()
  const bulkDeleteMutation = useBulkDeleteMcqs()
  const bulkToggleActiveMutation = useBulkToggleMcqActive()
  const bulkUpdateSourceMutation = useBulkUpdateMcqSource()
  const updateMcqMutation = useUpdateMcq()
  const resolveMcqMutation = useResolveMcqReport()
  const assignMcqMutation = useAssignMcqReport()
  const { applySpellingFix: handleApplySpellingFix, isApplyingFix } =
    useApplySpellingFixAction(() => setResolveTarget(null))

  const handleConfirmResolve = async (resolvedNote?: string) => {
    if (!resolveTarget) return
    try {
      await resolveMcqMutation.mutateAsync({
        mcqId: resolveTarget.id,
        resolvedNote,
      })
      toast.success("MCQ রিপোর্টটি সফলভাবে সমাধান করা হয়েছে।")
      setResolveTarget(null)
    } catch (err: any) {
      toast.error(err.message || "রিপোর্ট সমাধান করতে সমস্যা হয়েছে")
    }
  }

  const handleConfirmAssign = async ({
    assigneeId,
    note,
    reportId,
  }: {
    assigneeId: string
    note?: string
    reportId?: string
  }) => {
    if (!assignTarget) return
    try {
      await assignMcqMutation.mutateAsync({
        mcqId: assignTarget.id,
        assignedToId: assigneeId,
        reportId,
        note,
      })
      toast.success("রিপোর্টের দায়িত্ব সফলভাবে অর্পণ (Assign) করা হয়েছে।")
      setAssignTarget(null)
    } catch (err: any) {
      toast.error(err.message || "রিপোর্ট অ্যাসাইন করতে সমস্যা হয়েছে")
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteMutation.mutateAsync({ id: deleteTarget.id })
      toast.success("MCQ প্রশ্নটি সফলভাবে মুছে ফেলা হয়েছে।")
      setDeleteTarget(null)
    } catch (err: any) {
      toast.error(err.message || "MCQ ডিলিট করা সম্ভব হয়নি")
    }
  }

  const handleConfirmBulkDelete = async () => {
    if (!bulkDeleteTarget) return
    try {
      const res = await bulkDeleteMutation.mutateAsync({ ids: bulkDeleteTarget })
      toast.success(`সফলভাবে ${res.deletedCount}টি MCQ মুছে ফেলা হয়েছে।`)
      setBulkDeleteTarget(null)
    } catch (err: any) {
      toast.error(err.message || "MCQ ডিলিট করা সম্ভব হয়নি")
    }
  }

  const handleBulkToggleActive = async (ids: string[], isActive: boolean) => {
    try {
      const res = await bulkToggleActiveMutation.mutateAsync({ ids, isActive })
      toast.success(
        isActive
          ? `সফলভাবে ${toBengaliDigits(res.updatedCount)}টি MCQ অ্যাক্টিভ করা হয়েছে।`
          : `সফলভাবে ${toBengaliDigits(res.updatedCount)}টি MCQ ইনঅ্যাক্টিভ করা হয়েছে।`
      )
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "MCQ স্ট্যাটাস পরিবর্তন করা সম্ভব হয়নি")
      throw err
    }
  }

  const handleConfirmBulkChangeSource = async (source: string) => {
    if (!bulkSourceTarget || bulkSourceTarget.length === 0) return
    try {
      const res = await bulkUpdateSourceMutation.mutateAsync({
        ids: bulkSourceTarget,
        source,
      })
      toast.success(
        `সফলভাবে ${toBengaliDigits(res.updatedCount)}টি MCQ-এর উৎস "${res.source}" করা হয়েছে।`
      )
      setBulkSourceTarget(null)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "MCQ-এর উৎস পরিবর্তন করা সম্ভব হয়নি")
    }
  }

  const handleUpdateAnswer = async (id: string, answer: string) => {
    try {
      await updateMcqMutation.mutateAsync({ id, answer })
      toast.success("MCQ-এর সঠিক উত্তর সফলভাবে আপডেট করা হয়েছে।")
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "সঠিক উত্তর আপডেট করা সম্ভব হয়নি")
    }
  }

  // Query MCQs list with search & filters
  const { data: mcqsData, isLoading, isError } = useMcqsList({
    limit,
    page: currentPage,
    query: searchQuery || undefined,
    subjectId: selectedSubjectId !== "All" ? selectedSubjectId : undefined,
    chapterId: selectedChapterId !== "All" ? selectedChapterId : undefined,
    board: selectedBoard !== "All" ? selectedBoard : undefined,
    type: selectedType !== "All" ? selectedType : undefined,
    isActive: selectedIsActive !== "All" ? selectedIsActive : undefined,
    hasReport: selectedHasReport !== "All" ? selectedHasReport : undefined,
    sort: selectedSort,
  })

  // Fetch Board + Reference combinations (scoped by subject / chapter if selected)
  const { data: boardYearsData } = useQuery({
    ...trpc.mcq.boardYears.queryOptions({
      subjectId: selectedSubjectId !== "All" ? selectedSubjectId : undefined,
      chapterId: selectedChapterId !== "All" ? selectedChapterId : undefined,
    }),
  })
  const boardYears = boardYearsData ?? []

  // Query MCQ stats
  const { data: statsData } = useMcqStats(
    selectedSubjectId !== "All" || selectedChapterId !== "All"
      ? {
          subjectId: selectedSubjectId !== "All" ? selectedSubjectId : undefined,
          chapterId: selectedChapterId !== "All" ? selectedChapterId : undefined,
        }
      : undefined
  )

  // Query subjects & chapters for dropdown filters
  const { data: subjects = [] } = useSubjectsForSelection(
    selectedAcademicClassId !== "All" ? { academicClassId: selectedAcademicClassId } : undefined
  )
  const { data: chapters = [] } = useChaptersForSelection(
    selectedSubjectId !== "All" ? { subjectId: selectedSubjectId } : undefined
  )

  const items = mcqsData?.items ?? []
  const totalItems = mcqsData?.totalItems ?? items.length
  const totalPages = mcqsData?.totalPages ?? 1

  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto space-y-6 sm:space-y-8 animate-in fade-in duration-200">
      {/* Shared Page Header */}
      <PageHeader
        title="বহুনির্বাচনি প্রশ্ন ব্যাংক (MCQ)"
        description="শ্রেণি, বিষয় ও অধ্যায়ভিত্তিক বহুনির্বাচনি প্রশ্ন, অপশন, সঠিক উত্তর ও ব্যাখ্যা পরিচালনা করুন।"
        icon={HelpCircle}
        badge={{ label: "MCQ মডিউল", variant: "indigo" }}
        action={{
          label: "নতুন MCQ যোগ করুন",
          href: "/mcqs/create",
          icon: Plus,
        }}
      >
        <Button
          asChild
          variant="outline"
          className="h-10 px-4 rounded-xl border-slate-200 dark:border-white/[0.08] hover:bg-slate-50 dark:hover:bg-white/[0.04] text-foreground font-semibold text-xs sm:text-sm gap-2"
        >
          <Link href="/mcqs/import" prefetch={true}>
            <Upload className="w-4 h-4" />
            <span>JSON ইমপোর্ট</span>
          </Link>
        </Button>
      </PageHeader>

      {/* Stats Cards */}
      <McqStatsCards
        totalCount={statsData?.totalCount}
        activeCount={statsData?.activeCount}
        inactiveCount={statsData?.inactiveCount}
        mathCount={statsData?.mathCount}
        typeCounts={statsData?.typeCounts}
        isLoading={isLoading}
      />

      {/* Filters */}
      <McqFilters
        searchQuery={searchQuery}
        onSearchChange={(query) => setSearchParams({ query, page: 1 })}
        selectedAcademicClassId={selectedAcademicClassId}
        onAcademicClassChange={handleAcademicClassChange}
        academicClasses={academicClasses}
        selectedSubjectId={selectedSubjectId}
        onSubjectChange={(subjectId) => setSearchParams({ subjectId, chapterId: "All", board: "All", page: 1 })}
        subjects={subjects}
        selectedChapterId={selectedChapterId}
        onChapterChange={(chapterId) => setSearchParams({ chapterId, board: "All", page: 1 })}
        chapters={chapters}
        selectedBoard={selectedBoard}
        onBoardChange={(board) => setSearchParams({ board, page: 1 })}
        boardYears={boardYears}
        selectedType={selectedType}
        onTypeChange={(type) => setSearchParams({ type, page: 1 })}
        selectedIsActive={selectedIsActive}
        onIsActiveChange={(isActive) => setSearchParams({ isActive, page: 1 })}
        selectedHasReport={selectedHasReport}
        onHasReportChange={(hasReport) => setSearchParams({ hasReport, page: 1 })}
        selectedSort={selectedSort}
        onSortChange={(sort) => setSearchParams({ sort: sort as any, page: 1 })}
      />

      {/* Data Table / Question Cards */}
      <McqTable
        items={items as any}
        isLoading={isLoading}
        isError={isError}
        onDelete={(id, question) => setDeleteTarget({ id, question })}
        onBulkDelete={(selectedIds) => setBulkDeleteTarget(selectedIds)}
        onBulkToggleActive={handleBulkToggleActive}
        isBulkUpdatingActive={bulkToggleActiveMutation.isPending}
        onBulkChangeSource={(selectedIds) => setBulkSourceTarget(selectedIds)}
        isBulkUpdatingSource={bulkUpdateSourceMutation.isPending}
        onUpdateAnswer={handleUpdateAnswer}
        onResolveReport={(item) => setResolveTarget(item)}
        onAssignReport={(item) => setAssignTarget(item)}
        currentPage={currentPage}
        itemsPerPage={limit}
        totalItems={totalItems}
        totalPages={totalPages}
        onPageChange={(page) => setSearchParams({ page })}
        onLimitChange={(newLimit) => setSearchParams({ limit: newLimit, page: 1 })}
      />

      {/* Reusable Resolve MCQ Report Dialog */}
      <ResolveReportDialog
        isOpen={Boolean(resolveTarget)}
        onClose={() => setResolveTarget(null)}
        entityName="MCQ প্রশ্ন"
        entityDetails={
          resolveTarget
            ? {
                subjectName: resolveTarget.subject?.nameBn || resolveTarget.subject?.nameEn,
                chapterName: resolveTarget.chapter?.nameBn || resolveTarget.chapter?.nameEn,
                clueText: resolveTarget.question,
                editHref: buildEditHref(resolveTarget.id),
                editLabel: "MCQ এডিট পেজে যান",
              }
            : undefined
        }
        reports={resolveTarget?.reports}
        onConfirmResolve={handleConfirmResolve}
        onApplySpellingFix={handleApplySpellingFix}
        isLoading={resolveMcqMutation.isPending}
        isApplyingFix={isApplyingFix}
      />

      {/* Reusable Assign MCQ Report Dialog */}
      <AssignReportDialog
        isOpen={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        entityName="MCQ প্রশ্ন"
        entityDetails={
          assignTarget
            ? {
                subjectName: assignTarget.subject?.nameBn || assignTarget.subject?.nameEn,
                chapterName: assignTarget.chapter?.nameBn || assignTarget.chapter?.nameEn,
                clueText: assignTarget.question,
                editHref: buildEditHref(assignTarget.id),
                editLabel: "MCQ এডিট পেজে যান",
              }
            : undefined
        }
        reports={assignTarget?.reports}
        onConfirmAssign={handleConfirmAssign}
        isLoading={assignMcqMutation.isPending}
      />

      {/* Shared Single Delete Modal */}
      <ConfirmDeleteDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="MCQ প্রশ্ন ডিলিট করতে চান?"
        itemName={deleteTarget?.question}
        warningText="এই প্রশ্নটি ডিলিট করলে এর সমস্ত অপশন, সমাধান ও পরীক্ষা সংশ্লিষ্ট রেকর্ড প্রভাবিত হতে পারে।"
        isLoading={deleteMutation.isPending}
      />

      {/* Shared Bulk Delete Modal */}
      <ConfirmDeleteDialog
        isOpen={Boolean(bulkDeleteTarget && bulkDeleteTarget.length > 0)}
        onClose={() => setBulkDeleteTarget(null)}
        onConfirm={handleConfirmBulkDelete}
        title={`${bulkDeleteTarget?.length ?? 0}টি MCQ ডিলিট নিশ্চিত করুন`}
        itemName={`${bulkDeleteTarget?.length ?? 0}টি নির্বাচিত প্রশ্ন`}
        warningText="নির্বাচিত সকল প্রশ্ন স্থায়ীভাবে মুছে যাবে। এটি আর ফেরানো সম্ভব নয়।"
        isLoading={bulkDeleteMutation.isPending}
      />

      {/* Shared Bulk Change Source Modal */}
      <ChangeSourceDialog
        isOpen={Boolean(bulkSourceTarget && bulkSourceTarget.length > 0)}
        onClose={() => setBulkSourceTarget(null)}
        onConfirm={handleConfirmBulkChangeSource}
        selectedCount={bulkSourceTarget?.length ?? 0}
        isLoading={bulkUpdateSourceMutation.isPending}
        entityLabel="MCQ প্রশ্ন"
      />
    </div>
  )
}
