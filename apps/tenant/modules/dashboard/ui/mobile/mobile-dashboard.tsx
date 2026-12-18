"use client";

import React from "react";
import { useTenant } from "@/modules/layout/ui/components/tenant-provider";
import type { TenantDashboardData } from "../shared/dashboard-types";
import {
  getBengaliGreeting,
  getBengaliTodayLabel,
} from "../shared/dashboard-helpers";
import { SpotlightCard } from "../shared/spotlight-card";
import { LiveExamStrip } from "../shared/live-exam-strip";
import { SetupChecklistCard } from "../shared/setup-checklist-card";
import { MobilePulseStrip } from "./mobile-pulse-strip";
import { MobileStudioGrid } from "./mobile-studio-grid";
import { MobileSegmentedWorkspace } from "./mobile-segmented-workspace";

interface MobileDashboardProps {
  data: TenantDashboardData;
}

export const MobileDashboard: React.FC<MobileDashboardProps> = ({ data }) => {
  const { tenant, user } = useTenant();
  const greeting = getBengaliGreeting();
  const todayLabel = getBengaliTodayLabel();
  const firstName = user?.name ? user.name.trim().split(" ")[0] : "শিক্ষক";
  const institutionName = tenant.nameBn || tenant.name;

  return (
    <div className="w-full space-y-4 pb-4 animate-in fade-in duration-200">
      {/* 1. Compact Greeting Strip (No duplicate Create CTA — handled by MobileBottomNav) */}
      <header className="space-y-1">
        <p className="text-xs font-medium text-muted-foreground font-solaiman tracking-normal truncate">
          {institutionName} · {todayLabel}
        </p>
        <h1 className="text-xl font-bold text-foreground font-solaiman tracking-normal leading-snug">
          {greeting}, {firstName}
        </h1>
      </header>

      {/* Contextual Live/Upcoming Exam Strip (Auto-hidden when none active) */}
      <LiveExamStrip onlineExams={data.onlineExams} />

      {/* 2. Compact Unified 2x2 Stat Grid */}
      <MobilePulseStrip metrics={data.metrics} />

      {/* Contextual Setup Checklist (Auto-hides once complete or dismissed) */}
      <SetupChecklistCard metrics={data.metrics} />

      {/* 3. Pinned Last Edited Question Paper */}
      <SpotlightCard recentPapers={data.recentPapers} />

      {/* 4. Thumb-Friendly 2x2 Studio Shortcuts */}
      <MobileStudioGrid />

      {/* 5. Segmented Lower Workspace (Prevents Endless Vertical Scroll) */}
      <MobileSegmentedWorkspace data={data} />
    </div>
  );
};
