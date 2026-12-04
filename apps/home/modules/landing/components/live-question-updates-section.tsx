"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Clock, Database, Sparkles, TrendingUp } from "lucide-react";
import { cn } from "@workspace/ui/lib/utils";
import { toBengaliDigits } from "@workspace/utils";
import { trpc } from "@/trpc/client";
import { PageContainer } from "@/modules/layout/page-container";

export interface PublicRecentActivityData {
  last7DaysTotal: number;
  latestAddedAt: string | null;
  dailyBreakdown: Array<{
    dateKey: string;
    dayLabelBn: string;
    count: number;
  }>;
  groupCounts: {
    MCQ: number;
    CQ: number;
    SHORT: number;
    OTHER: number;
  };
  topSubjects: Array<{
    id: string;
    nameBn: string;
    count: number;
  }>;
}

function formatBengaliRelativeTime(isoString: string | null): string {
  if (!isoString) return "নিয়মিত আপডেট হচ্ছে";
  const addedMs = new Date(isoString).getTime();
  if (Number.isNaN(addedMs)) return "নিয়মিত আপডেট হচ্ছে";

  const diffMs = Math.max(0, Date.now() - addedMs);
  const diffMins = Math.floor(diffMs / 60_000);
  const diffHours = Math.floor(diffMs / 3_600_000);
  const diffDays = Math.floor(diffMs / 86_400_000);

  if (diffMins < 2) return "এইমাত্র যুক্ত হয়েছে";
  if (diffMins < 60) return `${toBengaliDigits(diffMins)} মিনিট আগে যুক্ত হয়েছে`;
  if (diffHours < 24) return `${toBengaliDigits(diffHours)} ঘণ্টা আগে যুক্ত হয়েছে`;
  if (diffDays < 30) return `${toBengaliDigits(diffDays)} দিন আগে যুক্ত হয়েছে`;
  const months = Math.floor(diffDays / 30);
  return `${toBengaliDigits(months)} মাস আগে যুক্ত হয়েছে`;
}

