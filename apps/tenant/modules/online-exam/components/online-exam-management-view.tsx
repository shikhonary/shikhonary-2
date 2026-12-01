"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import { toast } from "@workspace/ui/components/sonner"
import { OnlineExamPageHeader } from "./online-exam-page-header"
import { OnlineExamStatsCards } from "./online-exam-stats-cards"
import {
  OnlineExamFilterBar,
  type OnlineExamViewMode,
} from "./online-exam-filter-bar"
import { OnlineExamDataTable } from "./online-exam-data-table"
import { OnlineExamPagination } from "./online-exam-pagination"

export function OnlineExamManagementView() {
  const queryClient = useQueryClient()
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedClassId, setSelectedClassId] = useState("All")
  const [selectedStatus, setSelectedStatus] = useState("All")
  const [selectedSort, setSelectedSort] = useState("All")
  const [viewMode, setViewMode] = useState<OnlineExamViewMode>("table")
  const [currentPage, setCurrentPage] = useState(1)
  const [limit, setLimit] = useState(10)

  const { data: stats, isLoading: loadingStats } = useQuery(
    trpc.onlineExam.stats.queryOptions(),
  )

  const { data: classesData } = useQuery({
    ...trpc.academicClass.list.queryOptions({ limit: 100 }),
    retry: false,
    refetchOnWindowFocus: false,
  })
  const classes = classesData?.academicClasses ?? []

  const {
    data: listData,
    isLoading: loadingList,
    isError,
  } = useQuery(
    trpc.onlineExam.list.queryOptions({
      status: selectedStatus === "All" ? undefined : (selectedStatus as any),
      classId: selectedClassId === "All" ? undefined : selectedClassId,
      search: searchQuery.trim() || undefined,
      sort: selectedSort === "All" ? undefined : (selectedSort as any),
      page: currentPage,
      limit,
    }),
  )

  const publishMutation = useMutation(
    trpc.onlineExam.publish.mutationOptions({
      onSuccess: () => {
        toast.success("পরীক্ষাটি সফলভাবে প্রকাশ করা হয়েছে (চলমান)!")
        queryClient.invalidateQueries({ queryKey: [["onlineExam"]] })
      },
      onError: (err) => toast.error(err.message),
    }),
  )

  const endMutation = useMutation(
    trpc.onlineExam.endEarly.mutationOptions({
      onSuccess: () => {
        toast.success("পরীক্ষা সমাপ্ত হয়েছে এবং চলমান উত্তরসমূহ জমা নেওয়া হয়েছে।")
        queryClient.invalidateQueries({ queryKey: [["onlineExam"]] })
      },
      onError: (err) => toast.error(err.message),
    }),
  )

  const deleteMutation = useMutation(
    trpc.onlineExam.delete.mutationOptions({
      onSuccess: () => {
        toast.success("পরীক্ষাটি সফলভাবে সরানো হয়েছে।")
        queryClient.invalidateQueries({ queryKey: [["onlineExam"]] })
      },
      onError: (err) => toast.error(err.message),
    }),
  )

  const copyExamLink = (examCode: string, passcode?: string | null) => {
    const slug = stats?.tenantSlug || "demo"
    const origin = typeof window !== "undefined" ? window.location.origin : ""
    const url = `${origin}/exam/${slug}/${examCode}`
    const text = passcode ? `${url}\nপ্রবেশ কোড: ${passcode}` : url
    navigator.clipboard.writeText(text)
    toast.success("শিক্ষার্থীদের পরীক্ষার লিংক কপি হয়েছে!")
  }

  const isMutating =
    publishMutation.isPending ||
    endMutation.isPending ||
    deleteMutation.isPending

  const items = listData?.items ?? []
  const totalItems = listData?.total ?? 0
  const totalPages = listData?.totalPages ?? Math.max(1, Math.ceil(totalItems / limit))

  return (
    <div className="w-full space-y-6 sm:space-y-8 font-solaiman">
      {/* Header */}
      <OnlineExamPageHeader />

      {/* Stats */}
      <OnlineExamStatsCards
        total={stats?.total ?? 0}
        live={stats?.live ?? 0}
        draftAndScheduled={(stats?.draft ?? 0) + (stats?.scheduled ?? 0)}
        totalAttempts={stats?.totalAttempts ?? 0}
        isLoading={loadingStats || loadingList}
      />

      {/* Filter & View Mode Bar (matching QuestionPaperFilterBar) */}
      <OnlineExamFilterBar
        searchQuery={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val)
          setCurrentPage(1)
        }}
        selectedClassId={selectedClassId}
        onClassChange={(val) => {
          setSelectedClassId(val)
          setCurrentPage(1)
        }}
        selectedStatus={selectedStatus}
        onStatusChange={(val) => {
          setSelectedStatus(val)
          setCurrentPage(1)
        }}
        selectedSort={selectedSort}
        onSortChange={(val) => {
          setSelectedSort(val)
          setCurrentPage(1)
        }}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onResetAll={() => {
          setSearchQuery("")
          setSelectedClassId("All")
          setSelectedStatus("All")
          setSelectedSort("All")
          setCurrentPage(1)
        }}
        classes={classes}
      />

      {/* Data Table / Card Grid (matching QuestionPaperDataTable) */}
      <OnlineExamDataTable
        items={items}
        isLoading={loadingList}
        isError={isError}
        viewMode={viewMode}
        onCopyLink={copyExamLink}
        onPublish={(id) => publishMutation.mutate({ id })}
        onEnd={(id) => endMutation.mutate({ id })}
        onDelete={(id) => deleteMutation.mutate({ id })}
        isMutating={isMutating}
      />

      {/* Pagination (matching QuestionPaperPagination) */}
      {!loadingList && !isError && totalItems > 0 && (
        <OnlineExamPagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          limit={limit}
          onPageChange={setCurrentPage}
          onLimitChange={(newLimit) => {
            setLimit(newLimit)
            setCurrentPage(1)
          }}
        />
      )}
    </div>
  )
}
