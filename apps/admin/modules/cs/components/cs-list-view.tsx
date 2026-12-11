"use client"

import { useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  useCsList,
  useCsStats,
  useAcademicClassesForSelection,
  useSubjectsForSelection,
  useChaptersForSelection,
  useCsBoardYears,
  useDeleteCs,
  useBulkDeleteCs,
  useBulkToggleCsActive,
  useResolveCsReport,
  useAssignCsReport,
} from "../services/use-cs"
import { useApplySpellingFixAction } from "@/modules/content-tracker/services/use-content-tracker"
import { PageHeader } from "@/components/shared/page-header"
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog"
import { ResolveReportDialog } from "@/components/shared/resolve-report-dialog"
import { AssignReportDialog } from "@/components/shared/assign-report-dialog"
import { Button } from "@workspace/ui/components/button"
import { toast } from "@workspace/ui/components/sonner"
import { toBengaliDigits } from "@workspace/utils"
import { BookOpen, Plus, Upload } from "lucide-react"
import { CsStatsCards } from "./cs-stats-cards"
import { CsFilters } from "./cs-filters"
import { CsTable, type CsItem } from "./cs-table"
import { useCsSearchParams } from "../hooks/use-cs-search-params"

export function CsListView() {
  const [selectedAcademicClassId, setSelectedAcademicClassId] = useState<string>("All")
  const { data: academicClasses = [] } = useAcademicClassesForSelection()

  const [
    {
      query: searchQuery,
      subjectId: selectedSubjectId,
      chapterId: selectedChapterId,
      board: selectedBoard,
      isActive: selectedIsActive,
      hasReport: selectedHasReport,
      sort: selectedSort,
      page: currentPage,
      limit,
    },
    setSearchParams,
  ] = useCsSearchParams()

  const searchParams = useSearchParams()
  const queryString = searchParams?.toString()
  const buildEditHref = (id: string) =>
    queryString ? `/cs/${id}/edit?${queryString}` : `/cs/${id}/edit`

  const handleAcademicClassChange = (classId: string) => {
    setSelectedAcademicClassId(classId)
    setSearchParams({
      subjectId: "All",
      chapterId: "All",
      board: "All",
      isActive: "All",
      hasReport: "All",
      page: 1,
    })
  }

  // Local state for single & bulk delete
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; question: string } | null>(null)
  const [bulkDeleteTarget, setBulkDeleteTarget] = useState<string[] | null>(null)
  const [resolveTarget, setResolveTarget] = useState<CsItem | null>(null)
  const [assignTarget, setAssignTarget] = useState<CsItem | null>(null)

  const deleteMutation = useDeleteCs()
  const bulkDeleteMutation = useBulkDeleteCs()
  const bulkToggleActiveMutation = useBulkToggleCsActive()
  const resolveCsMutation = useResolveCsReport()
  const assignCsMutation = useAssignCsReport()
  const { applySpellingFix: handleApplySpellingFix, isApplyingFix } =
    useApplySpellingFixAction(() => setResolveTarget(null))

  const handleConfirmAssign = async (data: {
    assigneeId: string
    note?: string
    reportId?: string
  }) => {
    if (!assignTarget) return
    try {
      await assignCsMutation.mutateAsync({
        csId: assignTarget.id,
        assignedToId: data.assigneeId,
        note: data.note,
      })
      toast.success("CS প্রশ্নের দায়িত্ব সফলভাবে অর্পণ করা হয়েছে।")
      setAssignTarget(null)
    } catch (err: any) {
      toast.error(err.message || "দায়িত্ব অর্পণ করতে সমস্যা হয়েছে")
    }
  }

  const handleConfirmResolve = async (resolvedNote?: string) => {
    if (!resolveTarget) return
    try {
      await resolveCsMutation.mutateAsync({
        csId: resolveTarget.id,
        resolvedNote,
      })
      toast.success("CS রিপোর্টটি সফলভাবে সমাধান করা হয়েছে।")
      setResolveTarget(null)
    } catch (err: any) {
      toast.error(err.message || "রিপোর্ট সমাধান করতে সমস্যা হয়েছে")
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteMutation.mutateAsync({ id: deleteTarget.id })
      toast.success("CS প্রশ্নটি সফলভাবে মুছে ফেলা হয়েছে।")
      setDeleteTarget(null)
    } catch (err: any) {
      toast.error(err.message || "CS ডিলিট করা সম্ভব হয়নি")
    }
  }

  const handleConfirmBulkDelete = async () => {
    if (!bulkDeleteTarget) return
    try {
      const res = await bulkDeleteMutation.mutateAsync({ ids: bulkDeleteTarget })
      toast.success(`সফলভাবে ${res.deletedCount}টি CS মুছে ফেলা হয়েছে।`)
      setBulkDeleteTarget(null)
    } catch (err: any) {
      toast.error(err.message || "CS ডিলিট করা সম্ভব হয়নি")
    }
  }

  const handleBulkToggleActive = async (ids: string[], isActive: boolean) => {
    try {
      const res = await bulkToggleActiveMutation.mutateAsync({ ids, isActive })
      toast.success(
        isActive
          ? `সফলভাবে ${toBengaliDigits(res.updatedCount)}টি CS অ্যাক্টিভ করা হয়েছে।`
          : `সফলভাবে ${toBengaliDigits(res.updatedCount)}টি CS ইনঅ্যাক্টিভ করা হয়েছে।`
      )
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "CS স্ট্যাটাস পরিবর্তন করা সম্ভব হয়নি")
      throw err
    }
  }

  // Query CS list with search & filters
  const { data: csData, isLoading, isError } = useCsList({
    limit,
    page: currentPage,
    query: searchQuery || undefined,
    subjectId: selectedSubjectId !== "All" ? selectedSubjectId : undefined,
    chapterId: selectedChapterId !== "All" ? selectedChapterId : undefined,
    board: selectedBoard !== "All" ? selectedBoard : undefined,
    isActive: selectedIsActive !== "All" ? selectedIsActive : undefined,
    hasReport: selectedHasReport !== "All" ? selectedHasReport : undefined,
    sort: selectedSort,
  })

  // Fetch Board + Reference combinations (scoped by subject / chapter if selected)
  const { data: boardYearsData } = useCsBoardYears({
    subjectId: selectedSubjectId !== "All" ? selectedSubjectId : undefined,
    chapterId: selectedChapterId !== "All" ? selectedChapterId : undefined,
  })
  const boardYears = boardYearsData ?? []

  // Query CS stats
  const { data: statsData } = useCsStats(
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

  const items = csData?.items ?? []
  const totalItems = csData?.totalItems ?? items.length
  const totalPages = csData?.totalPages ?? 1

  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto space-y-6 sm:space-y-8 animate-in fade-in duration-200">
      {/* Shared Page Header */}
      <PageHeader
        title="সৃজনশীল দৃশ্যপট প্রশ্ন (CS)"
        description="শ্রেণি, বিষয় ও অধ্যায়ভিত্তিক সৃজনশীল দৃশ্যপট প্রশ্ন (ক ও খ উপ-প্রশ্ন) পরিচালনা করুন।"
        icon={BookOpen}
        badge={{ label: "CS মডিউল", variant: "indigo" }}
        action={{
          label: "নতুন CS যোগ করুন",
          href: "/cs/create",
          icon: Plus,
        }}
      >
        <Button
          asChild
          variant="outline"
          className="h-10 px-4 rounded-xl border-slate-200 dark:border-white/[0.08] hover:bg-slate-50 dark:hover:bg-white/[0.04] text-foreground font-semibold text-xs sm:text-sm gap-2"
        >
          <Link href="/cs/import" prefetch={true}>
            <Upload className="w-4 h-4" />
            <span>JSON ইমপোর্ট</span>
          </Link>
        </Button>
      </PageHeader>

      {/* Stats Cards */}
      <CsStatsCards
        totalCount={statsData?.totalCount}
        activeCount={statsData?.activeCount}
        inactiveCount={statsData?.inactiveCount}
        difficultyCounts={statsData?.difficultyCounts}
        isLoading={isLoading}
      />

      {/* Filters */}
      <CsFilters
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
        selectedIsActive={selectedIsActive}
        onIsActiveChange={(isActive) => setSearchParams({ isActive, page: 1 })}
        selectedHasReport={selectedHasReport}
        onHasReportChange={(hasReport) => setSearchParams({ hasReport, page: 1 })}
        selectedSort={selectedSort}
        onSortChange={(sort) => setSearchParams({ sort: sort as any, page: 1 })}
        onResetAll={() =>
          setSearchParams({
            subjectId: "All",
            chapterId: "All",
            board: "All",
            isActive: "All",
            hasReport: "All",
            sort: "All",
            query: "",
            page: 1,
          })
        }
      />

      {/* Data Table / Question Cards */}
      <CsTable
        buildEditHref={buildEditHref}
        items={items as any}
        isLoading={isLoading}
        isError={isError}
        onDelete={(id, snippet) => setDeleteTarget({ id, question: snippet })}
        onBulkDelete={(selectedIds) => setBulkDeleteTarget(selectedIds)}
        onBulkToggleActive={handleBulkToggleActive}
        isBulkUpdatingActive={bulkToggleActiveMutation.isPending}
        onResolveReport={(item) => setResolveTarget(item)}
        onAssignReport={(item) => setAssignTarget(item)}
        currentPage={currentPage}
        itemsPerPage={limit}
        totalItems={totalItems}
        totalPages={totalPages}
        onPageChange={(page) => setSearchParams({ page })}
        onLimitChange={(newLimit) => setSearchParams({ limit: newLimit, page: 1 })}
      />

      {/* Reusable Assign CS Report Dialog */}
      <AssignReportDialog
        isOpen={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        entityName="CS প্রশ্ন"
        entityDetails={
          assignTarget
            ? {
                subjectName: assignTarget.subject?.nameBn || assignTarget.subject?.nameEn,
                chapterName: assignTarget.chapter?.nameBn || assignTarget.chapter?.nameEn,
                clueText: assignTarget.questionA,
                editHref: `/cs/${assignTarget.id}/edit`,
                editLabel: "CS এডিট পেজে যান",
              }
            : undefined
        }
        reports={assignTarget?.reports}
        onConfirmAssign={handleConfirmAssign}
        isLoading={assignCsMutation.isPending}
      />

      {/* Reusable Resolve CS Report Dialog */}
      <ResolveReportDialog
        isOpen={Boolean(resolveTarget)}
        onClose={() => setResolveTarget(null)}
        entityName="CS প্রশ্ন"
        entityDetails={
          resolveTarget
            ? {
                subjectName: resolveTarget.subject?.nameBn || resolveTarget.subject?.nameEn,
                chapterName: resolveTarget.chapter?.nameBn || resolveTarget.chapter?.nameEn,
                clueText: resolveTarget.questionA,
                editHref: `/cs/${resolveTarget.id}/edit`,
                editLabel: "CS এডিট পেজে যান",
              }
            : undefined
        }
        reports={resolveTarget?.reports}
        onConfirmResolve={handleConfirmResolve}
        onApplySpellingFix={handleApplySpellingFix}
        isLoading={resolveCsMutation.isPending}
        isApplyingFix={isApplyingFix}
      />

      {/* Shared Single Delete Modal */}
      <ConfirmDeleteDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="CS প্রশ্ন ডিলিট করতে চান?"
        itemName={deleteTarget?.question}
        warningText="এই সৃজনশীল দৃশ্যপট প্রশ্নটি ডিলিট করলে এর সমস্ত উপ-প্রশ্ন (ক, খ) স্থায়ীভাবে মুছে যাবে।"
        isLoading={deleteMutation.isPending}
      />

      {/* Shared Bulk Delete Modal */}
      <ConfirmDeleteDialog
        isOpen={Boolean(bulkDeleteTarget && bulkDeleteTarget.length > 0)}
        onClose={() => setBulkDeleteTarget(null)}
        onConfirm={handleConfirmBulkDelete}
        title="নির্বাচিত CS প্রশ্নগুলো ডিলিট করতে চান?"
        itemName={bulkDeleteTarget ? `${bulkDeleteTarget.length}টি দৃশ্যপট প্রশ্ন` : ""}
        warningText="নির্বাচিত প্রশ্নসমূহ স্থায়ীভাবে মুছে ফেলা হবে এবং এর সাথে সংশ্লিষ্ট সমস্ত উপ-প্রশ্ন মুছে যাবে।"
        isLoading={bulkDeleteMutation.isPending}
      />
    </div>
  )
}
