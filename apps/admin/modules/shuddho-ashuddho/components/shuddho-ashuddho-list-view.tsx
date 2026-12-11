"use client";

import Link from "next/link";
import { CheckSquare, Plus, Upload } from "lucide-react";

import { Button } from "@workspace/ui/components/button";
import { DataTablePagination, PageHeader } from "@/components/shared";

import { useShuddhoAshuddhoSearchParams } from "../hooks/use-shuddho-ashuddho-search-params";
import {
  useShuddhoAshuddhoList,
  useShuddhoAshuddhoStats,
} from "../services/use-shuddho-ashuddho";

import { ShuddhoAshuddhoStatsCards } from "./shuddho-ashuddho-stats-cards";
import { ShuddhoAshuddhoFilters } from "./shuddho-ashuddho-filters";
import { ShuddhoAshuddhoTable } from "./shuddho-ashuddho-table";

export function ShuddhoAshuddhoListView() {
  const [params, setParams] = useShuddhoAshuddhoSearchParams();

  const { data: statsData, isLoading: isStatsLoading } =
    useShuddhoAshuddhoStats();

  const { data: listData, isLoading: isListLoading } =
    useShuddhoAshuddhoList({
      page: params.page,
      limit: params.limit,
      query: params.query || undefined,
      subjectId: params.subjectId === "All" ? undefined : params.subjectId,
      chapterId: params.chapterId === "All" ? undefined : params.chapterId,
      difficulty: params.difficulty === "All" ? undefined : params.difficulty,
      isActive: params.isActive === "ACTIVE" ? true : params.isActive === "INACTIVE" ? false : undefined,
      sort: params.sort === "All" ? undefined : params.sort,
    });

  const listQueryString = (() => {
    const sp = new URLSearchParams();
    if (params.query) sp.set("query", params.query);
    if (params.classId !== "All") sp.set("classId", params.classId);
    if (params.subjectId !== "All") sp.set("subjectId", params.subjectId);
    if (params.chapterId !== "All") sp.set("chapterId", params.chapterId);
    if (params.difficulty !== "All") sp.set("difficulty", params.difficulty)
    if (params.isActive !== "All") sp.set("isActive", params.isActive);
    if (params.sort !== "All") sp.set("sort", params.sort);
    if (params.page > 1) sp.set("page", String(params.page));
    if (params.limit !== 20) sp.set("limit", String(params.limit));
    return sp.toString();
  })();

  const items = listData?.items ?? [];
  const totalItems = listData?.totalItems ?? 0;

  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto space-y-6 sm:space-y-8 animate-in fade-in duration-200">
      <PageHeader
        title="Shuddho-Ashuddho Bank"
        description="Manage শুদ্ধ-অশুদ্ধ (correct/incorrect sentence) questions across classes, subjects, and chapters."
        icon={CheckSquare}
        badge={{ label: "শুদ্ধ-অশুদ্ধ মডিউল", variant: "indigo" }}
        action={{
          label: "নতুন যোগ করুন",
          href: "/shuddho-ashuddho/create",
          icon: Plus,
        }}
      >
        <Button
          asChild
          variant="outline"
          className="h-10 px-4 rounded-xl border-slate-200 dark:border-white/[0.08] hover:bg-slate-50 dark:hover:bg-white/[0.04] text-foreground font-semibold text-xs sm:text-sm gap-2"
        >
          <Link href="/shuddho-ashuddho/import" prefetch={true}>
            <Upload className="w-4 h-4" />
            <span>JSON ইমপোর্ট</span>
          </Link>
        </Button>
      </PageHeader>

      <ShuddhoAshuddhoStatsCards
        stats={statsData}
        isLoading={isStatsLoading}
      />

      <div className="space-y-4">
        <ShuddhoAshuddhoFilters />

        <ShuddhoAshuddhoTable
          items={items as any}
          isLoading={isListLoading}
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
            entityName="টি প্রশ্ন"
            isLoading={isListLoading}
          />
        )}
      </div>
    </div>
  );
}
