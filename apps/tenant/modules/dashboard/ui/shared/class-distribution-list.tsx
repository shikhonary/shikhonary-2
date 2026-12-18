"use client";

import React from "react";
import { BarChart3, GraduationCap } from "lucide-react";
import { toBengaliDigits } from "@/modules/subscription-plan/utils";
import type { DashboardClassDistribution } from "./dashboard-types";

interface ClassDistributionListProps {
  data: DashboardClassDistribution[];
}

export const ClassDistributionList: React.FC<ClassDistributionListProps> = ({
  data,
}) => {
  const sorted = [...data].sort((a, b) => b.count - a.count);
  const topItems = sorted.slice(0, 5);
  const remainingCount = sorted
    .slice(5)
    .reduce((sum, item) => sum + item.count, 0);

  const totalCount = sorted.reduce((sum, item) => sum + item.count, 0);
  const maxCount = Math.max(...topItems.map((d) => d.count), 1);

  return (
    <section className="rounded-2xl border border-border/70 bg-card p-4 md:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-9 w-9 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
            <BarChart3 className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-foreground font-solaiman tracking-normal">
              শ্রেণীভিত্তিক প্রশ্নপত্র
            </h3>
            <p className="text-xs text-muted-foreground font-body tracking-normal">
              সর্বোচ্চ ব্যবহৃত শ্রেণীসমূহ
            </p>
          </div>
        </div>

        {totalCount > 0 && (
          <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground font-solaiman tracking-normal shrink-0">
            মোট {toBengaliDigits(totalCount)}টি
          </span>
        )}
      </div>

      {topItems.length === 0 ? (
        <div className="rounded-xl bg-muted/30 border border-border/50 py-6 px-4 text-center">
          <p className="text-xs md:text-sm text-muted-foreground font-solaiman tracking-normal">
            এখনো কোনো শ্রেণীভিত্তিক প্রশ্নপত্র তৈরি হয়নি
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {topItems.map((item) => {
            const widthPct = Math.max(Math.round((item.count / maxCount) * 100), 8);
            return (
              <div key={item.classId || item.className} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs md:text-sm font-solaiman tracking-normal">
                  <span className="inline-flex items-center gap-2 font-medium text-foreground truncate">
                    <GraduationCap className="h-4 w-4 text-primary shrink-0" />
                    <span className="truncate">{item.className}</span>
                  </span>
                  <span className="font-bold text-foreground tabular-nums shrink-0">
                    {toBengaliDigits(item.count)}টি
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-500"
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );
          })}

          {remainingCount > 0 && (
            <p className="pt-1 text-xs text-muted-foreground font-solaiman tracking-normal">
              + অন্যান্য শ্রেণীতে আরও {toBengaliDigits(remainingCount)}টি প্রশ্নপত্র
            </p>
          )}
        </div>
      )}
    </section>
  );
};
