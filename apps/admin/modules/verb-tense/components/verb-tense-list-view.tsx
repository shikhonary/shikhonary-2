"use client"

import Link from "next/link"
import { Feather, Plus, Upload } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { DataTablePagination, PageHeader } from "@/components/shared"

import {
  useVerbTensesList,
  useVerbTenseStats,
} from "../services/use-verb-tense"
import { useVerbTenseSearchParams } from "../hooks/use-verb-tense-search-params"
import { VerbTenseStatsCards } from "./verb-tense-stats-cards"
import { VerbTenseFilters } from "./verb-tense-filters"
import { VerbTenseTable } from "./verb-tense-table"

export function VerbTenseListView() {
  const [params, setParams] = useVerbTenseSearchParams()

  const { data: verbTenseData, isLoading, isError } = useVerbTensesList({
    limit: params.limit,
    page: params.page,
    query: params.query || undefined,
    subjectId: params.subjectId !== "All" ? params.subjectId : undefined,
    academicChapterId: params.chapterId !== "All" ? params.chapterId : undefined,
    difficulty: params.difficulty !== "All" ? params.difficulty : undefined,
      isActive: params.isActive === "ACTIVE" ? true : params.isActive === "INACTIVE" ? false : undefined,
    sort: params.sort,
  })

  const { data: statsData, isLoading: isStatsLoading } = useVerbTenseStats(
    params.subjectId !== "All" || params.chapterId !== "All"
      ? {
          subjectId: params.subjectId !== "All" ? params.subjectId : undefined,
          academicChapterId:
            params.chapterId !== "All" ? params.chapterId : undefined,
        }
      : undefined
  )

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

  const items = verbTenseData?.items ?? []
  const totalItems = verbTenseData?.totalItems ?? items.length

  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto space-y-6 sm:space-y-8 animate-in fade-in duration-200">
      <PageHeader
        title="Verb Tense Bank"
        description="Manage ক্রিয়ার কাল (verb tenses) and conjugation forms across classes and subjects."
        icon={Feather}
        badge={{ label: "ক্রিয়ার কাল মডিউল", variant: "indigo" }}
        action={{
          label: "নতুন যোগ করুন",
          href: "/verb-tense/create",
          icon: Plus,
        }}
      >
        <Button
          asChild
          variant="outline"
          className="h-10 px-4 rounded-xl border-slate-200 dark:border-white/[0.08] hover:bg-slate-50 dark:hover:bg-white/[0.04] text-foreground font-semibold text-xs sm:text-sm gap-2"
        >
          <Link href="/verb-tense/import" prefetch={true}>
            <Upload className="w-4 h-4" />
            <span>JSON ইমপোর্ট</span>
          </Link>
        </Button>
      </PageHeader>

      <VerbTenseStatsCards
        totalCount={statsData?.totalCount}
        activeCount={statsData?.activeCount}
        inactiveCount={statsData?.inactiveCount}
        difficultyCounts={statsData?.difficultyCounts}
        isLoading={isStatsLoading}
      />

      <div className="space-y-4">
        <VerbTenseFilters
          searchQuery={params.query}
          onSearchChange={(q) => setParams({ query: q, page: 1 })}
          classId={params.classId}
          onClassChange={(classId) =>
            setParams({
              classId,
              subjectId: "All",
              chapterId: "All",
              page: 1,
            })
          }
          subjectId={params.subjectId}
          onSubjectChange={(subjectId) =>
            setParams({ subjectId, chapterId: "All", page: 1 })
          }
          chapterId={params.chapterId}
          onChapterChange={(chapterId) => setParams({ chapterId, page: 1 })}
          difficulty={params.difficulty}
          onDifficultyChange={(difficulty) =>
            setParams({ difficulty, page: 1 })
          }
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

        <VerbTenseTable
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
            entityName="টি ক্রিয়ার কাল"
            isLoading={isLoading}
          />
        )}
      </div>
    </div>
  )
}
