"use client";

import React from "react";
import { trpc } from "@/trpc/client";
import { useQuery } from "@tanstack/react-query";
import type { TenantDashboardData } from "../shared/dashboard-types";
import { DesktopDashboard } from "../desktop/desktop-dashboard";
import { DesktopDashboardSkeleton } from "../desktop/desktop-dashboard-skeleton";
import { MobileDashboard } from "../mobile/mobile-dashboard";
import { MobileDashboardSkeleton } from "../mobile/mobile-dashboard-skeleton";

export function DashboardOverview() {
  const { data, isLoading } = useQuery(
    trpc.tenantDashboard.stats.queryOptions()
  );

  if (isLoading) {
    return (
      <>
        <div className="hidden md:block">
          <DesktopDashboardSkeleton />
        </div>
        <div className="md:hidden">
          <MobileDashboardSkeleton />
        </div>
      </>
    );
  }

  const normalizedData: TenantDashboardData = {
    metrics: {
      totalPapers: data?.metrics?.totalPapers ?? 0,
      publishedPapers: data?.metrics?.publishedPapers ?? 0,
      draftPapers: data?.metrics?.draftPapers ?? 0,
      totalQuestions: data?.metrics?.totalQuestions ?? 0,
      creditBalance: data?.metrics?.creditBalance ?? 0,
      lifetimeCreditsSpent: data?.metrics?.lifetimeCreditsSpent ?? 0,
      totalOnlineExams: data?.metrics?.totalOnlineExams ?? 0,
      liveOnlineExams: data?.metrics?.liveOnlineExams ?? 0,
      totalOmrSessions: data?.metrics?.totalOmrSessions ?? 0,
      teamMemberCount: data?.metrics?.teamMemberCount ?? 1,
      totalExamAttempts: data?.metrics?.totalExamAttempts ?? 0,
      totalOmrScans: data?.metrics?.totalOmrScans ?? 0,
    },
    recentPapers: data?.recentPapers ?? [],
    onlineExams: data?.onlineExams ?? [],
    omrSessions: data?.omrSessions ?? [],
    classDistribution: data?.classDistribution ?? [],
    monthlyPaperTrend: data?.monthlyPaperTrend ?? [],
    recentHistory: data?.recentHistory ?? [],
    subscription: data?.subscription ?? null,
  };

  return (
    <>
      {/* Desktop — Editorial Focus + Utility Rail */}
      <div className="hidden md:block">
        <DesktopDashboard data={normalizedData} />
      </div>

      {/* Mobile — Purpose-built Thumb-First Experience */}
      <div className="md:hidden">
        <MobileDashboard data={normalizedData} />
      </div>
    </>
  );
}
