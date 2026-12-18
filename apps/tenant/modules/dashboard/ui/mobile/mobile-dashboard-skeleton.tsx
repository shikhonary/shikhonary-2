"use client";

import React from "react";

export const MobileDashboardSkeleton: React.FC = () => {
  return (
    <div className="w-full space-y-5 pb-4 animate-pulse select-none">
      {/* Greeting */}
      <div className="space-y-2">
        <div className="h-3.5 w-48 rounded bg-muted" />
        <div className="h-7 w-44 rounded-lg bg-muted" />
      </div>

      {/* Compact Unified 2x2 Stat Grid */}
      <div className="grid grid-cols-2 gap-px rounded-2xl border border-border/70 bg-border/60 overflow-hidden">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-[58px] bg-card px-3 py-2.5 flex items-center gap-2.5"
          >
            <div className="h-8 w-8 rounded-lg bg-muted shrink-0" />
            <div className="space-y-1.5 flex-1">
              <div className="h-4 w-10 rounded bg-muted" />
              <div className="h-3 w-20 rounded bg-muted/70" />
            </div>
          </div>
        ))}
      </div>

      {/* Spotlight Card */}
      <div className="h-40 rounded-2xl border border-border/70 bg-card p-4 space-y-3">
        <div className="h-5 w-32 rounded-full bg-muted" />
        <div className="h-5 w-3/4 rounded bg-muted" />
        <div className="h-11 w-full rounded-xl bg-muted mt-3" />
      </div>

      {/* Compact 4-Col Quick Actions */}
      <div className="grid grid-cols-4 gap-2">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-[68px] rounded-xl border border-border/70 bg-card"
          />
        ))}
      </div>

      {/* Segmented Tabs + Cards */}
      <div className="space-y-3">
        <div className="h-12 rounded-2xl bg-muted/70" />
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-32 rounded-2xl border border-border/70 bg-card"
          />
        ))}
      </div>
    </div>
  );
};
