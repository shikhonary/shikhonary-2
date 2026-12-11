"use client"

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
import {
  Calendar,
  Trash2,
  CheckCircle2,
  RefreshCw,
  MoreVertical,
  Pen,
} from "lucide-react"

import { useCreateFiscalYearModalStore } from "../store/use-create-fiscal-year-modal-store"
import { useEditFiscalYearModalStore } from "../store/use-edit-fiscal-year-modal-store"

export interface FiscalYearItem {
  id: string
  year: string
  startDate: string | Date
  endDate: string | Date
  isCurrent: boolean
}

interface FiscalYearTableProps {
  items: FiscalYearItem[]
  isLoading: boolean
  isError: boolean
  onDelete: (id: string, name: string) => void
  currentPage: number
  itemsPerPage: number
  totalItems: number
  totalPages: number
  onPageChange: (page: number) => void
  onLimitChange?: (limit: number) => void
}

export function FiscalYearTable({
  items,
  isLoading,
  isError,
  onDelete,
  currentPage,
  itemsPerPage,
  totalItems,
  totalPages,
  onPageChange,
  onLimitChange,
}: FiscalYearTableProps) {
  const openCreateModal = useCreateFiscalYearModalStore((state) => state.openModal)
  const openEditModal = useEditFiscalYearModalStore((state) => state.openModal)

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-border/80 bg-card p-10 text-center text-muted-foreground text-sm flex items-center justify-center gap-3 shadow-xs">
        <RefreshCw className="h-5 w-5 animate-spin text-indigo-600 dark:text-primary" />
        <span>অর্থবছর লোড হচ্ছে...</span>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center text-destructive text-sm font-medium">
        অর্থবছর লোড করা সম্ভব হয়নি।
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
                icon={Calendar}
                title="কোনো অর্থবছর পাওয়া যায়নি"
                description="বাজেট চক্র পরিচালনার জন্য নতুন একটি অর্থবছর (যেমন ২০২৬ বা ২০২৫-২০২৬) তৈরি করুন।"
                actionLabel="প্রথম অর্থবছর যোগ করুন"
                onAction={openCreateModal}
              />
            </TableBody>
          </Table>
        ) : (
          items.map((fy) => (
            <div
              key={fy.id}
              className="group relative flex flex-col gap-3 rounded-xl border border-border/80 bg-background p-4 transition-all duration-200 hover:border-indigo-300 dark:hover:border-primary/40 hover:shadow-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-primary/10 text-indigo-600 dark:text-primary border border-indigo-100/80 dark:border-primary/20 shrink-0">
                    <Calendar className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-base font-extrabold text-foreground font-mono truncate">
                      {fy.year}
                    </h4>
                    <div className="mt-1">
                      {fy.isCurrent ? (
                        <Badge className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40 shadow-none px-2 py-0.5 text-[10px] font-bold rounded-full inline-flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" /> বর্তমান সক্রিয় বছর
                        </Badge>
                      ) : (
                        <Badge className="bg-muted text-muted-foreground border border-border/60 shadow-none px-2 py-0.5 text-[10px] font-bold rounded-full">
                          আর্কাইভড
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="rounded-lg text-muted-foreground hover:bg-muted cursor-pointer h-8 w-8 shrink-0"
                      title="অ্যাকশন"
                    >
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="rounded-xl p-1.5 min-w-[150px]">
                    <DropdownMenuItem
                      onClick={() => openEditModal(fy.id)}
                      className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium"
                    >
                      <Pen className="h-3.5 w-3.5" />
                      <span>অর্থবছর সম্পাদনা</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => onDelete(fy.id, fy.year)}
                      className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-destructive focus:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>মুছুন</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <div className="grid grid-cols-2 gap-2 border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
                <div>
                  <span className="text-[10px] font-semibold block">শুরুর তারিখ</span>
                  <span className="font-medium text-foreground">
                    {new Date(fy.startDate).toLocaleDateString("bn-BD", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-semibold block">শেষের তারিখ</span>
                  <span className="font-medium text-foreground">
                    {new Date(fy.endDate).toLocaleDateString("bn-BD", {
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
                অর্থবছর
              </TableHead>
              <TableHead className="px-6 py-3.5 text-xs font-semibold text-muted-foreground h-auto">
                শুরুর তারিখ
              </TableHead>
              <TableHead className="px-6 py-3.5 text-xs font-semibold text-muted-foreground h-auto">
                শেষের তারিখ
              </TableHead>
              <TableHead className="px-6 py-3.5 text-xs font-semibold text-muted-foreground h-auto">
                অবস্থা
              </TableHead>
              <TableHead className="px-6 py-3.5 text-right text-xs font-semibold text-muted-foreground h-auto">
                অ্যাকশন
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-border/60">
            {items.length === 0 ? (
              <DataTableEmptyState
                columns={5}
                icon={Calendar}
                title="কোনো অর্থবছর পাওয়া যায়নি"
                description="বাজেট চক্র পরিচালনার জন্য নতুন একটি অর্থবছর (যেমন ২০২৬ বা ২০২৫-২০২৬) তৈরি করুন।"
                actionLabel="প্রথম অর্থবছর যোগ করুন"
                onAction={openCreateModal}
              />
            ) : (
              items.map((fy) => (
                <TableRow
                  key={fy.id}
                  className="hover:bg-muted/30 transition-colors border-b border-border/60"
                >
                  <TableCell className="py-4 px-6 font-bold text-indigo-600 dark:text-primary font-mono text-base">
                    {fy.year}
                  </TableCell>
                  <TableCell className="py-4 px-6 text-sm text-muted-foreground">
                    {new Date(fy.startDate).toLocaleDateString("bn-BD", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </TableCell>
                  <TableCell className="py-4 px-6 text-sm text-muted-foreground">
                    {new Date(fy.endDate).toLocaleDateString("bn-BD", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </TableCell>
                  <TableCell className="py-4 px-6">
                    {fy.isCurrent ? (
                      <Badge className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40 shadow-none px-2.5 py-0.5 text-[11px] font-bold rounded-full">
                        <CheckCircle2 className="h-3 w-3 mr-1 inline" /> বর্তমান সক্রিয় বছর
                      </Badge>
                    ) : (
                      <Badge className="bg-muted text-muted-foreground border border-border/60 shadow-none px-2.5 py-0.5 text-[11px] font-bold rounded-full">
                        আর্কাইভড
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="py-4 px-6 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="rounded-lg text-muted-foreground hover:bg-muted cursor-pointer h-8 w-8"
                          title="অ্যাকশন"
                        >
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="rounded-xl p-1.5 min-w-[150px]">
                        <DropdownMenuItem
                          onClick={() => openEditModal(fy.id)}
                          className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium"
                        >
                          <Pen className="h-3.5 w-3.5" />
                          <span>অর্থবছর সম্পাদনা</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => onDelete(fy.id, fy.year)}
                          className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-destructive focus:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>মুছুন</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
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
          entityName="টি অর্থবছর"
        />
      )}
    </div>
  )
}
