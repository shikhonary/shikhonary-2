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
import { DataTablePagination } from "@/components/shared/data-table-pagination"
import { DataTableEmptyState } from "@/components/shared/data-table-empty-state"
import { MoreVertical, Pen, Trash, Shield, KeyRound, Calendar, Users, Layers, RefreshCw } from "lucide-react"
import { MODULE_KEYS, toBengaliDigits } from "@workspace/utils"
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

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-border/80 bg-card p-10 text-center text-muted-foreground text-sm flex items-center justify-center gap-3 shadow-xs">
        <RefreshCw className="h-5 w-5 animate-spin text-indigo-600 dark:text-primary" />
        <span>রোল লোড হচ্ছে...</span>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center text-destructive text-sm font-medium">
        রোল লোড করা সম্ভব হয়নি।
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs">
      {/* Mobile Card List View (< md) */}
      <div className="grid grid-cols-1 gap-3 p-3 sm:p-4 md:hidden">
        {items.length === 0 ? (
          <Table>
            <TableBody>
              <DataTableEmptyState
                columns={1}
                icon={Shield}
                title="কোনো রোল পাওয়া যায়নি"
                description="শুরু করতে আপনার প্রথম সিস্টেম রোল তৈরি করুন।"
                actionLabel="রোল তৈরি করুন"
                onAction={openCreateModal}
              />
            </TableBody>
          </Table>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="group relative flex flex-col gap-3 rounded-xl border border-border/80 bg-background p-4 transition-all duration-200 hover:border-indigo-300 dark:hover:border-primary/40 hover:shadow-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-primary/10 text-indigo-600 dark:text-primary border border-indigo-100/80 dark:border-primary/20 shrink-0">
                    <Shield className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-base font-extrabold text-foreground truncate">
                        {item.name}
                      </h4>
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {item.code}
                      </Badge>
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground mt-0.5 truncate">
                      {item.description || "কোনো বিবরণ নেই।"}
                    </p>
                  </div>
                </div>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="rounded-lg text-muted-foreground hover:bg-muted cursor-pointer h-8 w-8 shrink-0"
                      title="অ্যাকশন"
                    >
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="rounded-xl p-1.5 min-w-[165px]">
                    {item.code !== "SUPER_ADMIN" && (
                      <PermissionGate module={MODULE_KEYS.ROLE} action="read">
                        <DropdownMenuItem asChild className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium">
                          <Link href={`/roles/${item.id}/permissions`}>
                            <KeyRound className="h-3.5 w-3.5 text-indigo-600 dark:text-primary" />
                            <span>অনুমতি পরিচালনা</span>
                          </Link>
                        </DropdownMenuItem>
                      </PermissionGate>
                    )}
                    <PermissionGate module={MODULE_KEYS.ROLE} action="update">
                      <DropdownMenuItem
                        onClick={() => openEditModal(item.id)}
                        className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium"
                      >
                        <Pen className="h-3.5 w-3.5" />
                        <span>সম্পাদনা</span>
                      </DropdownMenuItem>
                    </PermissionGate>
                    {!item.isSystem && (
                      <PermissionGate module={MODULE_KEYS.ROLE} action="delete">
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={() => onDelete(item.id, item.name)}
                          disabled={isDeleting}
                          className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-destructive focus:text-destructive"
                        >
                          <Trash className="h-3.5 w-3.5" />
                          <span>মুছুন</span>
                        </DropdownMenuItem>
                      </PermissionGate>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {item.isSystem && (
                  <Badge variant="secondary" className="text-[10px]">সিস্টেম</Badge>
                )}
                {item.isAdminAccess && (
                  <Badge className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40 text-[10px] shadow-none">
                    অ্যাডমিন অ্যাক্সেস
                  </Badge>
                )}
                {item._count && (
                  <span className="text-[11px] text-muted-foreground flex items-center gap-2 ml-auto">
                    <span>{toBengaliDigits(String(item._count.users))} জন</span>
                    <span>•</span>
                    <span>
                      {item.code === "SUPER_ADMIN"
                        ? "সকল মডিউল"
                        : `${toBengaliDigits(String(item._count.permissions))}টি মডিউল`}
                    </span>
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-border/60 pt-2.5 text-[11px] text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>
                    যুক্ত হয়েছে:{" "}
                    {new Date(item.createdAt).toLocaleDateString("bn-BD", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table View (>= md) */}
      <div className="hidden md:block">
        <Table className="w-full text-left">
          <TableHeader className="bg-muted/40 border-b border-border/80">
            <TableRow className="border-b border-border/80 hover:bg-transparent">
              <TableHead className="px-6 py-3.5 text-xs font-semibold text-muted-foreground h-auto">
                রোল
              </TableHead>
              <TableHead className="px-6 py-3.5 text-xs font-semibold text-muted-foreground h-auto">
                অ্যাক্সেস ও আওতা
              </TableHead>
              <TableHead className="px-6 py-3.5 text-xs font-semibold text-muted-foreground h-auto">
                বিবরণ
              </TableHead>
              <TableHead className="px-6 py-3.5 text-right text-xs font-semibold text-muted-foreground h-auto">
                অ্যাকশন
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-border/60">
            {items.length === 0 ? (
              <DataTableEmptyState
                columns={4}
                icon={Shield}
                title="কোনো রোল পাওয়া যায়নি"
                description="শুরু করতে আপনার প্রথম সিস্টেম রোল তৈরি করুন।"
                actionLabel="রোল তৈরি করুন"
                onAction={openCreateModal}
              />
            ) : (
              items.map((item) => (
                <TableRow
                  key={item.id}
                  className="hover:bg-muted/30 transition-colors border-b border-border/60"
                >
                  <TableCell className="py-4 px-6">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <span className="text-base font-bold text-foreground">
                          {item.name}
                        </span>
                        {item.isSystem && (
                          <Badge variant="secondary" className="text-[10px]">
                            সিস্টেম
                          </Badge>
                        )}
                      </div>
                      <span className="font-mono text-xs text-muted-foreground">{item.code}</span>
                    </div>
                  </TableCell>

                  <TableCell className="py-4 px-6">
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center gap-1.5">
                        {item.isAdminAccess ? (
                          <Badge className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40 text-[10px] shadow-none">
                            অ্যাডমিন অ্যাক্সেস
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-[10px] text-muted-foreground">
                            নন-অ্যাডমিন
                          </Badge>
                        )}
                      </div>
                      {item._count && (
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3.5 w-3.5" />
                            {toBengaliDigits(String(item._count.users))}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Layers className="h-3.5 w-3.5" />
                            {item.code === "SUPER_ADMIN"
                              ? "সকল"
                              : toBengaliDigits(String(item._count.permissions))}
                          </span>
                        </div>
                      )}
                    </div>
                  </TableCell>

                  <TableCell className="py-4 px-6">
                    <span className="text-sm text-muted-foreground max-w-sm block truncate">
                      {item.description || (
                        <span className="italic text-muted-foreground/70">কোনো বিবরণ নেই</span>
                      )}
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
                            className="rounded-lg border-border/80 text-xs font-semibold gap-1.5 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-primary"
                          >
                            <Link href={`/roles/${item.id}/permissions`}>
                              <KeyRound className="h-3.5 w-3.5" />
                              <span>অনুমতি</span>
                            </Link>
                          </Button>
                        </PermissionGate>
                      )}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="rounded-lg text-muted-foreground hover:bg-muted cursor-pointer h-8 w-8"
                            title="অ্যাকশন"
                          >
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="rounded-xl p-1.5 min-w-[160px]">
                          <PermissionGate module={MODULE_KEYS.ROLE} action="update">
                            <DropdownMenuItem
                              onClick={() => openEditModal(item.id)}
                              className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium"
                            >
                              <Pen className="h-3.5 w-3.5" />
                              <span>রোল সম্পাদনা</span>
                            </DropdownMenuItem>
                          </PermissionGate>
                          {!item.isSystem && (
                            <PermissionGate module={MODULE_KEYS.ROLE} action="delete">
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() => onDelete(item.id, item.name)}
                                disabled={isDeleting}
                                className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-destructive focus:text-destructive"
                              >
                                <Trash className="h-3.5 w-3.5" />
                                <span>মুছুন</span>
                              </DropdownMenuItem>
                            </PermissionGate>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {totalItems > 0 && (
        <DataTablePagination
          page={currentPage}
          limit={itemsPerPage}
          totalItems={totalItems}
          onPageChange={onPageChange}
          onLimitChange={onLimitChange}
          entityName="টি রোল"
        />
      )}
    </div>
  )
}
