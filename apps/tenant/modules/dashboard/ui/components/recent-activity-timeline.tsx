"use client";

import React from "react";
import Link from "next/link";
import { History, Sparkles, User } from "lucide-react";

interface HistoryItem {
  id: string;
  action: string;
  actorType: string;
  createdAt: Date | string;
  paperTitle: string;
  paperId: string | null;
}

interface RecentActivityTimelineProps {
  history: HistoryItem[];
}

export const RecentActivityTimeline: React.FC<RecentActivityTimelineProps> = ({ history }) => {
  const formatActionName = (action: string) => {
    switch (action) {
      case "CREATED":
        return "নতুন প্রশ্নপত্র তৈরি";
      case "PUBLISHED":
        return (
          <>
            <span className="md:hidden">প্রশ্নপত্র পাবলিশ</span>
            <span className="hidden md:inline">প্রশ্নপত্র প্রকাশ</span>
          </>
        );
      case "QUESTION_ADDED":
        return "প্রশ্ন সংযুক্ত";
      case "QUESTION_REMOVED":
        return "প্রশ্ন অপসারণ";
      case "SETTINGS_UPDATED":
        return "লেআউট ও সেটিংস পরিবর্তন";
      case "DISTRIBUTION_CHANGED":
        return "নম্বর বণ্টন পরিবর্তন";
      default:
        return "আপডেট সম্পন্ন";
    }
  };

  const formatTime = (date: Date | string) => {
    const d = new Date(date);
    return d.toLocaleDateString("bn-BD", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="rounded-xl md:rounded-3xl border border-border/70 bg-card p-3.5 md:p-5 shadow-2xs space-y-2.5 md:space-y-3">
      {/* Header */}
      <div className="flex items-center gap-2 pb-2 border-b border-border/50">
        <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <History className="h-4 w-4" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-foreground font-solaiman">
            সাম্প্রতিক কার্যক্রম
          </h3>
          <p className="text-[11px] text-muted-foreground font-body">
            অডিট ও AI অ্যাসিস্ট্যান্ট লগ
          </p>
        </div>
      </div>

      {/* Timeline list */}
      {history.length === 0 ? (
        <div className="py-6 text-center text-xs text-muted-foreground font-solaiman">
          কোনো সাম্প্রতিক কার্যক্রম নেই
        </div>
      ) : (
        <div className="space-y-2.5 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-px before:bg-border/60">
          {history.map((item) => {
            const isAI = item.actorType === "AI";
            return (
              <div key={item.id} className="flex items-start gap-2.5 relative pl-0.5">
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 z-10 ${
                    isAI
                      ? "bg-primary text-primary-foreground shadow-2xs"
                      : "bg-card border border-border text-muted-foreground"
                  }`}
                >
                  {isAI ? <Sparkles className="h-2.5 w-2.5" /> : <User className="h-2.5 w-2.5" />}
                </div>

                <div className="space-y-0.5 min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-bold text-foreground font-solaiman truncate">
                      {formatActionName(item.action)}
                    </span>
                    <span className="text-[10px] text-muted-foreground font-solaiman shrink-0">
                      {formatTime(item.createdAt)}
                    </span>
                  </div>

                  {item.paperId ? (
                    <Link
                      href={`/question-papers/${item.paperId}/builder`}
                      className="text-[11px] text-muted-foreground hover:text-primary transition-colors font-body truncate block"
                    >
                      {item.paperTitle}
                    </Link>
                  ) : (
                    <p className="text-[11px] text-muted-foreground font-body truncate">
                      {item.paperTitle}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
