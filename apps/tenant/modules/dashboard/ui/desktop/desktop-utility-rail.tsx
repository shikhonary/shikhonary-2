"use client";

import React from "react";
import type {
  DashboardClassDistribution,
  DashboardHistoryItem,
  DashboardSubscription,
} from "../shared/dashboard-types";
import { CreditHealthCard } from "../shared/credit-health-card";
import { TeamMiniCard } from "../shared/team-mini-card";
import { ClassDistributionList } from "../shared/class-distribution-list";
import { ActivityFeedList } from "../shared/activity-feed-list";

interface DesktopUtilityRailProps {
  creditBalance: number;
  lifetimeCreditsSpent: number;
  teamMemberCount: number;
  subscription: DashboardSubscription | null;
  classDistribution: DashboardClassDistribution[];
  recentHistory: DashboardHistoryItem[];
}

export const DesktopUtilityRail: React.FC<DesktopUtilityRailProps> = ({
  creditBalance,
  lifetimeCreditsSpent,
  teamMemberCount,
  subscription,
  classDistribution,
  recentHistory,
}) => {
  return (
    <aside className="space-y-5">
      <CreditHealthCard
        creditBalance={creditBalance}
        lifetimeCreditsSpent={lifetimeCreditsSpent}
        subscription={subscription}
      />
      <TeamMiniCard memberCount={teamMemberCount} />
      <ClassDistributionList data={classDistribution} />
      <ActivityFeedList history={recentHistory} />
    </aside>
  );
};
