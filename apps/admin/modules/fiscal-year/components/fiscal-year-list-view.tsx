"use client"

import { Calendar, Plus } from "lucide-react"
import { PageHeader } from "@/components/shared/page-header"
import { useFiscalYearsList } from "../services/use-fiscal-year"
import { useDeleteFiscalYearModalStore } from "../store/use-delete-fiscal-year-modal-store"
import { useCreateFiscalYearModalStore } from "../store/use-create-fiscal-year-modal-store"
import { FiscalYearStatsCards } from "./fiscal-year-stats-cards"
import { FiscalYearFilters } from "./fiscal-year-filters"
import { FiscalYearTable } from "./fiscal-year-table"
import { DeleteFiscalYearModal } from "./delete-fiscal-year-modal"
import { CreateFiscalYearModal } from "./create-fiscal-year-modal"
import { EditFiscalYearModal } from "./edit-fiscal-year-modal"
import { useFiscalYearSearchParams } from "../hooks/use-fiscal-year-search-params"

export function FiscalYearListView() {
  const [{ query: searchQuery, sort: selectedSort, page: currentPage, limit }, setSearchParams] =
    useFiscalYearSearchParams()

  const openCreateModal = useCreateFiscalYearModalStore((state) => state.openModal)
  const openDeleteModal = useDeleteFiscalYearModalStore((state) => state.openModal)

  const { data: fiscalYearData, isLoading, isError } = useFiscalYearsList({
    limit,
    page: currentPage,
    query: searchQuery || undefined,
    sort: selectedSort || undefined,
  })

  const displayItems = fiscalYearData?.fiscalYears ?? []
  const totalItems = fiscalYearData?.totalItems ?? displayItems.length
  const totalPages = Math.max(1, Math.ceil(totalItems / limit))
  const currentCount = displayItems.filter((item) => item.isCurrent).length
  const archivedCount = Math.max(0, totalItems - currentCount)

  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto space-y-6 sm:space-y-8 animate-in fade-in duration-200">
      <PageHeader
        title="অর্থবছর ব্যবস্থাপনা"
        description="সকল স্কুল পোর্টালের বার্ষিক আর্থিক ও প্রশাসনিক সময়কাল পরিচালনা করুন।"
        icon={Calendar}
        badge={{ label: "অর্থবছর মডিউল", variant: "indigo" }}
        action={{
          label: "অর্থবছর যোগ করুন",
          onClick: openCreateModal,
          icon: Plus,
        }}
      />

      <FiscalYearStatsCards
        totalCount={totalItems}
        currentCount={currentCount}
        archivedCount={archivedCount}
        isLoading={isLoading}
      />

      <FiscalYearFilters
        searchQuery={searchQuery}
        onSearchChange={(query) => {
          setSearchParams({ query, page: 1 })
        }}
        selectedSort={selectedSort}
        onSortChange={(sort) => {
          setSearchParams({ sort: sort as any, page: 1 })
        }}
      />

      <FiscalYearTable
        items={displayItems}
        isLoading={isLoading}
        isError={isError}
        onDelete={(id, name) => openDeleteModal(id, name)}
        currentPage={currentPage}
        itemsPerPage={limit}
        totalItems={totalItems}
        totalPages={totalPages}
        onPageChange={(page) => setSearchParams({ page })}
        onLimitChange={(newLimit) => setSearchParams({ limit: newLimit, page: 1 })}
      />

      <DeleteFiscalYearModal />
      <CreateFiscalYearModal />
      <EditFiscalYearModal />
    </div>
  )
}
