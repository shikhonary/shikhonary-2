"use client";

import React from "react";

export const MobilePapersSkeleton: React.FC = () => {
  return (
    <div className="space-y-3 animate-pulse select-none">
      {[1, 2, 3, 4].map((i) => (
        <div
          key={i}
          className="rounded-2xl border border-border/70 bg-card p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <div className="h-6 w-28 rounded-lg bg-muted" />
            <div className="h-7 w-7 rounded-lg bg-muted" />
          </div>
          <div className="space-y-1.5">
            <div className="h-5 w-3/4 rounded bg-muted" />
            <div className="h-3.5 w-1/2 rounded bg-muted/70" />
          </div>
          <div className="h-10 w-full rounded-xl bg-muted/70 mt-2" />
        </div>
      ))}
    </div>
  );
};
