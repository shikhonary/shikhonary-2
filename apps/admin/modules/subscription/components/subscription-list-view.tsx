"use client"

import { useMemo, useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import { toast } from "@workspace/ui/components/sonner"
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@workspace/ui/components/dialog"
import { PageHeader } from "@/components/shared/page-header"
import { StatsCards, type StatCardItem } from "@/components/shared/stats-cards"
import { DataTableFilterBar, type ActiveFilterChip } from "@/components/shared/data-table-filter-bar"
import { DataTablePagination } from "@/components/shared/data-table-pagination"
import { DataTableEmptyState } from "@/components/shared/data-table-empty-state"
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog"
import { CreditCard, Plus, Trash2, CheckCircle2, AlertCircle, RefreshCw } from "lucide-react"
import { toBengaliDigits } from "@workspace/utils"

export function SubscriptionListView() {
  const queryClient = useQueryClient()
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingSub, setEditingSub] = useState<any | null>(null)
  const [deletingItem, setDeletingItem] = useState<{ id: string; name: string } | null>(null)

  const [searchQuery, setSearchQuery] = useState("")
  const [selectedStatus, setSelectedStatus] = useState<string>("All")

  const [tenantId, setTenantId] = useState("")
  const [planId, setPlanId] = useState("")
  const [billingCycle, setBillingCycle] = useState<"MONTHLY" | "YEARLY">("YEARLY")
  const [status, setStatus] = useState<"ACTIVE" | "TRIALING" | "PAST_DUE" | "CANCELED" | "EXPIRED">("ACTIVE")
  const [startDate, setStartDate] = useState<Date | undefined>(new Date())
  const [endDate, setEndDate] = useState<Date | undefined>(new Date(Date.now() + 365 * 24 * 60 * 60 * 1000))

  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)

  const { data: subscriptionData, isLoading, isError } = useQuery(
    trpc.subscription.list.queryOptions({ limit: 100 })
  )

  const { data: plansData } = useQuery(
    trpc.subscriptionPlan.forSelection.queryOptions()
  )

  const { data: tenantsData } = useQuery(
    trpc.tenant.list.queryOptions({ limit: 100 })
  )

  const resetForm = () => {
    setShowCreateModal(false)
    setEditingSub(null)
    setTenantId("")
    setPlanId("")
    setBillingCycle("YEARLY")
    setStatus("ACTIVE")
    setStartDate(new Date())
    setEndDate(new Date(Date.now() + 365 * 24 * 60 * 60 * 1000))
  }

  const createMutation = useMutation({
    ...trpc.subscription.create.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.subscription.pathFilter())
      toast.success("সাবস্ক্রিপশন সফলভাবে তৈরি হয়েছে।")
      resetForm()
    },
    onError: (err: any) => {
      toast.error(err.message || "সাবস্ক্রিপশন তৈরি করতে সমস্যা হয়েছে")
    },
  })

  const changePlanMutation = useMutation({
    ...trpc.subscription.changePlan.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.subscription.pathFilter())
      toast.success("সাবস্ক্রিপশন প্ল্যান সফলভাবে আপডেট হয়েছে।")
      resetForm()
    },
    onError: (err: any) => {
      toast.error(err.message || "প্ল্যান আপডেট করতে সমস্যা হয়েছে")
    },
  })

  const deleteMutation = useMutation({
    ...trpc.subscription.delete.mutationOptions(),
    onSuccess: () => {
      queryClient.invalidateQueries(trpc.subscription.pathFilter())
      toast.success("সাবস্ক্রিপশন সফলভাবে মুছে ফেলা হয়েছে।")
      setDeletingItem(null)
    },
    onError: (err: any) => {
      toast.error(err.message || "সাবস্ক্রিপশন মুছতে সমস্যা হয়েছে")
    },
  })

  const isSubmitting = createMutation.isPending || changePlanMutation.isPending

  const handleEdit = (sub: any) => {
    setEditingSub(sub)
    setTenantId(sub.tenantId)
    setPlanId(sub.planId)
    setBillingCycle(sub.billingCycle)
    setStatus(sub.status)
    setStartDate(new Date(sub.currentPeriodStart))
    setEndDate(new Date(sub.currentPeriodEnd))
    setShowCreateModal(true)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!tenantId || !planId || !startDate || !endDate) {
      toast.error("অনুগ্রহ করে প্রতিষ্ঠান, সাবস্ক্রিপশন প্ল্যান এবং সময়কাল নির্বাচন করুন।")
      return
    }

    if (editingSub) {
      changePlanMutation.mutate({
        id: editingSub.id,
        planId,
        billingCycle,
      })
    } else {
      createMutation.mutate({
        tenantId,
        planId,
        status,
        billingCycle,
        currentPeriodStart: startDate,
        currentPeriodEnd: endDate,
      })
    }
  }

  const allItems = subscriptionData?.subscriptions ?? []
  const plans = plansData ?? []
  const tenants = tenantsData?.tenants ?? []

  const filteredItems = useMemo(() => {
    return allItems.filter((sub: any) => {
      const q = searchQuery.trim().toLowerCase()
      const matchesQuery =
        !q ||
        (sub.tenant?.name?.toLowerCase().includes(q) ?? false) ||
        (sub.tenant?.slug?.toLowerCase().includes(q) ?? false) ||
        (sub.plan?.displayName?.toLowerCase().includes(q) ?? false)
      const matchesStatus = selectedStatus === "All" || sub.status === selectedStatus
      return matchesQuery && matchesStatus
    })
  }, [allItems, searchQuery, selectedStatus])

  const totalItems = filteredItems.length
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage))
  const safePage = Math.min(currentPage, totalPages)
  const pagedItems = filteredItems.slice((safePage - 1) * itemsPerPage, safePage * itemsPerPage)

  const activeCount = allItems.filter((s: any) => s.status === "ACTIVE").length
  const inactiveCount = allItems.length - activeCount

  const statsCards: StatCardItem[] = [
    {
      title: "মোট সাবস্ক্রিপশন",
      value: allItems.length,
      icon: CreditCard,
      iconColor: "text-indigo-600 dark:text-primary",
      iconBg: "bg-indigo-50 dark:bg-primary/10 border border-indigo-100/80 dark:border-primary/20",
    },
    {
      title: "সক্রিয় সাবস্ক্রিপশন",
      value: activeCount,
      icon: CheckCircle2,
      iconColor: "text-emerald-600 dark:text-emerald-400",
      iconBg: "bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800/40",
    },
    {
      title: "অন্যান্য / মেয়াদোত্তীর্ণ",
      value: inactiveCount,
      icon: AlertCircle,
      iconColor: "text-amber-600 dark:text-amber-400",
      iconBg: "bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-800/40",
    },
  ]

  const activeFilterChips: ActiveFilterChip[] = []
  if (selectedStatus !== "All") {
    activeFilterChips.push({
      id: "status",
      label: `অবস্থা: ${selectedStatus === "ACTIVE" ? "সক্রিয়" : selectedStatus}`,
      onRemove: () => {
        setSelectedStatus("All")
        setCurrentPage(1)
      },
    })
  }

  const renderStatusFilter = (isMobile = false) => (
    <div className={isMobile ? "space-y-1.5" : "min-w-[180px]"}>
      {isMobile && (
        <label className="text-xs font-bold text-foreground font-headline">অবস্থা</label>
      )}
      <Select
        value={selectedStatus}
        onValueChange={(val) => {
          setSelectedStatus(val)
          setCurrentPage(1)
        }}
      >
        <SelectTrigger className="w-full h-10 rounded-xl border-border/80 bg-background text-sm">
          <SelectValue placeholder="সব অবস্থা" />
        </SelectTrigger>
        <SelectContent className="rounded-xl border-border/80">
          <SelectItem value="All">সব অবস্থা</SelectItem>
          <SelectItem value="ACTIVE">সক্রিয়</SelectItem>
          <SelectItem value="TRIALING">ট্রায়াল</SelectItem>
          <SelectItem value="PAST_DUE">বকেয়া</SelectItem>
          <SelectItem value="CANCELED">বাতিল</SelectItem>
          <SelectItem value="EXPIRED">মেয়াদোত্তীর্ণ</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )

  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto space-y-6 sm:space-y-8 animate-in fade-in duration-200">
      <PageHeader
        title="সাবস্ক্রিপশন ব্যবস্থাপনা"
        description="প্রতিষ্ঠানসমূহের সক্রিয় সাবস্ক্রিপশন, প্ল্যান বরাদ্দ এবং বিলিং চক্র পরিচালনা করুন।"
        icon={CreditCard}
        badge={{ label: "সাবস্ক্রিপশন মডিউল", variant: "indigo" }}
        action={{
          label: "নতুন সাবস্ক্রিপশন",
          onClick: () => {
            resetForm()
            setShowCreateModal(true)
          },
          icon: Plus,
        }}
      />

      <StatsCards
        cards={statsCards}
        isLoading={isLoading}
        ariaLabel="সাবস্ক্রিপশন পরিসংখ্যান ওভারভিউ"
      />

      <DataTableFilterBar
        searchQuery={searchQuery}
        onSearchChange={(q) => {
          setSearchQuery(q)
          setCurrentPage(1)
        }}
        searchPlaceholder="প্রতিষ্ঠান বা প্ল্যানের নাম দিয়ে খুঁজুন..."
        activeFilters={activeFilterChips}
        onResetAll={() => {
          setSearchQuery("")
          setSelectedStatus("All")
          setCurrentPage(1)
        }}
      >
        {renderStatusFilter(false)}
      </DataTableFilterBar>

      <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs">
        {isLoading ? (
          <div className="p-10 text-center text-muted-foreground text-sm flex items-center justify-center gap-3">
            <RefreshCw className="h-5 w-5 animate-spin text-indigo-600 dark:text-primary" />
            <span>সাবস্ক্রিপশন লোড হচ্ছে...</span>
          </div>
        ) : isError ? (
          <div className="p-8 text-center text-destructive text-sm font-medium">
            সাবস্ক্রিপশন লোড করা সম্ভব হয়নি।
          </div>
        ) : (
          <div>
            <Table className="w-full text-left">
              <TableHeader className="bg-muted/40 border-b border-border/80">
                <TableRow className="border-b border-border/80 hover:bg-transparent">
                  <TableHead className="px-6 py-3.5 text-xs font-semibold text-muted-foreground h-auto">
                    প্রতিষ্ঠান (Tenant)
                  </TableHead>
                  <TableHead className="px-6 py-3.5 text-xs font-semibold text-muted-foreground h-auto">
                    প্ল্যান
                  </TableHead>
                  <TableHead className="px-6 py-3.5 text-xs font-semibold text-muted-foreground h-auto">
                    বিলিং চক্র
                  </TableHead>
                  <TableHead className="px-6 py-3.5 text-xs font-semibold text-muted-foreground h-auto">
                    অবস্থা
                  </TableHead>
                  <TableHead className="px-6 py-3.5 text-xs font-semibold text-muted-foreground h-auto">
                    মেয়াদ শেষের তারিখ
                  </TableHead>
                  <TableHead className="px-6 py-3.5 text-right text-xs font-semibold text-muted-foreground h-auto">
                    অ্যাকশন
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-border/60">
                {pagedItems.length === 0 ? (
                  <DataTableEmptyState
                    columns={6}
                    icon={CreditCard}
                    title="কোনো সাবস্ক্রিপশন পাওয়া যায়নি"
                    description="শুরু করতে নতুন একটি সাবস্ক্রিপশন তৈরি করুন।"
                    actionLabel="সাবস্ক্রিপশন যোগ করুন"
                    onAction={() => {
                      resetForm()
                      setShowCreateModal(true)
                    }}
                  />
                ) : (
                  pagedItems.map((sub: any) => (
                    <TableRow
                      key={sub.id}
                      className="hover:bg-muted/30 transition-colors border-b border-border/60"
                    >
                      <TableCell className="py-4 px-6 font-bold text-indigo-600 dark:text-primary">
                        {sub.tenant?.name || sub.tenantId}
                        <span className="block text-xs font-mono text-muted-foreground font-normal">
                          স্লাগ: {sub.tenant?.slug || "n/a"}
                        </span>
                      </TableCell>
                      <TableCell className="py-4 px-6 font-semibold text-foreground">
                        <Badge className="bg-indigo-50 dark:bg-primary/10 text-indigo-700 dark:text-primary border border-indigo-200/60 dark:border-primary/20 shadow-none px-2.5 py-0.5 text-xs">
                          {sub.plan?.displayName || sub.planId}
                        </Badge>
                      </TableCell>
                      <TableCell className="py-4 px-6 text-xs text-muted-foreground font-medium">
                        {sub.billingCycle === "YEARLY" ? "বার্ষিক" : "মাসিক"} (৳
                        {toBengaliDigits(String(sub.pricePerYear ?? sub.pricePerMonth))})
                      </TableCell>
                      <TableCell className="py-4 px-6">
                        {sub.status === "ACTIVE" ? (
                          <Badge className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40 shadow-none px-2.5 py-0.5 text-[11px] font-bold rounded-full">
                            <CheckCircle2 className="h-3 w-3 mr-1" /> সক্রিয়
                          </Badge>
                        ) : (
                          <Badge className="bg-muted text-muted-foreground border border-border/60 shadow-none px-2.5 py-0.5 text-[11px] font-bold rounded-full">
                            {sub.status}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="py-4 px-6 text-xs font-mono text-muted-foreground">
                        {new Date(sub.currentPeriodEnd).toLocaleDateString("bn-BD")}
                      </TableCell>
                      <TableCell className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEdit(sub)}
                            className="rounded-lg text-xs font-semibold"
                          >
                            প্ল্যান পরিবর্তন
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              setDeletingItem({ id: sub.id, name: sub.tenant?.name || sub.id })
                            }
                            className="h-8 w-8 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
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
                entityName="টি সাবস্ক্রিপশন"
              />
            )}
          </div>
        )}
      </div>

      <Dialog open={showCreateModal} onOpenChange={(open) => !open && resetForm()}>
        <DialogContent className="max-w-lg rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle className="font-bold text-lg">
              {editingSub ? "সাবস্ক্রিপশন প্ল্যান পরিবর্তন" : "নতুন সাবস্ক্রিপশন"}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              একটি শিক্ষা প্রতিষ্ঠানের জন্য উপযুক্ত সাবস্ক্রিপশন প্ল্যান নির্ধারণ করুন।
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            {!editingSub && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-muted-foreground block">
                  প্রতিষ্ঠান নির্বাচন করুন *
                </label>
                <Select value={tenantId} onValueChange={setTenantId}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="প্রতিষ্ঠান বেছে নিন" />
                  </SelectTrigger>
                  <SelectContent>
                    {tenants.map((t: any) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name} ({t.slug})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-muted-foreground block">
                সাবস্ক্রিপশন প্ল্যান নির্বাচন করুন *
              </label>
              <Select value={planId} onValueChange={setPlanId}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="প্ল্যান বেছে নিন" />
                </SelectTrigger>
                <SelectContent>
                  {plans.map((p: any) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.displayName} (৳{p.yearlyPriceBDT}/বছর)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-muted-foreground block">বিলিং চক্র</label>
              <Select value={billingCycle} onValueChange={(val: any) => setBillingCycle(val)}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="বিলিং চক্র নির্বাচন করুন" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="YEARLY">বার্ষিক (Yearly)</SelectItem>
                  <SelectItem value="MONTHLY">মাসিক (Monthly)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-border/80">
              <Button type="button" variant="outline" onClick={resetForm}>
                বাতিল
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {editingSub ? "প্ল্যান আপডেট করুন" : "সাবস্ক্রিপশন তৈরি করুন"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        isOpen={Boolean(deletingItem)}
        onClose={() => setDeletingItem(null)}
        onConfirm={() => {
          if (deletingItem) deleteMutation.mutate({ id: deletingItem.id })
        }}
        title="সাবস্ক্রিপশন মুছে ফেলতে চান?"
        itemName={deletingItem?.name}
        isLoading={deleteMutation.isPending}
      />
    </div>
  )
}
