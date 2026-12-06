"use client";

import React from "react";
import { BarChart3, GraduationCap } from "lucide-react";
import { toBengaliDigits } from "@/modules/subscription-plan/utils";

interface ClassDistributionItem {
  classId: string;
  className: string;
  count: number;
}

interface ClassDistributionChartProps {
  data: ClassDistributionItem[];
}

export const ClassDistributionChart: React.FC<ClassDistributionChartProps> = ({ data }) => {
  const maxCount = Math.max(...data.map((d) => d.count), 1);
  const totalInDistribution = data.reduce((acc, curr) => acc + curr.count, 0);

  return (
    <div className="rounded-xl md:rounded-3xl border border-border/70 bg-card p-3.5 md:p-5 shadow-2xs space-y-2.5 md:space-y-3.5">
      {/* Header */}
      <div className="flex items-center justify-between pb-2.5 border-b border-border/50">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <BarChart3 className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground font-solaiman">
              শ্রেণীভিত্তিক বণ্টন
            </h3>
            <p className="text-[11px] text-muted-foreground font-body">
              বিভিন্ন শ্রেণীতে তৈরি পরীক্ষার অনুপাত
            </p>
          </div>
        </div>

        {totalInDistribution > 0 && (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-muted text-muted-foreground font-solaiman">
            মোট: {toBengaliDigits(totalInDistribution)}টি
          </span>
        )}
      </div>

      {/* Content */}
      {data.length === 0 ? (
        <div className="py-6 text-center text-xs text-muted-foreground font-solaiman">
          এখনো কোনো শ্রেণীভিত্তিক ডেটা নেই
        </div>
      ) : (
        <div className="space-y-2.5 pt-0.5">
          {data.map((item, idx) => {
            const percentage = Math.round((item.count / maxCount) * 100);
            return (
              <div key={idx} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-solaiman">
                  <span className="font-semibold text-foreground flex items-center gap-1.5 truncate">
                    <GraduationCap className="h-3.5 w-3.5 text-primary shrink-0" />
                    <span className="truncate">{item.className}</span>
                  </span>
                  <span className="font-bold text-primary shrink-0">
                    {toBengaliDigits(item.count)}টি
                  </span>
                </div>
                {/* Visual Progress Bar */}
                <div className="h-1.5 w-full rounded-full bg-muted/60 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-500"
                    style={{ width: `${Math.max(percentage, 6)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
