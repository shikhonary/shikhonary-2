"use client"

import { Shield, Plus } from "lucide-react"
import { MODULE_KEYS } from "@workspace/utils"
import { PageHeader } from "@/components/shared/page-header"
import { useRolesList } from "../services/use-role"
import { useDeleteRoleModalStore } from "../store/use-delete-role-modal-store"
import { useCreateRoleModalStore } from "../store/use-create-role-modal-store"
import { RoleStatsCards } from "./role-stats-cards"
import { RoleFilters } from "./role-filters"
import { RoleTable } from "./role-table"
import { DeleteRoleModal } from "./delete-role-modal"
import { CreateRoleModal } from "./create-role-modal"
import { EditRoleModal } from "./edit-role-modal"
import { useRoleSearchParams } from "../hooks/use-role-search-params"

export function RoleListView() {
  const [{ query: searchQuery, sort: selectedSort, page: currentPage, limit }, setSearchParams] =
    useRoleSearchParams()

  const openCreateModal = useCreateRoleModalStore((state) => state.openModal)
  const openDeleteModal = useDeleteRoleModalStore((state) => state.openModal)

  const { data: rolesData, isLoading, isError } = useRolesList({
    limit,
    cursor: undefined,
    query: searchQuery || undefined,
  })

  const allItems = rolesData?.roles ?? []
  const totalItems = allItems.length
  const totalPages = rolesData?.nextCursor ? currentPage + 1 : currentPage
  const adminAccessCount = allItems.filter((item) => item.isAdminAccess).length
  const systemCount = allItems.filter((item) => item.isSystem).length

  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto space-y-6 sm:space-y-8 animate-in fade-in duration-200">
      <PageHeader
        title="রোল ও অনুমতি ব্যবস্থাপনা"
        description="সিস্টেমের রোল এবং অ্যাডমিন পোর্টালের মডিউলভিত্তিক অনুমতি পরিচালনা করুন।"
        icon={Shield}
        badge={{ label: "রোল মডিউল", variant: "indigo" }}
        action={{
          label: "নতুন রোল যোগ করুন",
          onClick: openCreateModal,
          icon: Plus,
          permission: { module: MODULE_KEYS.ROLE, action: "create" },
        }}
      />

      <RoleStatsCards
        totalCount={totalItems}
        adminAccessCount={adminAccessCount}
        systemCount={systemCount}
        isLoading={isLoading}
      />

      <RoleFilters
        searchQuery={searchQuery}
        onSearchChange={(query) => {
          setSearchParams({ query, page: 1 })
        }}
        selectedSort={selectedSort}
        onSortChange={(sort) => {
          setSearchParams({ sort: sort as any, page: 1 })
        }}
      />

      <RoleTable
        items={allItems}
        isLoading={isLoading}
        isError={isError}
        isDeleting={false}
        onDelete={(id, name) => openDeleteModal(id, name)}
        currentPage={currentPage}
        itemsPerPage={limit}
        totalItems={totalItems}
        totalPages={totalPages}
        onPageChange={(page) => setSearchParams({ page })}
        onLimitChange={(newLimit) => {
          setSearchParams({ limit: newLimit, page: 1 })
        }}
      />

      <DeleteRoleModal />
      <CreateRoleModal />
      <EditRoleModal />
    </div>
  )
}
