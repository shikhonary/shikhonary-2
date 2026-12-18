"use client";

import React from "react";
import type { QuestionPaperViewMode } from "../../hooks/use-question-paper-search-params";

interface DesktopPapersSkeletonProps {
  viewMode: QuestionPaperViewMode;
}

export const DesktopPapersSkeleton: React.FC<DesktopPapersSkeletonProps> = ({
  viewMode,
}) => {
  if (viewMode === "grid") {
    return (
      <div className="p-5 grid grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse select-none">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="h-52 rounded-2xl border border-border/60 bg-muted/20 p-4 flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex justify-between">
                <div className="h-6 w-24 rounded-lg bg-muted" />
                <div className="h-7 w-7 rounded-lg bg-muted" />
              </div>
              <div className="h-5 w-3/4 rounded bg-muted" />
              <div className="h-3.5 w-1/2 rounded bg-muted/70" />
            </div>
            <div className="h-9 w-full rounded-xl bg-muted/70" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="divide-y divide-border/50 animate-pulse select-none">
      {[1, 2, 3, 4, 5].map((i) => (
        <div
          key={i}
          className="px-5 py-4 flex items-center justify-between gap-4"
        >
          <div className="space-y-2 flex-1 max-w-md">
            <div className="h-4.5 w-2/3 rounded bg-muted" />
            <div className="h-3.5 w-1/3 rounded bg-muted/70" />
          </div>
          <div className="h-6 w-20 rounded-lg bg-muted" />
          <div className="h-8 w-24 rounded bg-muted/70" />
          <div className="h-6 w-16 rounded-md bg-muted" />
          <div className="h-9 w-28 rounded-xl bg-muted" />
        </div>
      ))}
    </div>
  );
};
