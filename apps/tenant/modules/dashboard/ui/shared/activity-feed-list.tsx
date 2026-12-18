"use client";

import React from "react";
import Link from "next/link";
import { History, Sparkles, User } from "lucide-react";
import type { DashboardHistoryItem } from "./dashboard-types";
import {
  formatBengaliShortTime,
  formatHistoryActionLabel,
} from "./dashboard-helpers";

interface ActivityFeedListProps {
  history: DashboardHistoryItem[];
}

export const ActivityFeedList: React.FC<ActivityFeedListProps> = ({
  history,
}) => {
  return (
    <section className="rounded-2xl border border-border/70 bg-card p-4 md:p-5 space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="h-9 w-9 rounded-xl bg-muted border border-border/70 text-foreground flex items-center justify-center shrink-0">
          <History className="h-4.5 w-4.5" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-foreground font-solaiman tracking-normal">
            সাম্প্রতিক কার্যক্রম
          </h3>
          <p className="text-xs text-muted-foreground font-body tracking-normal">
            শিক্ষক ও AI অ্যাসিস্ট্যান্ট লগ
          </p>
        </div>
      </div>

      {history.length === 0 ? (
        <div className="rounded-xl bg-muted/30 border border-border/50 py-6 px-4 text-center">
          <p className="text-xs md:text-sm text-muted-foreground font-solaiman tracking-normal">
            কোনো সাম্প্রতিক কার্যক্রম পাওয়া যায়নি
          </p>
        </div>
      ) : (
        <ol className="space-y-3.5">
          {history.map((item) => {
            const isAI = item.actorType === "AI";
            return (
              <li
                key={item.id}
                className="flex items-start gap-3 pb-3 border-b border-border/40 last:border-b-0 last:pb-0"
              >
                <div
                  className={`mt-0.5 h-7 w-7 rounded-full flex items-center justify-center shrink-0 border ${
                    isAI
                      ? "bg-primary/15 border-primary/30 text-primary"
                      : "bg-muted border-border text-muted-foreground"
                  }`}
                  title={isAI ? "AI অ্যাসিস্ট্যান্ট" : "শিক্ষক"}
                >
                  {isAI ? (
                    <Sparkles className="h-3.5 w-3.5" />
                  ) : (
                    <User className="h-3.5 w-3.5" />
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs md:text-sm font-semibold text-foreground font-solaiman tracking-normal truncate">
                      {formatHistoryActionLabel(item.action)}
                    </span>
                    <span className="text-xs text-muted-foreground font-solaiman tracking-normal shrink-0">
                      {formatBengaliShortTime(item.createdAt)}
                    </span>
                  </div>

                  {item.paperId ? (
                    <Link
                      href={`/question-papers/${item.paperId}/builder`}
                      className="block text-xs text-muted-foreground hover:text-primary font-body tracking-normal leading-relaxed truncate transition-colors"
                    >
                      {item.paperTitle}
                    </Link>
                  ) : (
                    <p className="text-xs text-muted-foreground font-body tracking-normal leading-relaxed truncate">
                      {item.paperTitle}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
};
