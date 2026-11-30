"use client"

import { useState } from "react"
import Link from "next/link"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import { toast } from "@workspace/ui/components/sonner"
import { Button } from "@workspace/ui/components/button"
import { Plus, ShieldCheck } from "lucide-react"
import { OnlineExamPageHeader } from "./online-exam-page-header"
import { OnlineExamStatsCards } from "./online-exam-stats-cards"
import {
  OnlineExamFilterBar,
  type OnlineExamViewMode,
} from "./online-exam-filter-bar"
import { OnlineExamDataTable } from "./online-exam-data-table"
import { OnlineExamMobileList } from "./online-exam-mobile-list"

export function OnlineExamManagementView() {
  const queryClient = useQueryClient()
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedStatus, setSelectedStatus] = useState("ALL")
  const [viewMode, setViewMode] = useState<OnlineExamViewMode>("table")

  const { data: stats, isLoading: loadingStats } = useQuery(
    trpc.onlineExam.stats.queryOptions(),
  )
  const { data: listData, isLoading: loadingList } = useQuery(
    trpc.onlineExam.list.queryOptions({
      status: selectedStatus === "ALL" ? undefined : (selectedStatus as any),
      search: searchQuery.trim() || undefined,
      page: 1,
      limit: 20,
    }),
  )

  const publishMutation = useMutation(
    trpc.onlineExam.publish.mutationOptions({
      onSuccess: () => {
        toast.success("পরীক্ষাটি এখন লাইভ করা হয়েছে!")
        queryClient.invalidateQueries({ queryKey: [["onlineExam"]] })
      },
      onError: (err) => toast.error(err.message),
    }),
  )

  const endMutation = useMutation(
    trpc.onlineExam.endEarly.mutationOptions({
      onSuccess: () => {
        toast.success("পরীক্ষা সমাপ্ত হয়েছে এবং চলমান উত্তরসমূহ জমা নেওয়া হয়েছে।")
        queryClient.invalidateQueries({ queryKey: [["onlineExam"]] })
      },
      onError: (err) => toast.error(err.message),
    }),
  )

  const deleteMutation = useMutation(
    trpc.onlineExam.delete.mutationOptions({
      onSuccess: () => {
        toast.success("পরীক্ষাটি আর্কাইভ করা হয়েছে।")
        queryClient.invalidateQueries({ queryKey: [["onlineExam"]] })
      },
      onError: (err) => toast.error(err.message),
    }),
  )

  const copyExamLink = (examCode: string, passcode?: string | null) => {
    const slug = stats?.tenantSlug || "demo"
    const origin = typeof window !== "undefined" ? window.location.origin : ""
    const url = `${origin}/exam/${slug}/${examCode}`
    const text = passcode ? `${url}\nPasscode: ${passcode}` : url
    navigator.clipboard.writeText(text)
    toast.success("শিক্ষার্থীদের পরীক্ষার লিংক কপি হয়েছে!")
  }

  const isMutating =
    publishMutation.isPending ||
    endMutation.isPending ||
    deleteMutation.isPending

  const items = listData?.items ?? []

  return (
    <div className="space-y-6 font-solaiman">
      {/* Header */}
      <OnlineExamPageHeader />

      {/* Stats */}
      <OnlineExamStatsCards
        total={stats?.total ?? 0}
        live={stats?.live ?? 0}
        draftAndScheduled={(stats?.draft ?? 0) + (stats?.scheduled ?? 0)}
        totalAttempts={stats?.totalAttempts ?? 0}
        isLoading={loadingStats}
      />

      {/* Filter & View Mode Bar */}
      <OnlineExamFilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedStatus={selectedStatus}
        onStatusChange={setSelectedStatus}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onResetAll={() => {
          setSearchQuery("")
          setSelectedStatus("ALL")
        }}
      />

      {/* Empty / Loading / Data */}
      {loadingList ? (
        <div className="bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.06] p-12 text-center text-sm text-muted-foreground">
          অনলাইন পরীক্ষা লোড হচ্ছে...
        </div>
      ) : items.length === 0 ? (
        <div className="bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.06] p-12 text-center space-y-3 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-primary/10 border border-indigo-100 dark:border-primary/20 flex items-center justify-center text-primary mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-base font-headline">
            কোনো অনলাইন পরীক্ষা পাওয়া যায়নি
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
            আপনার তৈরি করা যেকোনো এমসিকিউ প্রশ্নপত্রকে ফুলস্ক্রিন লক ও ট্যাব-সুইচ
            প্রতিরোধসহ নিরাপদ অনলাইন পরীক্ষায় রূপান্তর করুন।
          </p>
          <Button
            asChild
            className="rounded-2xl h-10 px-5"
          >
            <Link href="/online-exam/create">
              <Plus className="mr-1.5 w-4 h-4" />
              প্রথম পরীক্ষা তৈরি করুন
            </Link>
          </Button>
        </div>
      ) : (
        <>
          {/* Desktop View — Table or Grid (hidden on mobile per DESIGN_CONCEPT.md) */}
          <div className="hidden md:block">
            <OnlineExamDataTable
              items={items}
              viewMode={viewMode}
              onCopyLink={copyExamLink}
              onPublish={(id) => publishMutation.mutate({ id })}
              onEnd={(id) => endMutation.mutate({ id })}
              onDelete={(id) => deleteMutation.mutate({ id })}
              isMutating={isMutating}
            />
          </div>

          {/* Mobile View — Always Card Layout (hidden on desktop per DESIGN_CONCEPT.md) */}
          <div className="md:hidden">
            <OnlineExamMobileList
              items={items}
              onCopyLink={copyExamLink}
              onPublish={(id) => publishMutation.mutate({ id })}
              onEnd={(id) => endMutation.mutate({ id })}
              onDelete={(id) => deleteMutation.mutate({ id })}
              isMutating={isMutating}
            />
          </div>
        </>
      )}
    </div>
  )
}
