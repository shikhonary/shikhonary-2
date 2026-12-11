"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import { Building2, LayoutDashboard, RefreshCw } from "lucide-react"
import { MODULE_KEYS } from "@workspace/utils"
import { Button } from "@workspace/ui/components/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { PageHeader } from "@/components/shared/page-header"
import { PermissionGate } from "@/components/shared/permission-gate"
import { StatsGrid } from "@/modules/dashboard/components/stats-grid"
import { OperationalAlertsStrip } from "@/modules/dashboard/components/operational-alerts-strip"
import { RevenueGrowthChart } from "@/modules/dashboard/components/revenue-growth-chart"
import { SubscriptionDonutCard } from "@/modules/dashboard/components/subscription-donut-card"
import { QuestionBankChartCard } from "@/modules/dashboard/components/question-bank-chart-card"
import { UserTenantGrowthChartCard } from "@/modules/dashboard/components/user-tenant-growth-chart-card"
import { RecentSubscriptionsCard } from "@/modules/dashboard/components/recent-subscriptions-card"
import { RecentApplicationsCard } from "@/modules/dashboard/components/recent-applications-card"
import { QuickActionsCard } from "@/modules/dashboard/components/quick-actions-card"

export default function DashboardPage() {
  const [months, setMonths] = useState<number>(6)

  const {
    data: analytics,
    isLoading,
    isFetching,
    refetch,
  } = useQuery(trpc.dashboard.getAnalyticsOverview.queryOptions({ months }))

  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto space-y-6 sm:space-y-8 font-solaiman animate-in fade-in duration-200">
      <PageHeader
        title="অ্যাডমিন অ্যানালিটিক্স ড্যাশবোর্ড"
        description="শিখনারী SaaS প্ল্যাটফর্মের আয়, প্রতিষ্ঠান, ব্যবহারকারী, প্রশ্নব্যাংক ও অপারেশনাল কার্যক্রমের পূর্ণাঙ্গ বিশ্লেষণ।"
        icon={LayoutDashboard}
        badge={{ label: "সিস্টেম ওভারভিউ", variant: "indigo" }}
        action={{
          label: "প্রতিষ্ঠানসমূহ",
          href: "/tenants",
          icon: Building2,
          permission: { module: MODULE_KEYS.TENANT, action: "read" },
        }}
      >
        <div className="flex items-center gap-2">
          <Select value={String(months)} onValueChange={(v) => setMonths(Number(v) || 6)}>
            <SelectTrigger className="h-10 w-[135px] rounded-xl border-border/80 bg-card text-xs sm:text-sm font-semibold">
              <SelectValue placeholder="সময়কাল" />
            </SelectTrigger>
            <SelectContent className="rounded-xl border-border/80">
              <SelectItem value="3">গত ৩ মাস</SelectItem>
              <SelectItem value="6">গত ৬ মাস</SelectItem>
              <SelectItem value="12">গত ১ বছর</SelectItem>
            </SelectContent>
          </Select>

          <Button
            type="button"
            variant="outline"
            onClick={() => refetch()}
            disabled={isFetching}
            className="h-10 rounded-xl border-border/80 bg-card hover:bg-muted px-3.5 text-xs sm:text-sm font-semibold gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">রিফ্রেশ</span>
          </Button>
        </div>
      </PageHeader>

      <PermissionGate
        module={MODULE_KEYS.DASHBOARD}
        action="read"
        fallback={
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-card p-6 text-sm text-muted-foreground shadow-xs">
            স্বাগতম! আপনার রোল অনুযায়ী অনুমোদিত মডিউলগুলো বাম পাশের মেনু থেকে ব্যবহার করুন।
          </div>
        }
      >
        <div className="space-y-6">
          {/* Tier 1: Executive KPIs */}
          <StatsGrid kpis={analytics?.kpis} isLoading={isLoading} />

          {/* Tier 2: Operational Action Queue */}
          <OperationalAlertsStrip operational={analytics?.operational} isLoading={isLoading} />

          {/* Tier 3: Primary Revenue & Subscription Analytics */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8">
              <RevenueGrowthChart data={analytics?.monthlyTrends} isLoading={isLoading} />
            </div>
            <div className="lg:col-span-4">
              <SubscriptionDonutCard
                planDistribution={analytics?.planDistribution}
                isLoadingPlans={isLoading}
              />
            </div>
          </div>

          {/* Tier 4: Academic Content & Growth Analytics */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6">
              <QuestionBankChartCard
                data={analytics?.questionDistribution}
                totalSubjects={analytics?.kpis.totalSubjects}
                totalChapters={analytics?.kpis.totalChapters}
                reportResolutionRate={analytics?.kpis.reportResolutionRate}
                isLoading={isLoading}
              />
            </div>
            <div className="lg:col-span-6">
              <UserTenantGrowthChartCard data={analytics?.monthlyTrends} isLoading={isLoading} />
            </div>
          </div>

          {/* Tier 5: Classical Tables, Applications Feed & Quick Access */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7">
              <RecentSubscriptionsCard />
            </div>
            <div className="lg:col-span-5 space-y-6">
              <RecentApplicationsCard
                items={analytics?.recentApplications}
                isLoading={isLoading}
              />
              <QuickActionsCard />
            </div>
          </div>
        </div>
      </PermissionGate>
    </div>
  )
}
