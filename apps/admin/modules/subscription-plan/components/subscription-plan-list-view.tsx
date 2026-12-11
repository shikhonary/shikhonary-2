"use client"

import { Layers, Plus } from "lucide-react"
import { PageHeader } from "@/components/shared/page-header"
import { DataTablePagination } from "@/components/shared/data-table-pagination"
import { useSubscriptionPlansList } from "../services/use-subscription-plan"
import { useDeleteSubscriptionPlanModalStore } from "../store/use-delete-subscription-plan-modal-store"
import { SubscriptionPlanStatsCards } from "./subscription-plan-stats-cards"
import { SubscriptionPlanFilters } from "./subscription-plan-filters"
import { SubscriptionPlanGrid } from "./subscription-plan-grid"
import { DeleteSubscriptionPlanModal } from "./delete-subscription-plan-modal"
import { useSubscriptionPlanSearchParams } from "../hooks/use-subscription-plan-search-params"

export function SubscriptionPlanListView() {
  const [{ query: searchQuery, sort: selectedSort, page: currentPage, limit }, setSearchParams] =
    useSubscriptionPlanSearchParams()

  const openDeleteModal = useDeleteSubscriptionPlanModalStore((state) => state.openModal)

  const { data: plansData, isLoading, isError } = useSubscriptionPlansList({
    limit,
    page: currentPage,
    query: searchQuery || undefined,
    sort: selectedSort || undefined,
  })

  const displayItems = plansData?.plans ?? []
  const totalItems = plansData?.totalItems ?? displayItems.length
  const totalPages = Math.max(1, Math.ceil(totalItems / limit))
  const activeCount = displayItems.filter((item) => item.isActive).length
  const popularCount = displayItems.filter((item) => item.isPopular).length

  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto space-y-6 sm:space-y-8 animate-in fade-in duration-200">
      <PageHeader
        title="সাবস্ক্রিপশন প্ল্যান"
        description="প্রাতিষ্ঠানিক সাবস্ক্রিপশন প্ল্যান, মূল্য এবং সুবিধাসমূহ পরিচালনা করুন।"
        icon={Layers}
        badge={{ label: "প্ল্যান মডিউল", variant: "indigo" }}
        action={{
          label: "নতুন প্ল্যান যোগ করুন",
          href: "/subscription-plans/create",
          icon: Plus,
        }}
      />

      <SubscriptionPlanStatsCards
        totalCount={totalItems}
        activeCount={activeCount}
        popularCount={popularCount}
        isLoading={isLoading}
      />

      <SubscriptionPlanFilters
        searchQuery={searchQuery}
        onSearchChange={(query) => {
          setSearchParams({ query, page: 1 })
        }}
        selectedSort={selectedSort}
        onSortChange={(sort) => {
          setSearchParams({ sort: sort as any, page: 1 })
        }}
      />

      <SubscriptionPlanGrid
        items={displayItems}
        isLoading={isLoading}
        isError={isError}
        onDelete={(id, name) => openDeleteModal(id, name)}
      />

      {!isLoading && !isError && totalItems > 0 && (
        <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs">
          <DataTablePagination
            page={currentPage}
            limit={limit}
            totalItems={totalItems}
            onPageChange={(page) => setSearchParams({ page })}
            onLimitChange={(newLimit) => setSearchParams({ limit: newLimit, page: 1 })}
            entityName="টি প্ল্যান"
          />
        </div>
      )}

      <DeleteSubscriptionPlanModal />
    </div>
  )
}