export function LiveQuestionUpdatesSection({
  initialData,
  totalQuestions = 0,
}: {
  initialData?: PublicRecentActivityData;
  totalQuestions?: number;
}) {
  const { data } = useQuery({
    ...trpc.questionBank.publicRecentActivity.queryOptions(),
    initialData,
    staleTime: 60_000,
  });

  const activity = data ?? initialData;
  const last7DaysTotal = activity?.last7DaysTotal ?? 0;
  const dailyBreakdown = activity?.dailyBreakdown ?? [];
  const maxDailyCount = Math.max(
    1,
    ...dailyBreakdown.map((day) => day.count)
  );
  const relativeTimeLabel = formatBengaliRelativeTime(
    activity?.latestAddedAt ?? null
  );

  const groupItems = [
    { label: "বহুনির্বাচনি", count: activity?.groupCounts.MCQ ?? 0 },
    { label: "সৃজনশীল", count: activity?.groupCounts.CQ ?? 0 },
    { label: "সংক্ষিপ্ত প্রশ্ন", count: activity?.groupCounts.SHORT ?? 0 },
    { label: "অন্যান্য", count: activity?.groupCounts.OTHER ?? 0 },
  ].filter((item) => item.count > 0);

  return (
    <section className="border-b border-border/70 bg-card py-14 sm:py-20">
      <PageContainer>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Narrative & Live Counter */}
          <div className="lg:col-span-5 space-y-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-black text-emerald-700 font-solaiman">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
                </span>
                লাইভ আপডেট
              </span>

              <span className="badge-indigo font-solaiman inline-flex items-center gap-1">
                <Database className="h-3 w-3" />
                ডাটাবেজ সিঙ্ক
              </span>
            </div>

            <div className="space-y-2.5">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black leading-snug text-foreground font-solaiman">
                প্রতিদিন সমৃদ্ধ হচ্ছে{" "}
                <span className="text-primary">শিখনারীর প্রশ্ন ব্যাংক</span>
              </h2>
              <p className="text-sm sm:text-base text-on-surface-variant font-solaiman leading-relaxed">
                নতুন পাঠ্যক্রম ও বোর্ড প্রশ্ন অনুযায়ী প্রতিদিনই নতুন প্রশ্ন যুক্ত
                হচ্ছে আমাদের প্রশ্নব্যাংকে। দেখে নিন গত ৭ দিনের লাইভ আপডেট।
              </p>
            </div>

            {/* Latest Added Relative Timestamp */}
            <div className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-bold text-foreground font-solaiman">
              <Clock className="h-4 w-4 text-tertiary shrink-0" />
              <span suppressHydrationWarning>
                সর্বশেষ প্রশ্ন {relativeTimeLabel}
              </span>
            </div>

            {/* 7-Day Highlight Stat Box */}
            <div className="rounded-2xl border border-primary/25 bg-accent/50 p-5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-primary font-solaiman inline-flex items-center gap-1.5">
                  <TrendingUp className="h-4 w-4" />
                  সাপ্তাহিক প্রশ্ন সংযোজন
                </span>
                <span className="badge-teal font-solaiman">৭ দিনের হিসাব</span>
              </div>

              {last7DaysTotal > 0 ? (
                <p className="text-xl sm:text-2xl font-black text-foreground font-solaiman pt-1">
                  গত ৭ দিনে{" "}
                  <span className="text-primary">
                    {toBengaliDigits(last7DaysTotal.toLocaleString("en-IN"))}টি
                  </span>{" "}
                  নতুন প্রশ্ন যুক্ত হয়েছে
                </p>
              ) : (
                <p className="text-xl sm:text-2xl font-black text-foreground font-solaiman pt-1">
                  মোট{" "}
                  <span className="text-primary">
                    {toBengaliDigits(totalQuestions.toLocaleString("en-IN"))}+
                  </span>{" "}
                  যাচাইকৃত প্রশ্ন সক্রিয় আছে
                </p>
              )}
            </div>
          </div>

          {/* Right Live 7-Day Activity Card */}
          <div className="lg:col-span-7">
            <div className="rounded-3xl border border-border bg-background p-5 sm:p-7 shadow-level-2 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
                <div className="space-y-0.5">
                  <h3 className="text-base sm:text-lg font-black text-foreground font-solaiman">
                    গত ৭ দিনের দৈনিক প্রশ্ন সংযোজন
                  </h3>
                  <p className="text-xs text-muted-foreground font-solaiman">
                    বাংলাদেশ সময় অনুযায়ী প্রতিদিনের ডাটাবেজ আপডেট
                  </p>
                </div>

                <span className="badge-xp font-solaiman inline-flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5" />
                  সক্রিয় ভাণ্ডার
                </span>
              </div>

              {/* Pure CSS 7-Day Bar Chart */}
              <div className="grid grid-cols-7 gap-2 sm:gap-3 pt-2 items-end h-44 sm:h-48">
                {dailyBreakdown.map((day, idx) => {
                  const isToday = idx === dailyBreakdown.length - 1;
                  const heightPercent =
                    day.count > 0
                      ? Math.max(14, Math.round((day.count / maxDailyCount) * 100))
                      : 6;

                  return (
                    <div
                      key={day.dateKey}
                      className="flex flex-col items-center justify-end h-full gap-2"
                    >
                      <span
                        className={cn(
                          "text-[11px] font-bold font-solaiman tabular-nums",
                          day.count > 0
                            ? isToday
                              ? "text-primary font-black"
                              : "text-foreground"
                            : "text-muted-foreground/60"
                        )}
                      >
                        {toBengaliDigits(day.count)}
                      </span>

                      <div className="w-full flex-1 flex items-end justify-center">
                        <div
                          style={{ height: `${heightPercent}%` }}
                          className={cn(
                            "w-full max-w-[38px] rounded-t-xl transition-all duration-300",
                            day.count === 0
                              ? "bg-border/70 rounded-xl"
                              : isToday
                              ? "bg-gradient-to-t from-primary to-primary-container shadow-xs shadow-primary/25"
                              : "bg-gradient-to-t from-primary/65 to-tertiary/75"
                          )}
                          title={`${day.dayLabelBn}: ${toBengaliDigits(day.count)}টি`}
                        />
                      </div>

                      <span
                        className={cn(
                          "text-[11px] font-bold font-solaiman",
                          isToday ? "text-primary" : "text-muted-foreground"
                        )}
                      >
                        {day.dayLabelBn}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Group & Subject Breakdown */}
              <div className="pt-4 border-t border-border space-y-3">
                {groupItems.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-muted-foreground font-solaiman">
                      ধরন অনুযায়ী:
                    </span>
                    {groupItems.map((item) => (
                      <span
                        key={item.label}
                        className="rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-bold text-foreground font-solaiman"
                      >
                        {item.label}:{" "}
                        <span className="text-primary">
                          {toBengaliDigits(item.count.toLocaleString("en-IN"))}
                        </span>
                      </span>
                    ))}
                  </div>
                )}

                {activity && activity.topSubjects.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-muted-foreground font-solaiman inline-flex items-center gap-1">
                      <BookOpen className="h-3.5 w-3.5 text-tertiary" />
                      সাম্প্রতিক বিষয়:
                    </span>
                    {activity.topSubjects.map((sub) => (
                      <span
                        key={sub.id}
                        className="badge-teal font-solaiman"
                      >
                        {sub.nameBn} ({toBengaliDigits(sub.count)})
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
