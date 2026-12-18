"use client";

import React from "react";

export const DesktopDashboardSkeleton: React.FC = () => {
  return (
    <div className="w-full space-y-6 animate-pulse select-none">
      {/* Zone 1: Editorial Header + Pulse Bar */}
      <div className="space-y-5">
        <div className="flex items-end justify-between gap-6">
          <div className="space-y-2.5">
            <div className="h-4 w-56 rounded-md bg-muted" />
            <div className="h-8 w-64 rounded-lg bg-muted" />
          </div>
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-28 rounded-xl bg-muted" />
            <div className="h-10 w-40 rounded-xl bg-primary/20" />
          </div>
        </div>

        <div className="grid grid-cols-4 rounded-2xl border border-border/70 bg-card divide-x divide-border/60">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="p-5 space-y-2.5">
              <div className="h-3.5 w-24 rounded bg-muted" />
              <div className="h-7 w-16 rounded bg-muted" />
              <div className="h-3.5 w-32 rounded bg-muted/70" />
            </div>
          ))}
        </div>
      </div>

      {/* Zone 2: Action Ribbon */}
      <div className="grid grid-cols-12 gap-5">
        <div className="col-span-12 lg:col-span-5 h-44 rounded-2xl border border-border/70 bg-card p-5 space-y-3">
          <div className="h-5 w-36 rounded-full bg-muted" />
          <div className="h-6 w-3/4 rounded bg-muted" />
          <div className="h-4 w-1/2 rounded bg-muted/70" />
          <div className="h-11 w-full rounded-xl bg-muted mt-4" />
        </div>
        <div className="col-span-12 lg:col-span-7 h-44 rounded-2xl border border-border/70 bg-card p-5 space-y-3">
          <div className="h-4 w-40 rounded bg-muted" />
          <div className="grid grid-cols-2 gap-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-14 rounded-xl bg-muted/60" />
            ))}
          </div>
        </div>
      </div>

      {/* Zone 3: 68% Ledger + Analytics | 32% Utility Rail */}
      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-12 lg:col-span-8 space-y-6">
          <div className="rounded-2xl border border-border/70 bg-card p-5 space-y-4">
            <div className="h-10 w-80 rounded-xl bg-muted" />
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-16 rounded-xl bg-muted/50" />
            ))}
          </div>
          <div className="h-64 rounded-2xl border border-border/70 bg-card p-5" />
        </div>
        <div className="col-span-12 lg:col-span-4 space-y-5">
          <div className="h-44 rounded-2xl border border-border/70 bg-card p-5" />
          <div className="h-48 rounded-2xl border border-border/70 bg-card p-5" />
          <div className="h-44 rounded-2xl border border-border/70 bg-card p-5" />
        </div>
      </div>
    </div>
  );
};
