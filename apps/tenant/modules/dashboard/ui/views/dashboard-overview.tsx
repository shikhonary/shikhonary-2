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
import { Skeleton } from "@workspace/ui/components/skeleton";

export function DashboardOverview() {
  const { data, isLoading } = useQuery(
    trpc.tenantDashboard.stats.queryOptions()
  );

  if (isLoading) {
    return (
      <div className="w-full space-y-3.5 md:space-y-6">
        {/* Hero skeleton */}
        <Skeleton className="h-24 md:h-32 w-full rounded-xl md:rounded-3xl" />

        {/* Stat cards skeleton */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 md:gap-4">
          <Skeleton className="h-20 md:h-24 rounded-xl md:rounded-2xl" />
          <Skeleton className="h-20 md:h-24 rounded-xl md:rounded-2xl" />
          <Skeleton className="h-20 md:h-24 rounded-xl md:rounded-2xl" />
          <Skeleton className="h-20 md:h-24 rounded-xl md:rounded-2xl" />
        </div>

        {/* Content grid skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 md:gap-6">
          <div className="lg:col-span-2 space-y-3.5 md:space-y-5">
            <Skeleton className="h-64 md:h-72 rounded-xl md:rounded-3xl" />
            <Skeleton className="h-40 md:h-44 rounded-xl md:rounded-3xl" />
          </div>
          <div className="space-y-3.5 md:space-y-5">
            <Skeleton className="h-40 md:h-44 rounded-xl md:rounded-3xl" />
            <Skeleton className="h-40 md:h-44 rounded-xl md:rounded-3xl" />
            <Skeleton className="h-44 md:h-48 rounded-xl md:rounded-3xl" />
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
