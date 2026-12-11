"use client";

import React from "react";
import { trpc } from "@/trpc/client";
import { useQuery } from "@tanstack/react-query";
import { DashboardHero } from "../components/dashboard-hero";
import { DashboardStatCards } from "../components/dashboard-stat-cards";
import { RecentQuestionPapers } from "../components/recent-question-papers";
import { AcademicQuickLaunch } from "../components/academic-quick-launch";
import { ClassDistributionChart } from "../components/class-distribution-chart";
import { CreditPlanCard } from "../components/credit-plan-card";
import { RecentActivityTimeline } from "../components/recent-activity-timeline";
import {
  KpiStatsSkeleton,
  DataTableSkeleton,
} from "@/components/skeletons/benchmark-skeletons";

export function DashboardOverview() {
  const { data, isLoading } = useQuery(
    trpc.tenantDashboard.stats.queryOptions()
  );

  if (isLoading) {
    return (
      <div className="w-full space-y-3.5 md:space-y-6 animate-pulse select-none">
        {/* Hero skeleton */}
        <div className="rounded-xl md:rounded-3xl bg-card border border-slate-200/80 dark:border-white/[0.06] p-4 sm:p-6 md:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div className="space-y-2.5 flex-1">
            <div className="h-5 w-28 rounded-full bg-indigo-50 dark:bg-primary/10 border border-indigo-100 dark:border-primary/20" />
            <div className="h-6 md:h-8 w-56 md:w-72 rounded-lg bg-slate-200/80 dark:bg-white/10" />
            <div className="h-3.5 w-64 md:w-96 max-w-full rounded bg-slate-100 dark:bg-white/[0.06]" />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="h-9 md:h-11 w-28 md:w-36 rounded-xl md:rounded-2xl bg-slate-100 dark:bg-white/[0.06]" />
            <div className="h-9 md:h-11 w-32 md:w-44 rounded-xl md:rounded-2xl bg-indigo-200/60 dark:bg-primary/20" />
          </div>
        </div>

        {/* Stat cards skeleton (Benchmark Mobile 2x2 + Desktop 4-col) */}
        <KpiStatsSkeleton count={4} />

        {/* Content grid skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 md:gap-6">
          <div className="lg:col-span-2 space-y-3.5 md:space-y-5">
            <DataTableSkeleton rows={4} />
            <div className="rounded-xl md:rounded-3xl bg-card border border-slate-200/80 dark:border-white/[0.06] p-4 md:p-6 space-y-3 shadow-xs">
              <div className="h-5 w-40 bg-slate-200/80 dark:bg-white/10 rounded" />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-20 rounded-xl bg-slate-100/80 dark:bg-white/[0.04]" />
                ))}
              </div>
            </div>
          </div>
          <div className="space-y-3.5 md:space-y-5">
            <div className="rounded-xl md:rounded-3xl bg-card border border-slate-200/80 dark:border-white/[0.06] p-4 md:p-6 space-y-3 shadow-xs">
              <div className="h-5 w-36 bg-slate-200/80 dark:bg-white/10 rounded" />
              <div className="h-32 rounded-xl bg-slate-100/80 dark:bg-white/[0.04]" />
            </div>
            <div className="rounded-xl md:rounded-3xl bg-card border border-slate-200/80 dark:border-white/[0.06] p-4 md:p-6 space-y-3 shadow-xs">
              <div className="h-5 w-32 bg-slate-200/80 dark:bg-white/10 rounded" />
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 rounded-xl bg-slate-100/80 dark:bg-white/[0.04]" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const metrics = data?.metrics || {
    totalPapers: 0,
    publishedPapers: 0,
    draftPapers: 0,
    totalQuestions: 0,
    creditBalance: 0,
    lifetimeCreditsSpent: 0,
  };

  const recentPapers = data?.recentPapers || [];
  const classDistribution = data?.classDistribution || [];
  const recentHistory = data?.recentHistory || [];
  const subscription = data?.subscription || null;

  return (
    <div className="w-full space-y-3.5 md:space-y-6 animate-in fade-in duration-200">
      {/* 1. Slim Modern Hero & Quick Launch Strip */}
      <DashboardHero />

      {/* 2. Key Metrics Row (4 Compact KPI Cards) */}
      <DashboardStatCards metrics={metrics} />

      {/* 3. Main Operational Workspace (2/3 Hub + 1/3 Intelligence Rail) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 md:gap-6 items-start">
        {/* Left Column (2/3 width on desktop): Recent Papers Hub + Academic Launch */}
        <div className="lg:col-span-2 space-y-3.5 md:space-y-5">
          <RecentQuestionPapers papers={recentPapers} />
          <AcademicQuickLaunch />
        </div>

        {/* Right Column (1/3 width on desktop): Insights, Wallet & Timeline */}
        <div className="space-y-3.5 md:space-y-5">
          {/* AI Credits & Subscription Tier */}
          <CreditPlanCard
            creditBalance={metrics.creditBalance}
            subscription={subscription}
          />

          {/* Class-wise Question Paper Breakdown */}
          <ClassDistributionChart data={classDistribution} />

          {/* Audit History & Activity Timeline */}
          <RecentActivityTimeline history={recentHistory} />
        </div>
      </div>
    </div>
  );
}
