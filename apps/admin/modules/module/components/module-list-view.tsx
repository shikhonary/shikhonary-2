"use client"

import { useMemo, useState } from "react"
import { MODULE_KEYS, SYSTEM_MODULE_CATALOG, toBengaliDigits } from "@workspace/utils"
import { PermissionGate } from "@/components/shared/permission-gate"
import { usePermissions } from "@/hooks/use-permissions"
import { PageHeader } from "@/components/shared/page-header"
import { StatsCards, type StatCardItem } from "@/components/shared/stats-cards"
import { DataTableFilterBar, type ActiveFilterChip } from "@/components/shared/data-table-filter-bar"
import { DataTablePagination } from "@/components/shared/data-table-pagination"
import { DataTableEmptyState } from "@/components/shared/data-table-empty-state"
import {
  useDeleteModule,
  useModuleStats,
  useModulesList,
  useSyncModuleCatalog,
  useToggleModuleActive,
} from "../services/use-module"
import { CreateModuleModal } from "./create-module-modal"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import { Switch } from "@workspace/ui/components/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@workspace/ui/components/table"
import { toast } from "@workspace/ui/components/sonner"
import {
  Boxes,
  CheckCircle2,
  AlertCircle,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  Trash,
} from "lucide-react"

const SYSTEM_KEYS = new Set<string>(SYSTEM_MODULE_CATALOG.map((m) => m.key))

