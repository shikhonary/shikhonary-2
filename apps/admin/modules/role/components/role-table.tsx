"use client"

import Link from "next/link"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@workspace/ui/components/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { MoreVertical, Pen, Trash, Shield, KeyRound, Calendar, Users, Layers } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@workspace/ui/components/select"
import { MODULE_KEYS } from "@workspace/utils"
import { PermissionGate } from "@/components/shared/permission-gate"
import { useCreateRoleModalStore } from "../store/use-create-role-modal-store"
import { useEditRoleModalStore } from "../store/use-edit-role-modal-store"

export interface RoleItem {
  id: string
  name: string
  code: string
  description: string | null
  isSystem: boolean
  isAdminAccess: boolean
  _count?: {
    users: number
    permissions: number
  }
  createdAt: string | Date
  updatedAt: string | Date
}

interface RoleTableProps {
  items: RoleItem[]
  isLoading: boolean
  isError: boolean
  isDeleting: boolean
  onDelete: (id: string, name: string) => void
  currentPage: number
  itemsPerPage: number
  totalItems: number
  totalPages: number
  onPageChange: (page: number) => void
  onLimitChange?: (limit: number) => void
}

export function RoleTable({
  items,
  isLoading,
  isError,
  isDeleting,
  onDelete,
  currentPage,
  itemsPerPage,
  totalItems,
  totalPages,
  onPageChange,
  onLimitChange,
}: RoleTableProps) {
  const openCreateModal = useCreateRoleModalStore((state) => state.openModal)
  const openEditModal = useEditRoleModalStore((state) => state.openModal)

  const displayStart = totalItems > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0
  const displayEnd = Math.min(currentPage * itemsPerPage, totalItems)

  return (
    <div className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-lowest shadow-xs">
      {isLoading ? (
        <div className="p-4 md:p-12">
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 w-full rounded-xl bg-surface-container-high animate-pulse" />
            ))}
          </div>
          <div className="hidden md:flex items-center justify-center p-8 text-on-surface-variant">
            <span className="material-symbols-outlined animate-spin text-3xl text-primary">
              progress_activity
            </span>
            <span className="ml-3 font-body-md">Loading roles...</span>
          </div>
        </div>
      ) : isError ? (
        <div className="p-8 text-center text-error">
          <span className="material-symbols-outlined text-4xl">error</span>
          <p className="mt-2 font-body-md font-medium">Failed to load roles.</p>
        </div>
      ) : items.length === 0 ? (
        <div className="p-8 sm:p-12 text-center">
          <Shield className="mx-auto h-12 w-12 text-outline" />
          <h3 className="mt-4 font-headline-md text-lg font-bold text-on-surface">
            No Roles Found
          </h3>
          <p className="mt-1 font-body-md text-sm text-on-surface-variant">
            Get started by creating your first system role.
          </p>
          <PermissionGate module={MODULE_KEYS.ROLE} action="create">
            <div className="mt-6">
              <Button
                onClick={openCreateModal}
                className="inline-flex items-center space-x-2 rounded-lg bg-primary-container px-6 py-2.5 font-bold text-on-primary-container hover:bg-primary hover:text-white h-auto cursor-pointer"
              >
                <span className="material-symbols-outlined text-base">add</span>
                <span>Create Role</span>
              </Button>
            </div>
          </PermissionGate>
        </div>
      ) : (
        <div>
          {/* Mobile Card List View (< md) */}
          <div className="grid grid-cols-1 gap-3 p-3 sm:p-4 md:hidden">
            {items.map((item) => (
              <div
                key={item.id}
                className="group relative flex flex-col gap-3 rounded-xl border border-outline-variant/30 bg-surface-container-low p-4 transition-all duration-200 hover:border-primary/30 hover:shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
                      <Shield className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-headline-md text-base font-extrabold text-on-surface truncate">
                          {item.name}
                        </h4>
                        <Badge variant="outline" className="font-mono text-[10px]">
                          {item.code}
                        </Badge>
                      </div>
                      <p className="font-body-md text-xs leading-relaxed text-on-surface-variant mt-0.5 truncate">
                        {item.description || "No description provided."}
                      </p>
                    </div>
                  </div>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="rounded-lg p-2 text-on-surface-variant hover:bg-surface-container-high cursor-pointer h-8 w-8 shrink-0"
                        title="Actions"
                      >
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="bg-white border border-outline-variant shadow-md rounded-xl p-1.5 min-w-[165px]">
                      {item.code !== "SUPER_ADMIN" && (
                        <PermissionGate module={MODULE_KEYS.ROLE} action="read">
                          <DropdownMenuItem asChild className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-on-surface hover:bg-surface-container-high">
                            <Link href={`/roles/${item.id}/permissions`}>
                              <KeyRound className="h-3.5 w-3.5 text-primary" />
                              <span>Manage Permissions</span>
                            </Link>
                          </DropdownMenuItem>
                        </PermissionGate>
                      )}
                      <PermissionGate module={MODULE_KEYS.ROLE} action="update">
                        <DropdownMenuItem
                          onClick={() => openEditModal(item.id)}
                          className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-on-surface hover:bg-surface-container-high"
                        >
                          <Pen className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </DropdownMenuItem>
                      </PermissionGate>
                      {!item.isSystem && (
                        <PermissionGate module={MODULE_KEYS.ROLE} action="delete">
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => onDelete(item.id, item.name)}
                            disabled={isDeleting}
                            className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-error hover:bg-error-container/20"
                          >
                            <Trash className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </DropdownMenuItem>
                        </PermissionGate>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {item.isSystem && (
                    <Badge variant="secondary" className="text-[10px]">System</Badge>
                  )}
                  {item.isAdminAccess && (
                    <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px]">
                      Admin Access
                    </Badge>
                  )}
                  {item._count && (
                    <span className="text-[11px] text-on-surface-variant flex items-center gap-2 ml-auto">
                      <span>{item._count.users} users</span>
                      <span>•</span>
                      <span>
                        {item.code === "SUPER_ADMIN"
                          ? "All modules"
                          : `${item._count.permissions} modules`}
                      </span>
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-outline-variant/20 pt-2.5 text-[11px] text-outline">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-outline" />
                    <span>
                      Added {new Date(item.createdAt).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table View (>= md) */}
          <div className="hidden md:block">
            <Table className="w-full text-left font-body-md">
              <TableHeader className="bg-surface-container-low border-b border-outline-variant">
                <TableRow className="border-b border-outline-variant bg-surface-container-low hover:bg-surface-container-low">
                  <TableHead className="px-6 py-4 font-label-sm font-semibold tracking-wider text-outline uppercase h-auto">
                    Role
                  </TableHead>
                  <TableHead className="px-6 py-4 font-label-sm font-semibold tracking-wider text-outline uppercase h-auto">
                    Access & Coverage
                  </TableHead>
                  <TableHead className="px-6 py-4 font-label-sm font-semibold tracking-wider text-outline uppercase h-auto">
                    Description
                  </TableHead>
                  <TableHead className="px-6 py-4 text-right font-label-sm font-semibold tracking-wider text-outline uppercase h-auto">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-outline-variant/30">
                {items.map((item) => (
                  <TableRow
                    key={item.id}
                    className="hover:bg-surface-container-low transition-all duration-200 ease-in-out group border-b border-outline-variant/30"
                  >
                    <TableCell className="py-4 px-6">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <span className="font-headline-md text-base font-bold text-on-surface">
                            {item.name}
                          </span>
                          {item.isSystem && (
                            <Badge variant="secondary" className="text-[10px]">
                              SYSTEM
                            </Badge>
                          )}
                        </div>
                        <span className="font-mono text-xs text-outline">{item.code}</span>
                      </div>
                    </TableCell>

                    <TableCell className="py-4 px-6">
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center gap-1.5">
                          {item.isAdminAccess ? (
                            <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px]">
                              Admin Access
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-[10px] text-outline">
                              Non-Admin
                            </Badge>
                          )}
                        </div>
                        {item._count && (
                          <div className="flex items-center gap-3 text-xs text-on-surface-variant">
                            <span className="inline-flex items-center gap-1">
                              <Users className="h-3.5 w-3.5" />
                              {item._count.users}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Layers className="h-3.5 w-3.5" />
                              {item.code === "SUPER_ADMIN"
                                ? "All"
                                : item._count.permissions}
                            </span>
                          </div>
                        )}
                      </div>
                    </TableCell>

                    <TableCell className="py-4 px-6">
                      <span className="font-body-md text-sm text-on-surface-variant max-w-sm block truncate">
                        {item.description || <span className="italic text-outline">No description</span>}
                      </span>
                    </TableCell>

                    <TableCell className="py-4 px-6 text-right">
                      <div className="inline-flex items-center gap-1.5 justify-end">
                        {item.code !== "SUPER_ADMIN" && (
                          <PermissionGate module={MODULE_KEYS.ROLE} action="read">
                            <Button
                              asChild
                              variant="outline"
                              size="sm"
                              className="rounded-lg border-outline-variant text-xs font-semibold gap-1.5 hover:border-primary hover:text-primary"
                            >
                              <Link href={`/roles/${item.id}/permissions`}>
                                <KeyRound className="h-3.5 w-3.5" />
                                <span>Permissions</span>
                              </Link>
                            </Button>
                          </PermissionGate>
                        )}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              className="rounded-lg p-2 text-on-surface-variant hover:bg-surface-container-high cursor-pointer h-8 w-8"
                              title="Actions"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="bg-white border border-outline-variant shadow-md rounded-xl p-1.5 min-w-[160px]">
                            <PermissionGate module={MODULE_KEYS.ROLE} action="update">
                              <DropdownMenuItem
                                onClick={() => openEditModal(item.id)}
                                className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-on-surface hover:bg-surface-container-high"
                              >
                                <Pen className="h-3.5 w-3.5" />
                                <span>Edit Role</span>
                              </DropdownMenuItem>
                            </PermissionGate>
                            {!item.isSystem && (
                              <PermissionGate module={MODULE_KEYS.ROLE} action="delete">
                                <DropdownMenuItem
                                  variant="destructive"
                                  onClick={() => onDelete(item.id, item.name)}
                                  disabled={isDeleting}
                                  className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-error hover:bg-error-container/20"
                                >
                                  <Trash className="h-3.5 w-3.5" />
                                  <span>Delete</span>
                                </DropdownMenuItem>
                              </PermissionGate>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-outline-variant bg-surface-container-low px-4 sm:px-6 py-4">
            <div className="flex items-center gap-4 flex-wrap justify-center sm:justify-start">
              <p className="font-body-md text-xs sm:text-sm text-on-surface-variant">
                Showing <span className="font-bold">{displayStart}-{displayEnd}</span> of <span className="font-bold">{totalItems}</span> roles
              </p>
              {onLimitChange && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-outline font-medium">Rows per page:</span>
                  <Select
                    value={String(itemsPerPage)}
                    onValueChange={(val) => onLimitChange(Number(val) || 10)}
                  >
                    <SelectTrigger className="h-8 rounded-lg border border-outline-variant bg-white px-2.5 font-body-md text-xs w-auto gap-1">
                      <SelectValue placeholder="Per Page" />
                    </SelectTrigger>
                    <SelectContent className="bg-white border border-outline-variant shadow-md rounded-lg min-w-[80px]">
                      <SelectItem value="5">5</SelectItem>
                      <SelectItem value="10">10</SelectItem>
                      <SelectItem value="20">20</SelectItem>
                      <SelectItem value="50">50</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <Button
                variant="outline"
                size="icon"
                disabled={currentPage === 1}
                onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                className="size-8 sm:size-10 rounded-lg border border-outline-variant transition-colors hover:bg-surface-container-high disabled:opacity-30"
              >
                <span className="material-symbols-outlined text-sm sm:text-base">chevron_left</span>
              </Button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                <Button
                  key={pageNum}
                  variant={currentPage === pageNum ? "default" : "ghost"}
                  onClick={() => onPageChange(pageNum)}
                  className={`size-8 sm:size-10 rounded-lg font-body-md text-xs sm:text-sm transition-colors ${
                    currentPage === pageNum
                      ? "bg-primary font-bold text-on-primary hover:bg-primary"
                      : "hover:bg-surface-container-high text-on-surface"
                  }`}
                >
                  {pageNum}
                </Button>
              ))}
              <Button
                variant="outline"
                size="icon"
                disabled={currentPage === totalPages}
                onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
                className="size-8 sm:size-10 rounded-lg border border-outline-variant transition-colors hover:bg-surface-container-high disabled:opacity-30"
              >
                <span className="material-symbols-outlined text-sm sm:text-base">chevron_right</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
