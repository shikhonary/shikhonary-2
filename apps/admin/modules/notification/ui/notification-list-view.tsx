"use client"

import * as React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  Bell,
  CheckCheck,
  Inbox,
  Clock,
  Sparkles,
  Shield,
  GraduationCap,
  Coins,
  FileCheck,
  ExternalLink,
  Trash2,
  BellRing,
  Loader2,
  Filter,
  Headphones,
} from "lucide-react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import { PageHeader } from "@/components/shared/page-header"
import { StatsCards, type StatCardItem } from "@/components/shared/stats-cards"
import { DataTablePagination } from "@/components/shared/data-table-pagination"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { toast } from "@workspace/ui/components/sonner"
import { cn } from "@workspace/ui/lib/utils"
import { toBengaliDigits } from "@workspace/utils"
import { useNotifications } from "../hooks/use-notifications"

function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

  if (diffInSeconds < 60) return "এইমাত্র"
  const diffInMinutes = Math.floor(diffInSeconds / 60)
  if (diffInMinutes < 60) return `${toBengaliDigits(diffInMinutes)} মিনিট আগে`
  const diffInHours = Math.floor(diffInMinutes / 60)
  if (diffInHours < 24) return `${toBengaliDigits(diffInHours)} ঘণ্টা আগে`
  const diffInDays = Math.floor(diffInHours / 24)
  if (diffInDays < 7) return `${toBengaliDigits(diffInDays)} দিন আগে`
  return date.toLocaleDateString("bn-BD", { month: "short", day: "numeric", year: "numeric" })
}

function getCategoryIcon(category: string) {
  switch (category) {
    case "ONBOARDING":
      return <Inbox className="size-4 text-indigo-600 dark:text-primary" />
    case "ACADEMIC":
      return <GraduationCap className="size-4 text-blue-600 dark:text-blue-400" />
    case "ATTENDANCE":
      return <Clock className="size-4 text-amber-600 dark:text-amber-400" />
    case "FEE_PAYMENT":
      return <Coins className="size-4 text-emerald-600 dark:text-emerald-400" />
    case "EXAM_RESULT":
      return <FileCheck className="size-4 text-purple-600 dark:text-purple-400" />
    case "SECURITY":
      return <Shield className="size-4 text-rose-600 dark:text-rose-400" />
    case "SUPPORT":
      return <Headphones className="size-4 text-emerald-600 dark:text-emerald-400" />
    default:
      return <Sparkles className="size-4 text-slate-600 dark:text-slate-400" />
  }
}