export function ModuleListView() {
  const [search, setSearch] = useState("")
  const [selectedGroup, setSelectedGroup] = useState("All")
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(15)
  const [isCreateOpen, setIsCreateOpen] = useState(false)

  const { can } = usePermissions()
  const { data, isLoading, isError } = useModulesList({ limit: 100 })
  const { data: stats, isLoading: isStatsLoading } = useModuleStats()
  const syncMutation = useSyncModuleCatalog()
  const toggleMutation = useToggleModuleActive()
  const deleteMutation = useDeleteModule()

  const canUpdate = can(MODULE_KEYS.MODULE, "update")

  const groups = useMemo(() => {
    const set = new Set<string>()
    for (const m of data?.modules ?? []) {
      if (m.group) set.add(m.group)
    }
    return Array.from(set).sort()
  }, [data?.modules])

  const filteredModules = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = data?.modules ?? []
    return list.filter((m) => {
      const matchesGroup = selectedGroup === "All" || m.group === selectedGroup
      const matchesQuery =
        !q ||
        m.name.toLowerCase().includes(q) ||
        (m.nameEn?.toLowerCase().includes(q) ?? false) ||
        m.key.toLowerCase().includes(q) ||
        m.group.toLowerCase().includes(q)
      return matchesGroup && matchesQuery
    })
  }, [data?.modules, search, selectedGroup])

  const totalItems = filteredModules.length
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage))
  const safePage = Math.min(currentPage, totalPages)
  const pagedModules = filteredModules.slice(
    (safePage - 1) * itemsPerPage,
    safePage * itemsPerPage,
  )

  const handleSync = async () => {
    try {
      const res = await syncMutation.mutateAsync()
      toast.success(`ক্যাটালগ সিঙ্ক সম্পন্ন: ${res.created}টি নতুন, ${res.updated}টি আপডেট হয়েছে।`)
    } catch (err: any) {
      toast.error(err?.message || "ক্যাটালগ সিঙ্ক ব্যর্থ হয়েছে।")
    }
  }

  const handleToggle = async (id: string, nextVal: boolean) => {
    try {
      await toggleMutation.mutateAsync({ id, isActive: nextVal })
      toast.success("মডিউলের অবস্থা আপডেট করা হয়েছে।")
    } catch (err: any) {
      toast.error(err?.message || "আপডেট ব্যর্থ হয়েছে।")
    }
  }

  const handleDelete = async (id: string, name: string) => {
    try {
      await deleteMutation.mutateAsync({ id })
      toast.success(`"${name}" মডিউল মুছে ফেলা হয়েছে।`)
    } catch (err: any) {
      toast.error(err?.message || "মুছে ফেলা সম্ভব হয়নি।")
    }
  }

  const statsCards: StatCardItem[] = [
    {
      title: "মোট মডিউল",
      value: stats?.total ?? 0,
      icon: Boxes,
      iconColor: "text-indigo-600 dark:text-primary",
      iconBg: "bg-indigo-50 dark:bg-primary/10 border border-indigo-100/80 dark:border-primary/20",
    },
    {
      title: "সক্রিয় মডিউল",
      value: stats?.active ?? 0,
      icon: CheckCircle2,
      iconColor: "text-emerald-600 dark:text-emerald-400",
      iconBg: "bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800/40",
    },
    {
      title: "নিষ্ক্রিয় মডিউল",
      value: stats?.inactive ?? 0,
      icon: AlertCircle,
      iconColor: "text-amber-600 dark:text-amber-400",
      iconBg: "bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-800/40",
    },
    {
      title: "মডিউল গ্রুপ",
      value: stats?.groupCount ?? 0,
      icon: Layers,
      iconColor: "text-purple-600 dark:text-purple-400",
      iconBg: "bg-purple-50 dark:bg-purple-950/40 border border-purple-200/60 dark:border-purple-800/40",
    },
  ]

  const activeFilterChips: ActiveFilterChip[] = []
  if (selectedGroup !== "All") {
    activeFilterChips.push({
      id: "group",
      label: `গ্রুপ: ${selectedGroup}`,
      onRemove: () => {
        setSelectedGroup("All")
        setCurrentPage(1)
      },
    })
  }

  const renderGroupFilter = (isMobile = false) => (
    <div className={isMobile ? "space-y-1.5" : "min-w-[200px]"}>
      {isMobile && (
        <label className="text-xs font-bold text-foreground font-headline">গ্রুপ</label>
      )}
      <Select
        value={selectedGroup}
        onValueChange={(val) => {
          setSelectedGroup(val)
          setCurrentPage(1)
        }}
      >
        <SelectTrigger className="w-full h-10 rounded-xl border-border/80 bg-background text-sm">
          <SelectValue placeholder="সব গ্রুপ" />
        </SelectTrigger>
        <SelectContent className="rounded-xl border-border/80">
          <SelectItem value="All">সব গ্রুপ</SelectItem>
          {groups.map((g) => (
            <SelectItem key={g} value={g}>
              {g}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )

  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto space-y-6 sm:space-y-8 animate-in fade-in duration-200">
      <PageHeader
        title="সিস্টেম মডিউল ব্যবস্থাপনা"
        description="নিবন্ধিত RBAC মডিউল পরিচালনা, গ্লোবাল সক্রিয়তা নিয়ন্ত্রণ এবং সিস্টেম ক্যাটালগ সিঙ্ক করুন।"
        icon={Boxes}
        badge={{ label: "সিস্টেম মডিউল", variant: "indigo" }}
        action={{
          label: "নতুন মডিউল যোগ করুন",
          onClick: () => setIsCreateOpen(true),
          icon: Plus,
          permission: { module: MODULE_KEYS.MODULE, action: "create" },
        }}
      >
        <PermissionGate module={MODULE_KEYS.MODULE} action="manage">
          <Button
            variant="outline"
            onClick={handleSync}
            disabled={syncMutation.isPending}
            className="h-10 gap-2 rounded-xl border-border/80 hover:bg-muted cursor-pointer text-xs sm:text-sm font-semibold"
          >
            {syncMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            <span>ক্যাটালগ সিঙ্ক করুন</span>
          </Button>
        </PermissionGate>
      </PageHeader>

      <StatsCards
        cards={statsCards}
        isLoading={isStatsLoading}
        ariaLabel="সিস্টেম মডিউল পরিসংখ্যান ওভারভিউ"
      />

      <DataTableFilterBar
        searchQuery={search}
        onSearchChange={(q) => {
          setSearch(q)
          setCurrentPage(1)
        }}
        searchPlaceholder="মডিউলের নাম, কী বা গ্রুপ দিয়ে খুঁজুন..."
        activeFilters={activeFilterChips}
        onResetAll={() => {
          setSearch("")
          setSelectedGroup("All")
          setCurrentPage(1)
        }}
      >
        {renderGroupFilter(false)}
      </DataTableFilterBar>

      <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs">
        {isLoading ? (
          <div className="flex items-center justify-center p-12 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin text-indigo-600 dark:text-primary" />
            <span className="ml-3 text-sm">সিস্টেম মডিউল লোড হচ্ছে...</span>
          </div>
        ) : isError ? (
          <div className="p-8 text-center text-destructive text-sm font-medium">
            মডিউল তালিকা লোড করা সম্ভব হয়নি।
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table className="w-full text-left text-sm">
              <TableHeader className="bg-muted/40 border-b border-border/80">
                <TableRow className="border-b border-border/80 hover:bg-transparent">
                  <TableHead className="py-3.5 px-5 text-xs font-semibold text-muted-foreground h-auto">
                    মডিউল
                  </TableHead>
                  <TableHead className="py-3.5 px-4 text-xs font-semibold text-muted-foreground h-auto">
                    গ্রুপ
                  </TableHead>
                  <TableHead className="py-3.5 px-4 text-xs font-semibold text-muted-foreground text-center h-auto">
                    রোল সংখ্যা
                  </TableHead>
                  <TableHead className="py-3.5 px-4 text-xs font-semibold text-muted-foreground text-center h-auto">
                    সক্রিয়
                  </TableHead>
                  <TableHead className="py-3.5 px-5 text-xs font-semibold text-muted-foreground text-right h-auto">
                    অ্যাকশন
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-border/60">
                {pagedModules.length === 0 ? (
                  <DataTableEmptyState
                    columns={5}
                    icon={Boxes}
                    title="কোনো মডিউল পাওয়া যায়নি"
                    description="অনুসন্ধান পরিবর্তন করুন অথবা নতুন একটি মডিউল যোগ করুন।"
                    actionLabel="নতুন মডিউল যোগ করুন"
                    onAction={() => setIsCreateOpen(true)}
                  />
                ) : (
                  pagedModules.map((mod) => {
                    const isSystem = SYSTEM_KEYS.has(mod.key)
                    return (
                      <TableRow
                        key={mod.id}
                        className="hover:bg-muted/30 transition-colors border-b border-border/60"
                      >
                        <TableCell className="py-3.5 px-5">
                          <div className="flex flex-col">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-foreground">
                                {mod.nameEn || mod.name}
                              </span>
                              {mod.nameEn && (
                                <span className="text-xs text-muted-foreground">
                                  ({mod.name})
                                </span>
                              )}
                              <Badge variant="outline" className="font-mono text-[10px]">
                                {mod.key}
                              </Badge>
                              {isSystem && (
                                <Badge variant="secondary" className="text-[10px]">
                                  ক্যাটালগ
                                </Badge>
                              )}
                            </div>
                            {mod.description && (
                              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                                {mod.description}
                              </p>
                            )}
                          </div>
                        </TableCell>

                        <TableCell className="py-3.5 px-4 text-xs font-medium text-muted-foreground">
                          {mod.group}
                        </TableCell>

                        <TableCell className="py-3.5 px-4 text-center text-xs font-semibold text-foreground">
                          {toBengaliDigits(String(mod._count?.permissions ?? 0))}
                        </TableCell>

                        <TableCell className="py-3.5 px-4 text-center">
                          <Switch
                            checked={mod.isActive}
                            disabled={!canUpdate || toggleMutation.isPending}
                            onCheckedChange={(checked) => handleToggle(mod.id, checked)}
                          />
                        </TableCell>

                        <TableCell className="py-3.5 px-5 text-right">
                          {!isSystem && (
                            <PermissionGate module={MODULE_KEYS.MODULE} action="delete">
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                disabled={deleteMutation.isPending}
                                onClick={() => handleDelete(mod.id, mod.name)}
                                className="text-destructive hover:bg-destructive/10"
                                title="কাস্টম মডিউল মুছুন"
                              >
                                <Trash className="h-4 w-4" />
                              </Button>
                            </PermissionGate>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>

            {totalItems > 0 && (
              <DataTablePagination
                page={safePage}
                limit={itemsPerPage}
                totalItems={totalItems}
                onPageChange={setCurrentPage}
                onLimitChange={(newLimit) => {
                  setItemsPerPage(newLimit)
                  setCurrentPage(1)
                }}
                entityName="টি মডিউল"
              />
            )}
          </div>
        )}
      </div>

      <CreateModuleModal open={isCreateOpen} onOpenChange={setIsCreateOpen} />
    </div>
  )
}
