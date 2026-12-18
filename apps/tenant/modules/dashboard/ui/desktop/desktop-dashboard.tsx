"use client";

import React from "react";
import type { TenantDashboardData } from "../shared/dashboard-types";
import { DesktopEditorialHeader } from "./desktop-editorial-header";
import { DesktopActionRibbon } from "./desktop-action-ribbon";
import { DesktopOperationalLedger } from "./desktop-operational-ledger";
import { DesktopUtilityRail } from "./desktop-utility-rail";
import { LiveExamStrip } from "../shared/live-exam-strip";
import { SetupChecklistCard } from "../shared/setup-checklist-card";
import { AcademicAnalyticsPanel } from "../shared/academic-analytics-panel";

interface DesktopDashboardProps {
  data: TenantDashboardData;
}

export const DesktopDashboard: React.FC<DesktopDashboardProps> = ({ data }) => {
  return (
    <div className="w-full space-y-6 animate-in fade-in duration-200">
      {/* Zone 1: Editorial Greeting & Unified Inline Pulse Bar */}
      <DesktopEditorialHeader metrics={data.metrics} />

      {/* Contextual Strips (Auto-hidden when not relevant — zero clutter) */}
      <LiveExamStrip onlineExams={data.onlineExams} />
      <SetupChecklistCard metrics={data.metrics} />

      {/* Zone 2: Asymmetric Action Ribbon (Last Edited Paper + 4-Tool Studio Dock) */}
      <DesktopActionRibbon recentPapers={data.recentPapers} />

      {/* Zone 3: 68% Operational Ledger + Analytics | 32% Compact Utility Rail */}
      <div className="grid grid-cols-12 gap-6 items-start">
        <div className="col-span-12 lg:col-span-8 min-w-0 space-y-6">
          <DesktopOperationalLedger
            recentPapers={data.recentPapers}
            onlineExams={data.onlineExams}
            omrSessions={data.omrSessions}
          />
          <AcademicAnalyticsPanel
            metrics={data.metrics}
            monthlyTrend={data.monthlyPaperTrend}
          />
        </div>

        <div className="col-span-12 lg:col-span-4 min-w-0">
          <DesktopUtilityRail
            creditBalance={data.metrics.creditBalance}
            lifetimeCreditsSpent={data.metrics.lifetimeCreditsSpent}
            teamMemberCount={data.metrics.teamMemberCount}
            subscription={data.subscription}
            classDistribution={data.classDistribution}
            recentHistory={data.recentHistory}
          />
        </div>
      </div>
    </div>
  );
};
