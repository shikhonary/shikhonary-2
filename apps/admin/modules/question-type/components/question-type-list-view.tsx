"use client"

import React, { useState } from "react"
import { HelpCircle, Plus, Coins } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { PageHeader } from "@/components/shared/page-header"
import { useQuestionTypesList, useToggleQuestionTypeStatus } from "../services/use-question-type"
import { useDeleteQuestionTypeModalStore } from "../store/use-delete-question-type-modal-store"
import { QuestionTypeStatsCards } from "./question-type-stats-cards"
import { QuestionTypeFilters } from "./question-type-filters"
import { QuestionTypeTable } from "./question-type-table"
import { DeleteQuestionTypeModal } from "./delete-question-type-modal"
import { BatchCreditPricingModal } from "./batch-credit-pricing-modal"
import { useQuestionTypeSearchParams } from "../hooks/use-question-type-search-params"

export function QuestionTypeListView() {
  const [isBatchPricingOpen, setIsBatchPricingOpen] = useState(false)
  const [{ query: searchQuery, sort: selectedSort, page: currentPage, limit }, setSearchParams] =
    useQuestionTypeSearchParams()

  const openDeleteModal = useDeleteQuestionTypeModalStore((state) => state.openModal)
  const toggleStatusMutation = useToggleQuestionTypeStatus()

  const { data: listData, isLoading, isError } = useQuestionTypesList({
    limit,
    page: currentPage,
    query: searchQuery || undefined,
    sort: selectedSort || undefined,
  })

  const displayItems = listData?.questionTypes ?? []
  const totalItems = listData?.totalItems ?? displayItems.length
  const totalPages = Math.max(1, Math.ceil(totalItems / limit))
  const activeCount = displayItems.filter((item) => item.isActive).length
  const inactiveCount = displayItems.filter((item) => !item.isActive).length

  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto space-y-6 sm:space-y-8 animate-in fade-in duration-200">
      <PageHeader
        title="প্রশ্নের ধরন"
        description="সিস্টেমের প্রশ্নের ধরন, নির্ধারিত নম্বর, অবস্থান এবং অনুবাদ লেবেল পরিচালনা করুন।"
        icon={HelpCircle}
        badge={{ label: "প্রশ্নের ধরন মডিউল", variant: "indigo" }}
        action={{
          label: "নতুন ধরন যোগ করুন",
          href: "/question-types/create",
          icon: Plus,
        }}
      >
        <Button
          type="button"
          variant="outline"
          onClick={() => setIsBatchPricingOpen(true)}
          className="h-10 rounded-xl border-amber-500/40 text-amber-700 dark:text-amber-400 hover:bg-amber-500/10 px-4 text-xs sm:text-sm font-bold cursor-pointer gap-2"
        >
          <Coins className="h-4 w-4 text-amber-600" />
          <span>ক্রেডিট মূল্য নির্ধারণ</span>
        </Button>
      </PageHeader>

      <QuestionTypeStatsCards
        totalCount={totalItems}
        activeCount={activeCount}
        inactiveCount={inactiveCount}
        isLoading={isLoading}
      />

      <QuestionTypeFilters
        searchQuery={searchQuery}
        onSearchChange={(query) => {
          setSearchParams({ query, page: 1 })
        }}
        selectedSort={selectedSort}
        onSortChange={(sort) => {
          setSearchParams({ sort: sort as any, page: 1 })
        }}
      />

      <QuestionTypeTable
        items={displayItems}
        isLoading={isLoading}
        isError={isError}
        onDelete={(id, name) => openDeleteModal(id, name)}
        onToggleActive={(id) => toggleStatusMutation.mutate({ id })}
        currentPage={currentPage}
        itemsPerPage={limit}
        totalItems={totalItems}
        totalPages={totalPages}
        onPageChange={(page) => setSearchParams({ page })}
        onLimitChange={(newLimit) => setSearchParams({ limit: newLimit, page: 1 })}
      />

      <DeleteQuestionTypeModal />

      <BatchCreditPricingModal
        open={isBatchPricingOpen}
        onOpenChange={setIsBatchPricingOpen}
      />
    </div>
  )
}
