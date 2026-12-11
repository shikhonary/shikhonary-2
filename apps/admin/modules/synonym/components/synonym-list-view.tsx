"use client"

import Link from "next/link"
import { BookOpen, Plus, Upload } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { DataTablePagination, PageHeader } from "@/components/shared"

import { useSynonymSearchParams } from "../hooks/use-synonym-search-params"
import { useSynonymList, useSynonymStats } from "../services/use-synonym"
import { SynonymStatsCards } from "./synonym-stats-cards"
import { SynonymFilters } from "./synonym-filters"
import { SynonymTable } from "./synonym-table"

export function SynonymListView() {
  const [params, setParams] = useSynonymSearchParams()

  const { data: listData, isLoading, isError } = useSynonymList({
    page: params.page,
    limit: params.limit,
    query: params.query || undefined,
    subjectId: params.subjectId === "All" ? undefined : params.subjectId,
    chapterId: params.chapterId === "All" ? undefined : params.chapterId,
    difficulty: params.difficulty === "All" ? undefined : params.difficulty,
      isActive: params.isActive === "ACTIVE" ? true : params.isActive === "INACTIVE" ? false : undefined,
    sort: params.sort === "All" ? undefined : params.sort,
  })

  const { data: statsData, isLoading: isStatsLoading } = useSynonymStats({
    subjectId: params.subjectId === "All" ? undefined : params.subjectId,
    chapterId: params.chapterId === "All" ? undefined : params.chapterId,
  })

  const listQueryString = (() => {
    const sp = new URLSearchParams()
    if (params.query) sp.set("query", params.query)
    if (params.classId !== "All") sp.set("classId", params.classId)
    if (params.subjectId !== "All") sp.set("subjectId", params.subjectId)
    if (params.chapterId !== "All") sp.set("chapterId", params.chapterId)
    if (params.difficulty !== "All") sp.set("difficulty", params.difficulty)
    if (params.isActive !== "All") sp.set("isActive", params.isActive)
    if (params.sort !== "All") sp.set("sort", params.sort)
    if (params.page > 1) sp.set("page", String(params.page))
    if (params.limit !== 10) sp.set("limit", String(params.limit))
    return sp.toString()
  })()

  const items = listData?.items ?? []
  const totalItems = listData?.totalItems ?? 0

  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto space-y-6 sm:space-y-8 animate-in fade-in duration-200">
      <PageHeader
        title="Synonym Bank"
        description="Manage সমার্থক শব্দ (synonyms) across classes, subjects, and chapters."
        icon={BookOpen}
        badge={{ label: "সমার্থক শব্দ মডিউল", variant: "indigo" }}
        action={{
          label: "নতুন যোগ করুন",
          href: "/synonyms/create",
          icon: Plus,
        }}
      >
        <Button
          asChild
          variant="outline"
          className="h-10 px-4 rounded-xl border-slate-200 dark:border-white/[0.08] hover:bg-slate-50 dark:hover:bg-white/[0.04] text-foreground font-semibold text-xs sm:text-sm gap-2"
        >
          <Link href="/synonyms/import" prefetch={true}>
            <Upload className="w-4 h-4" />
            <span>JSON ইমপোর্ট</span>
          </Link>
        </Button>
      </PageHeader>

      <SynonymStatsCards
        totalCount={statsData?.total}
        activeCount={statsData?.activeCount}
        inactiveCount={statsData?.inactiveCount}
        difficultyCounts={
          statsData
            ? {
                EASY: statsData.easyCount,
                MEDIUM: statsData.mediumCount,
                HARD: statsData.hardCount,
              }
            : undefined
        }
        isLoading={isStatsLoading}
      />

      <div className="space-y-4">
        <SynonymFilters
          searchQuery={params.query}
          onSearchChange={(q) => setParams({ query: q, page: 1 })}
          classId={params.classId}
          onClassChange={(clsId) =>
            setParams({
              classId: clsId,
              subjectId: "All",
              chapterId: "All",
              page: 1,
            })
          }
          subjectId={params.subjectId}
          onSubjectChange={(subId) =>
            setParams({ subjectId: subId, chapterId: "All", page: 1 })
          }
          chapterId={params.chapterId}
          onChapterChange={(chId) => setParams({ chapterId: chId, page: 1 })}
          difficulty={params.difficulty}
          onDifficultyChange={(diff) => setParams({ difficulty: diff, page: 1 })}
          isActive={params.isActive}
          onIsActiveChange={(isActive) => setParams({ isActive, page: 1 })}
          sort={params.sort}
          onSortChange={(sort) => setParams({ sort: sort as any, page: 1 })}
          onReset={() =>
            setParams({
              query: "",
              classId: "All",
              subjectId: "All",
              chapterId: "All",
              difficulty: "All",
              isActive: "All",
              sort: "All",
              page: 1,
            })
          }
        />

        <SynonymTable
          items={items as any}
          isLoading={isLoading}
          isError={isError}
          page={params.page}
          limit={params.limit}
          listQueryString={listQueryString}
        />

        {totalItems > 0 && (
          <DataTablePagination
            page={params.page}
            limit={params.limit}
            totalItems={totalItems}
            onPageChange={(page) => setParams({ page })}
            onLimitChange={(limit) => setParams({ limit, page: 1 })}
            pageSizeOptions={[10, 20, 50, 100]}
            entityName="টি সমার্থক শব্দ"
            isLoading={isLoading}
          />
        )}
      </div>
    </div>
  )
}