export function NotificationListView() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(15)
  const [readFilter, setReadFilter] = useState<string>("ALL")
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL")

  const {
    isAuthenticated,
    isPushSupported,
    pushPermission,
    isRegisteringPush,
    requestPushPermission,
  } = useNotifications()

  const { data, isLoading } = useQuery({
    ...trpc.notification.list.queryOptions({
      page: currentPage,
      limit: itemsPerPage,
      isRead: readFilter === "UNREAD" ? false : readFilter === "READ" ? true : undefined,
      category: categoryFilter !== "ALL" ? (categoryFilter as any) : undefined,
    }),
    enabled: isAuthenticated,
  })

  const markAsReadMutation = useMutation(
    trpc.notification.markAsRead.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries(trpc.notification.pathFilter())
      },
    })
  )

  const markAllAsReadMutation = useMutation(
    trpc.notification.markAllAsRead.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries(trpc.notification.pathFilter())
        toast.success("সকল বিজ্ঞপ্তি পঠিত হিসেবে চিহ্নিত করা হয়েছে")
      },
    })
  )

  const deleteMutation = useMutation(
    trpc.notification.delete.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries(trpc.notification.pathFilter())
        toast.success("বিজ্ঞপ্তিটি মুছে ফেলা হয়েছে")
      },
    })
  )

  const items = data?.items || []
  const totalItems = data?.totalItems || 0
  const unreadCount = data?.unreadCount || 0

  const handleNotificationClick = (item: any) => {
    if (!item.isRead) {
      markAsReadMutation.mutate({ id: item.id })
    }
    if (item.actionUrl) {
      router.push(item.actionUrl)
    }
  }

  return (
    <div className="w-full min-w-0 max-w-5xl mx-auto space-y-6 font-solaiman animate-in fade-in duration-200">
      {/* Page Header */}
      <PageHeader
        title="বিজ্ঞপ্তি কেন্দ্র (Notifications)"
        description="আপনার প্ল্যাটফর্ম এবং প্রাতিষ্ঠানিক গুরুত্বপূর্ণ নোটিশ ও সতর্কবার্তাসমূহ পর্যালোচনা করুন।"
        icon={Bell}
        badge={{
          label: `${toBengaliDigits(unreadCount)}টি অপঠিত`,
          variant: unreadCount > 0 ? "rose" : "indigo",
        }}
        action={{
          label: "সব পঠিত চিহ্নিত করুন",
          onClick: () => markAllAsReadMutation.mutate(),
          icon: CheckCheck,
        }}
      />

      {/* Stats Cards */}
      <StatsCards
        cards={[
          {
            title: "মোট বিজ্ঞপ্তি",
            value: totalItems,
            icon: Bell,
            iconColor: "text-indigo-600 dark:text-primary",
            iconBg: "bg-indigo-50 dark:bg-primary/10 border border-indigo-100/80 dark:border-primary/20",
          },
          {
            title: "অপঠিত বিজ্ঞপ্তি",
            value: unreadCount,
            icon: BellRing,
            iconColor: "text-rose-600 dark:text-rose-400",
            iconBg: "bg-rose-50 dark:bg-rose-950/40 border border-rose-200/60 dark:border-rose-800/40",
          },
          {
            title: "পঠিত বিজ্ঞপ্তি",
            value: Math.max(0, totalItems - unreadCount),
            icon: CheckCheck,
            iconColor: "text-emerald-600 dark:text-emerald-400",
            iconBg: "bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800/40",
          },
        ] satisfies StatCardItem[]}
        isLoading={isLoading}
        ariaLabel="বিজ্ঞপ্তি পরিসংখ্যান ওভারভিউ"
      />

      {/* Push Notification Banner */}
      {isAuthenticated && isPushSupported && pushPermission !== "granted" && (
        <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-primary/5 border border-indigo-200/80 dark:border-primary/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs font-solaiman">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <BellRing className="size-5" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-foreground font-solaiman">
                ব্রাউজার পুশ নোটিফিকেশন চালু করুন
              </h4>
              <p className="text-xs text-muted-foreground font-solaiman leading-relaxed">
                ট্যাব বা ব্রাউজার বন্ধ থাকলেও তাৎক্ষণিক গুরুত্বপূর্ণ আপডেট ও নোটিশ পেতে নোটিফিকেশন চালু রাখুন।
              </p>
            </div>
          </div>

          <Button
            size="sm"
            onClick={requestPushPermission}
            disabled={isRegisteringPush}
            className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs font-solaiman gap-1.5 shadow-xs cursor-pointer shrink-0"
          >
            {isRegisteringPush && <Loader2 className="size-3.5 animate-spin" />}
            <span>অনুমতি দিন</span>
          </Button>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="p-3 sm:p-4 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-card shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 font-solaiman">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          {/* Read / Unread Filter */}
          <Select
            value={readFilter}
            onValueChange={(val) => {
              setReadFilter(val)
              setCurrentPage(1)
            }}
          >
            <SelectTrigger className="w-full sm:w-[145px] rounded-xl border border-slate-200 dark:border-white/[0.08] bg-card text-foreground font-bold font-solaiman text-xs h-9">
              <SelectValue placeholder="সব বিজ্ঞপ্তি" />
            </SelectTrigger>
            <SelectContent className="bg-popover text-popover-foreground border border-slate-200 dark:border-white/[0.08] rounded-xl shadow-lg font-solaiman">
              <SelectItem value="ALL">সব বিজ্ঞপ্তি</SelectItem>
              <SelectItem value="UNREAD">শুধু অপঠিত</SelectItem>
              <SelectItem value="READ">পঠিত বিজ্ঞপ্তি</SelectItem>
            </SelectContent>
          </Select>

          {/* Category Filter */}
          <Select
            value={categoryFilter}
            onValueChange={(val) => {
              setCategoryFilter(val)
              setCurrentPage(1)
            }}
          >
            <SelectTrigger className="w-full sm:w-[160px] rounded-xl border border-slate-200 dark:border-white/[0.08] bg-card text-foreground font-bold font-solaiman text-xs h-9">
              <SelectValue placeholder="সব বিভাগ" />
            </SelectTrigger>
            <SelectContent className="bg-popover text-popover-foreground border border-slate-200 dark:border-white/[0.08] rounded-xl shadow-lg font-solaiman">
              <SelectItem value="ALL">সব বিভাগ</SelectItem>
              <SelectItem value="ONBOARDING">প্রতিষ্ঠান নিবন্ধন</SelectItem>
              <SelectItem value="ACADEMIC">একাডেমিক কার্যক্রম</SelectItem>
              <SelectItem value="ATTENDANCE">উপস্থিতি ও হাজিরা</SelectItem>
              <SelectItem value="FEE_PAYMENT">ফি ও পেমেন্ট</SelectItem>
              <SelectItem value="EXAM_RESULT">পরীক্ষার ফলাফল</SelectItem>
              <SelectItem value="SECURITY">নিরাপত্তা ও সতর্কতা</SelectItem>
              <SelectItem value="SUPPORT">সাপোর্ট ডেস্ক</SelectItem>
              <SelectItem value="SYSTEM">সিস্টেম বার্তা</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="text-xs text-muted-foreground font-solaiman">
          মোট: <span className="font-bold text-foreground">{toBengaliDigits(totalItems)}</span>টি বিজ্ঞপ্তি
        </div>
      </div>

      {/* Notifications List */}
      <div className="space-y-2.5 font-solaiman">
        {isLoading ? (
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-card p-8 text-center text-muted-foreground flex flex-col items-center justify-center gap-2">
            <Loader2 className="size-6 animate-spin text-indigo-600" />
            <span className="text-xs font-solaiman">বিজ্ঞপ্তি লোড হচ্ছে...</span>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card shadow-xs py-16 px-6 text-center select-none space-y-3 font-solaiman">
            <div className="size-12 rounded-2xl bg-slate-100 dark:bg-white/[0.05] text-muted-foreground mx-auto flex items-center justify-center">
              <Bell className="size-6" />
            </div>
            <h4 className="text-base font-bold text-foreground font-solaiman">
              কোনো বিজ্ঞপ্তি পাওয়া যায়নি
            </h4>
            <p className="text-xs text-muted-foreground font-solaiman max-w-sm mx-auto leading-relaxed">
              এই ফিল্টারে বর্তমানে কোনো বিজ্ঞপ্তি নেই।
            </p>
          </div>
        ) : (
          items.map((item: any) => {
            const title = item.titleBn || item.title
            const message = item.messageBn || item.message

            return (
              <div
                key={item.id}
                className={cn(
                  "p-4 rounded-2xl border transition-all duration-150 flex items-start gap-3.5 group shadow-2xs font-solaiman",
                  item.isRead
                    ? "bg-card border-slate-200/70 dark:border-white/[0.06]"
                    : "bg-indigo-50/25 dark:bg-primary/[0.04] border-indigo-200/70 dark:border-primary/20 hover:border-indigo-300"
                )}
              >
                <div className="size-9 rounded-xl bg-slate-100 dark:bg-white/[0.06] flex items-center justify-center shrink-0 mt-0.5">
                  {getCategoryIcon(item.category)}
                </div>

                <div
                  onClick={() => handleNotificationClick(item)}
                  className="min-w-0 flex-1 space-y-1.5 cursor-pointer select-none"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h4
                        className={cn(
                          "text-sm font-solaiman truncate",
                          item.isRead ? "font-semibold text-foreground/85" : "font-bold text-foreground"
                        )}
                      >
                        {title}
                      </h4>
                      {!item.isRead && (
                        <Badge
                          variant="outline"
                          className="bg-indigo-50 dark:bg-primary/10 text-indigo-700 dark:text-primary border-indigo-100 dark:border-primary/20 text-[10px] font-bold font-solaiman px-1.5 py-0.2"
                        >
                          নতুন
                        </Badge>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground font-solaiman shrink-0">
                      {formatRelativeTime(item.createdAt)}
                    </span>
                  </div>

                  <p className="text-[13px] text-muted-foreground font-solaiman leading-relaxed">
                    {message}
                  </p>

                  {item.actionUrl && (
                    <div className="flex items-center gap-1 text-xs font-bold font-solaiman text-indigo-600 dark:text-primary pt-1">
                      <span>বিস্তারিত দেখুন</span>
                      <ExternalLink className="size-3" />
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteMutation.mutate({ id: item.id })}
                    className="size-8 p-0 text-muted-foreground hover:text-rose-500 rounded-lg cursor-pointer"
                    title="মুছে ফেলুন"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Pagination */}
      {totalItems > 0 && (
        <DataTablePagination
          page={currentPage}
          limit={itemsPerPage}
          totalItems={totalItems}
          entityName="টি বিজ্ঞপ্তি"
          isLoading={isLoading}
          onPageChange={(page) => setCurrentPage(page)}
          onLimitChange={(newLimit) => {
            setItemsPerPage(newLimit)
            setCurrentPage(1)
          }}
          pageSizeOptions={[15, 30, 50]}
        />
      )}
    </div>
  )
}
