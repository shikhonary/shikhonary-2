"use client"

import Link from "next/link"
import { TableProperties, Plus, Upload } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { DataTablePagination, PageHeader } from "@/components/shared"

import {
  useSubstitutionTablesList,
  useSubstitutionTablesStats,
} from "../services/use-substitution-tables"
import { useSubstitutionTablesSearchParams } from "../hooks/use-substitution-tables-search-params"
import { SubstitutionTablesStatsCards } from "./substitution-tables-stats-cards"
import { SubstitutionTablesFilters } from "./substitution-tables-filters"
import { SubstitutionTablesTable } from "./substitution-tables-table"

export function SubstitutionTablesListView() {
  const [params, setParams] = useSubstitutionTablesSearchParams()

  const { data: statsData, isLoading: isStatsLoading } =
    useSubstitutionTablesStats(
      params.subjectId !== "All" ? { subjectId: params.subjectId } : undefined
    )

  const {
    data: listData,
    isLoading: isListLoading,
    isError,
  } = useSubstitutionTablesList({
    page: params.page,
    limit: params.limit,
    query: params.query || undefined,
    subjectId: params.subjectId !== "All" ? params.subjectId : undefined,
    difficulty: params.difficulty !== "All" ? params.difficulty : undefined,
      isActive: params.isActive === "ACTIVE" ? true : params.isActive === "INACTIVE" ? false : undefined,
    sort: params.sort !== "All" ? params.sort : undefined,
  })

  const listQueryString = (() => {
    const sp = new URLSearchParams()
    if (params.query) sp.set("query", params.query)
    if (params.classId !== "All") sp.set("classId", params.classId)
    if (params.subjectId !== "All") sp.set("subjectId", params.subjectId)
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
        title="Substitution Tables"
        description="Manage 3-column substitution tables across subjects and difficulty levels."
        icon={TableProperties}
        badge={{ label: "Substitution Table মডিউল", variant: "indigo" }}
        action={{
          label: "নতুন যোগ করুন",
          href: "/substitution-tables/create",
          icon: Plus,
        }}
      >
        <Button
          asChild
          variant="outline"
          className="h-10 px-4 rounded-xl border-slate-200 dark:border-white/[0.08] hover:bg-slate-50 dark:hover:bg-white/[0.04] text-foreground font-semibold text-xs sm:text-sm gap-2"
        >
          <Link href="/substitution-tables/import" prefetch={true}>
            <Upload className="w-4 h-4" />
            <span>JSON ইমপোর্ট</span>
          </Link>
        </Button>
      </PageHeader>

      <SubstitutionTablesStatsCards
        totalCount={statsData?.totalCount}
        activeCount={statsData?.activeCount}
        inactiveCount={statsData?.inactiveCount}
        difficultyCounts={statsData?.difficultyCounts}
        isLoading={isStatsLoading}
      />

      <div className="space-y-4">
        <SubstitutionTablesFilters
          searchQuery={params.query}
          onSearchChange={(query) => setParams({ query, page: 1 })}
          classId={params.classId}
          onClassChange={(classId) =>
            setParams({ classId, subjectId: "All", page: 1 })
          }
          subjectId={params.subjectId}
          onSubjectChange={(subjectId) => setParams({ subjectId, page: 1 })}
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
              difficulty: "All",
              isActive: "All",
              sort: "All",
              page: 1,
            })
          }
        />

        <SubstitutionTablesTable
          items={items}
          isLoading={isListLoading}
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
            entityName="টি টেবিল"
            isLoading={isListLoading}
          />
        )}
      </div>
    </div>
  )
}
