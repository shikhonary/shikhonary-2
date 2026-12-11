"use client"

import { useState } from "react"
import Link from "next/link"
import { Plus, Upload, BookOpen } from "lucide-react"
import { toast } from "@workspace/ui/components/sonner"
import { Button } from "@workspace/ui/components/button"
import { PageHeader } from "@/components/shared/page-header"
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog"
import {
  useSeenComprehensionSearchParams,
  type SeenComprehensionSortOption,
} from "../hooks/use-seen-comprehension-search-params"
import {
  useSeenComprehensionsList,
  useSeenComprehensionStats,
  useDeleteSeenComprehension,
  useBulkDeleteSeenComprehensions,
  useBulkToggleSeenComprehensionActive,
} from "../services/use-seen-comprehension"
import { SeenComprehensionStatsCards } from "./seen-comprehension-stats-cards"
import { SeenComprehensionFilters } from "./seen-comprehension-filters"
import { SeenComprehensionTable } from "./seen-comprehension-table"

export function SeenComprehensionListView() {
  const [params, setParams] = useSeenComprehensionSearchParams()
  const bulkToggleActiveMutation = useBulkToggleSeenComprehensionActive()
  const handleBulkToggleActive = async (ids: string[], isActive: boolean) => {
    try {
      const res = await bulkToggleActiveMutation.mutateAsync({ ids, isActive })
      toast.success(`${res.updatedCount}টি প্রশ্ন ${isActive ? "অ্যাক্টিভ" : "ইনঅ্যাক্টিভ"} করা হয়েছে`)
    } catch (err: any) {
      toast.error(err.message || "স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে")
    }
  }
  const [selectedAcademicClassId, setSelectedAcademicClassId] = useState("All")

  const [deleteTarget, setDeleteTarget] = useState<{
    id: string | null
    ids?: string[]
    title: string
  } | null>(null)

  const deleteMutation = useDeleteSeenComprehension()
  const bulkDeleteMutation = useBulkDeleteSeenComprehensions()

  const {
    data: listData,
    isLoading: isListLoading,
    isError: isListError,
  } = useSeenComprehensionsList({
    page: params.page,
    limit: params.limit,
    query: params.query || undefined,
    subjectId: params.subjectId !== "All" ? params.subjectId : undefined,
    chapterId: params.chapterId !== "All" ? params.chapterId : undefined,
    comprehensionType: params.comprehensionType !== "All" ? params.comprehensionType : undefined,
    board: params.board !== "All" ? params.board : undefined,
    difficulty: params.difficulty !== "All" ? params.difficulty : undefined,
    sort: params.sort,
  })

  const { data: statsData, isLoading: isStatsLoading } = useSeenComprehensionStats(
    params.subjectId !== "All" ||
      params.chapterId !== "All" ||
      params.comprehensionType !== "All"
      ? {
          subjectId: params.subjectId !== "All" ? params.subjectId : undefined,
          chapterId: params.chapterId !== "All" ? params.chapterId : undefined,
          comprehensionType:
            params.comprehensionType !== "All" ? params.comprehensionType : undefined,
        }
      : undefined
  )

  const items = listData?.items || []
  const totalItems = listData?.totalItems || 0

  const handleReset = () => {
    setSelectedAcademicClassId("All")
    setParams({
      query: "",
      subjectId: "All",
      chapterId: "All",
      comprehensionType: "All",
      board: "All",
      difficulty: "All",
      sort: "All",
      page: 1,
    })
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return

    try {
      if (deleteTarget.ids && deleteTarget.ids.length > 0) {
        await bulkDeleteMutation.mutateAsync({ ids: deleteTarget.ids })
        toast.success(`${deleteTarget.ids.length} টি প্যাসেজ সফলভাবে মুছে ফেলা হয়েছে।`)
      } else if (deleteTarget.id) {
        await deleteMutation.mutateAsync({ id: deleteTarget.id })
        toast.success("প্যাসেজটি সফলভাবে মুছে ফেলা হয়েছে।")
      }
      setDeleteTarget(null)
    } catch (error: any) {
      toast.error(error?.message || "মুছে ফেলতে সমস্যা হয়েছে।")
    }
  }

  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto space-y-6 sm:space-y-8 animate-in fade-in duration-200">
      <PageHeader
        title="Seen Comprehension প্রশ্ন ব্যাংক"
        description="বিভিন্ন শ্রেণি ও অধ্যায়ের Seen Comprehension প্যাসেজ ও সাব-প্রশ্নসমূহ পরিচালনা ও সম্পাদনা করুন।"
        icon={BookOpen}
        badge={{ label: "Seen Comprehension মডিউল", variant: "indigo" }}
        action={{
          label: "নতুন যোগ করুন",
          href: "/seen-comprehensions/create",
          icon: Plus,
        }}
      >
        <Button
          asChild
          variant="outline"
          className="h-10 px-4 rounded-xl border-slate-200 dark:border-white/[0.08] hover:bg-slate-50 dark:hover:bg-white/[0.04] text-foreground font-semibold text-xs sm:text-sm gap-2"
        >
          <Link href="/seen-comprehensions/import" prefetch={true}>
            <Upload className="w-4 h-4" />
            <span>JSON ইমপোর্ট</span>
          </Link>
        </Button>
      </PageHeader>

      <SeenComprehensionStatsCards stats={statsData} isLoading={isStatsLoading} />

      <SeenComprehensionFilters
        searchQuery={params.query}
        onSearchChange={(val) => setParams({ query: val, page: 1 })}
        classId={selectedAcademicClassId}
        onClassChange={(val) => {
          setSelectedAcademicClassId(val)
          setParams({ subjectId: "All", chapterId: "All", board: "All", page: 1 })
        }}
        subjectId={params.subjectId}
        onSubjectChange={(val) =>
          setParams({ subjectId: val, chapterId: "All", board: "All", page: 1 })
        }
        chapterId={params.chapterId}
        onChapterChange={(val) => setParams({ chapterId: val, board: "All", page: 1 })}
        comprehensionType={params.comprehensionType}
        onComprehensionTypeChange={(val) => setParams({ comprehensionType: val, page: 1 })}
        board={params.board}
        onBoardChange={(val) => setParams({ board: val, page: 1 })}
        difficulty={params.difficulty}
        onDifficultyChange={(val) => setParams({ difficulty: val, page: 1 })}
        sort={params.sort}
        onSortChange={(val) => setParams({ sort: val as SeenComprehensionSortOption, page: 1 })}
        onReset={handleReset}
      />

      <SeenComprehensionTable
        onBulkToggleActive={handleBulkToggleActive}
        isBulkUpdatingActive={bulkToggleActiveMutation.isPending}
        items={items as any}
        isLoading={isListLoading}
        isError={isListError}
        onDelete={(id, snippet) =>
          setDeleteTarget({
            id,
            title: snippet.length > 60 ? `${snippet.slice(0, 60)}...` : snippet,
          })
        }
        onBulkDelete={(selectedIds) =>
          setDeleteTarget({
            id: null,
            ids: selectedIds,
            title: `নির্বাচিত ${selectedIds.length} টি প্যাসেজ`,
          })
        }
        currentPage={params.page}
        itemsPerPage={params.limit}
        totalItems={totalItems}
        onPageChange={(p) => setParams({ page: p })}
        onLimitChange={(l) => setParams({ limit: l, page: 1 })}
      />

      <ConfirmDeleteDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={deleteTarget?.ids ? "একাধিক প্যাসেজ মুছুন" : "প্যাসেজ মুছুন"}
        description={
          deleteTarget?.ids
            ? `আপনি কি নিশ্চিত যে আপনি নির্বাচিত ${deleteTarget.ids.length} টি প্যাসেজ স্থায়ীভাবে মুছে ফেলতে চান?`
            : `আপনি কি নিশ্চিত যে আপনি "${deleteTarget?.title}" প্যাসেজটি স্থায়ীভাবে মুছে ফেলতে চান?`
        }
        isLoading={deleteMutation.isPending || bulkDeleteMutation.isPending}
      />
    </div>
  )
}
