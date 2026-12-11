"use client"

import { useRouter } from "next/navigation"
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
import { toBengaliDigits } from "@workspace/utils"
import {
  HelpCircle,
  Trash2,
  MoreVertical,
  Pen,
  ToggleLeft,
  ToggleRight,
  Hash,
  Award,
  Coins,
  RefreshCw,
} from "lucide-react"

export interface QuestionTypeItem {
  id: string
  nameEn: string
  nameBn: string
  label?: string | null
  mark: number
  position: number
  creditCost?: number
  isActive: boolean
  descriptionEn?: string | null
  descriptionBn?: string | null
}

interface QuestionTypeTableProps {
  items: QuestionTypeItem[]
  isLoading: boolean
  isError: boolean
  onDelete: (id: string, name: string) => void
  onToggleActive: (id: string, currentStatus: boolean) => void
  currentPage: number
  itemsPerPage: number
  totalItems: number
  totalPages: number
  onPageChange: (page: number) => void
  onLimitChange?: (limit: number) => void
}

export function QuestionTypeTable({
  items,
  isLoading,
  isError,
  onDelete,
  onToggleActive,
  currentPage,
  itemsPerPage,
  totalItems,
  totalPages,
  onPageChange,
  onLimitChange,
}: QuestionTypeTableProps) {
  const router = useRouter()

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-border/80 bg-card p-10 text-center text-muted-foreground text-sm flex items-center justify-center gap-3 shadow-xs">
        <RefreshCw className="h-5 w-5 animate-spin text-indigo-600 dark:text-primary" />
        <span>প্রশ্নের ধরন লোড হচ্ছে...</span>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center text-destructive text-sm font-medium">
        প্রশ্নের ধরন লোড করা সম্ভব হয়নি।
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
                icon={HelpCircle}
                title="কোনো প্রশ্নের ধরন পাওয়া যায়নি"
                description="শুরু করতে নতুন একটি প্রশ্নের ধরন যোগ করুন।"
                actionLabel="নতুন ধরন যোগ করুন"
                onAction={() => router.push("/question-types/create")}
              />
            </TableBody>
          </Table>
        ) : (
          items.map((qt) => (
            <div
              key={qt.id}
              className="group relative flex flex-col gap-3 rounded-xl border border-border/80 bg-background p-4 transition-all duration-200 hover:border-indigo-300 dark:hover:border-primary/40 hover:shadow-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-indigo-50 dark:bg-primary/10 text-indigo-600 dark:text-primary border border-indigo-100/80 dark:border-primary/20 shrink-0">
                    <HelpCircle className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-base font-extrabold text-foreground truncate">
                      {qt.nameEn}
                    </h4>
                    <p className="text-xs text-muted-foreground truncate">{qt.nameBn}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <Badge
                        variant="outline"
                        className="rounded-md border border-border/80 bg-muted/40 px-1.5 py-0 text-[10px] font-bold text-muted-foreground"
                      >
                        {qt.label || "-"}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold border shadow-none ${
                          qt.isActive
                            ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200/60 dark:border-emerald-800/40"
                            : "bg-muted text-muted-foreground border-border/60"
                        }`}
                      >
                        {qt.isActive ? "সক্রিয়" : "নিষ্ক্রিয়"}
                      </Badge>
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
                      onClick={() => router.push(`/question-types/${qt.id}/edit`)}
                      className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium"
                    >
                      <Pen className="h-3.5 w-3.5" />
                      <span>সম্পাদনা করুন</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => onToggleActive(qt.id, qt.isActive)}
                      className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium"
                    >
                      {qt.isActive ? (
                        <>
                          <ToggleLeft className="h-3.5 w-3.5 text-amber-500" />
                          <span>নিষ্ক্রিয় করুন</span>
                        </>
                      ) : (
                        <>
                          <ToggleRight className="h-3.5 w-3.5 text-emerald-500" />
                          <span>সক্রিয় করুন</span>
                        </>
                      )}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => onDelete(qt.id, qt.nameEn)}
                      className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-destructive focus:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>মুছুন</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <div className="flex items-center gap-1.5 border-t border-border/60 pt-2.5 text-xs text-muted-foreground font-medium justify-between">
                <span className="flex items-center gap-1">
                  <Award className="h-3.5 w-3.5" /> নম্বর:{" "}
                  <span className="font-bold text-foreground">{toBengaliDigits(String(qt.mark))}</span>
                </span>
                <span className="flex items-center gap-1">
                  <Coins className="h-3.5 w-3.5 text-amber-500" /> ক্রেডিট:{" "}
                  <span className="font-bold text-foreground">
                    {toBengaliDigits(String(qt.creditCost ?? 1))}
                  </span>
                </span>
                <span className="flex items-center gap-1">
                  <Hash className="h-3.5 w-3.5" /> অবস্থান:{" "}
                  <span className="font-bold text-foreground">
                    {toBengaliDigits(String(qt.position))}
                  </span>
                </span>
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
                নাম (ইংরেজি)
              </TableHead>
              <TableHead className="px-6 py-3.5 text-xs font-semibold text-muted-foreground h-auto">
                নাম (বাংলা)
              </TableHead>
              <TableHead className="px-6 py-3.5 text-xs font-semibold text-muted-foreground h-auto">
                লেবেল / কোড
              </TableHead>
              <TableHead className="px-6 py-3.5 text-xs font-semibold text-muted-foreground h-auto">
                নম্বর
              </TableHead>
              <TableHead className="px-6 py-3.5 text-xs font-semibold text-muted-foreground h-auto">
                ক্রেডিট খরচ
              </TableHead>
              <TableHead className="px-6 py-3.5 text-xs font-semibold text-muted-foreground h-auto">
                অবস্থান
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
                columns={8}
                icon={HelpCircle}
                title="কোনো প্রশ্নের ধরন পাওয়া যায়নি"
                description="শুরু করতে নতুন একটি প্রশ্নের ধরন যোগ করুন।"
                actionLabel="নতুন ধরন যোগ করুন"
                onAction={() => router.push("/question-types/create")}
              />
            ) : (
              items.map((qt) => (
                <TableRow
                  key={qt.id}
                  className="hover:bg-muted/30 transition-colors border-b border-border/60"
                >
                  <TableCell className="py-4 px-6 text-foreground font-semibold">
                    {qt.nameEn}
                  </TableCell>
                  <TableCell className="py-4 px-6 text-muted-foreground">
                    {qt.nameBn}
                  </TableCell>
                  <TableCell className="py-4 px-6">
                    <Badge
                      variant="outline"
                      className="rounded-md border border-border/80 bg-muted/40 px-2 py-0.5 text-xs font-bold text-muted-foreground"
                    >
                      {qt.label || "-"}
                    </Badge>
                  </TableCell>
                  <TableCell className="py-4 px-6 text-foreground font-medium">
                    {toBengaliDigits(String(qt.mark))}
                  </TableCell>
                  <TableCell className="py-4 px-6 font-semibold">
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-500/10 px-2 py-0.5 text-xs font-bold text-amber-700 dark:text-amber-400">
                      <Coins className="h-3.5 w-3.5 text-amber-500" />
                      {toBengaliDigits(String(qt.creditCost ?? 1))}
                    </span>
                  </TableCell>
                  <TableCell className="py-4 px-6 text-muted-foreground">
                    {toBengaliDigits(String(qt.position))}
                  </TableCell>
                  <TableCell className="py-4 px-6">
                    <Badge
                      variant="outline"
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold border shadow-none ${
                        qt.isActive
                          ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200/60 dark:border-emerald-800/40"
                          : "bg-muted text-muted-foreground border-border/60"
                      }`}
                    >
                      {qt.isActive ? "সক্রিয়" : "নিষ্ক্রিয়"}
                    </Badge>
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
                          onClick={() => router.push(`/question-types/${qt.id}/edit`)}
                          className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium"
                        >
                          <Pen className="h-3.5 w-3.5" />
                          <span>তথ্য সম্পাদনা</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => onToggleActive(qt.id, qt.isActive)}
                          className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium"
                        >
                          {qt.isActive ? (
                            <>
                              <ToggleLeft className="h-3.5 w-3.5 text-amber-500" />
                              <span>নিষ্ক্রিয় করুন</span>
                            </>
                          ) : (
                            <>
                              <ToggleRight className="h-3.5 w-3.5 text-emerald-500" />
                              <span>সক্রিয় করুন</span>
                            </>
                          )}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => onDelete(qt.id, qt.nameEn)}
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
          entityName="টি ধরন"
        />
      )}
    </div>
  )
}
