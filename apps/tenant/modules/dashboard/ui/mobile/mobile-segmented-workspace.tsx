"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ChevronRight,
  FileText,
  GraduationCap,
  Globe,
  ScanLine,
  Plus,
} from "lucide-react";
import { toBengaliDigits } from "@/modules/subscription-plan/utils";
import type { TenantDashboardData } from "../shared/dashboard-types";
import {
  formatBengaliRelativeDate,
  getOnlineExamStatusMeta,
} from "../shared/dashboard-helpers";
import { CreditHealthCard } from "../shared/credit-health-card";
import { TeamMiniCard } from "../shared/team-mini-card";
import { AcademicAnalyticsPanel } from "../shared/academic-analytics-panel";
import { ClassDistributionList } from "../shared/class-distribution-list";
import { ActivityFeedList } from "../shared/activity-feed-list";

interface MobileSegmentedWorkspaceProps {
  data: TenantDashboardData;
}

type MobileTab = "PAPERS" | "ACTIVITY" | "STATS";

export const MobileSegmentedWorkspace: React.FC<
  MobileSegmentedWorkspaceProps
> = ({ data }) => {
  const [activeTab, setActiveTab] = useState<MobileTab>("PAPERS");

  return (
    <section className="space-y-4">
      {/* 3-Tab Segmented Switcher */}
      <div
        role="tablist"
        aria-label="ড্যাশবোর্ড সেকশন"
        className="grid grid-cols-3 gap-1 rounded-2xl bg-muted/70 p-1 border border-border/60"
      >
        {(
          [
            { key: "PAPERS", label: "প্রশ্নপত্র" },
            { key: "ACTIVITY", label: "কার্যক্রম" },
            { key: "STATS", label: "পরিসংখ্যান" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`min-h-[44px] rounded-xl text-sm font-bold font-solaiman tracking-normal transition-all cursor-pointer ${
              activeTab === tab.key
                ? "bg-card text-foreground shadow-2xs"
                : "text-muted-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Recent Papers */}
      {activeTab === "PAPERS" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-sm font-bold text-foreground font-solaiman tracking-normal">
              সাম্প্রতিক প্রশ্নপত্র ({toBengaliDigits(data.recentPapers.length)})
            </h2>
            <Link
              href="/question-papers"
              className="inline-flex items-center gap-0.5 text-xs font-bold text-primary font-solaiman tracking-normal"
            >
              <span>সব দেখুন</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          {data.recentPapers.length === 0 ? (
            <div className="rounded-2xl border border-border/70 bg-card p-6 text-center space-y-3">
              <div className="mx-auto h-11 w-11 rounded-2xl bg-muted text-muted-foreground flex items-center justify-center">
                <FileText className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-foreground font-solaiman tracking-normal">
                  কোনো প্রশ্নপত্র পাওয়া যায়নি
                </p>
                <p className="text-xs text-muted-foreground font-body tracking-normal leading-relaxed">
                  নিচের + বাটনে ট্যাপ করে আপনার প্রথম প্রশ্নপত্র তৈরি করুন।
                </p>
              </div>
              <Link
                href="/question-papers/create"
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] rounded-xl bg-primary text-primary-foreground px-4 text-sm font-bold font-solaiman tracking-normal"
              >
                <Plus className="h-4 w-4" />
                নতুন প্রশ্নপত্র তৈরি
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {data.recentPapers.map((paper) => {
                const isPublished = paper.status === "Published";
                const subjectSummary = paper.subjects
                  .map((s) => s.subjectName)
                  .join(", ");

                return (
                  <Link
                    key={paper.id}
                    href={`/question-papers/${paper.id}/builder`}
                    className="block rounded-2xl border border-border/70 bg-card p-4 space-y-2.5 active:scale-[0.99] transition-transform"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-primary/10 text-primary px-2.5 py-1 text-xs font-bold font-solaiman tracking-normal">
                        <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate max-w-[160px]">
                          {paper.className}
                        </span>
                      </span>

                      <span
                        className={`rounded-md px-2.5 py-1 text-xs font-semibold font-solaiman tracking-normal shrink-0 border ${
                          isPublished
                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25"
                            : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25"
                        }`}
                      >
                        {isPublished ? "প্রকাশিত" : "খসড়া"}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-[15px] font-bold text-foreground font-solaiman tracking-normal leading-snug line-clamp-2">
                        {paper.title || paper.examName}
                      </h3>
                      {subjectSummary && (
                        <p className="text-xs text-muted-foreground font-body tracking-normal truncate">
                          {subjectSummary}
                        </p>
                      )}
                    </div>

                    <div className="pt-2.5 border-t border-border/50 flex items-center justify-between gap-2 text-xs font-solaiman tracking-normal">
                      <span className="text-muted-foreground">
                        {toBengaliDigits(paper.questionCount)}টি প্রশ্ন · পূর্ণমান{" "}
                        {toBengaliDigits(paper.total)}
                      </span>
                      <span className="inline-flex items-center gap-1 font-bold text-primary shrink-0">
                        {isPublished ? "বিল্ডার" : "এডিট"}
                        <ChevronRight className="h-4 w-4" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Activity + Online Exams / OMR Quick List */}
      {activeTab === "ACTIVITY" && (
        <div className="space-y-4">
          {data.onlineExams.length > 0 && (
            <div className="rounded-2xl border border-border/70 bg-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-foreground font-solaiman tracking-normal inline-flex items-center gap-2">
                  <Globe className="h-4 w-4 text-emerald-500" />
                  সাম্প্রতিক অনলাইন পরীক্ষা
                </h3>
                <Link
                  href="/online-exam"
                  className="text-xs font-bold text-primary font-solaiman"
                >
                  সব দেখুন
                </Link>
              </div>
              <div className="divide-y divide-border/50">
                {data.onlineExams.slice(0, 3).map((exam) => {
                  const statusMeta = getOnlineExamStatusMeta(exam.status);
                  return (
                    <Link
                      key={exam.id}
                      href={`/online-exam/${exam.id}`}
                      className="py-3 first:pt-1 last:pb-0 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-foreground font-solaiman tracking-normal truncate">
                          {exam.title}
                        </p>
                        <p className="text-xs text-muted-foreground font-body tracking-normal">
                          {statusMeta.label} · {toBengaliDigits(exam.attemptCount)} জন অংশগ্রহণ
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {data.omrSessions.length > 0 && (
            <div className="rounded-2xl border border-border/70 bg-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-foreground font-solaiman tracking-normal inline-flex items-center gap-2">
                  <ScanLine className="h-4 w-4 text-indigo-500" />
                  সাম্প্রতিক OMR সেশন
                </h3>
                <Link
                  href="/omr-verifier"
                  className="text-xs font-bold text-primary font-solaiman"
                >
                  খুলুন
                </Link>
              </div>
              <div className="divide-y divide-border/50">
                {data.omrSessions.slice(0, 3).map((session) => (
                  <Link
                    key={session.id}
                    href="/omr-verifier"
                    className="py-3 first:pt-1 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-foreground font-solaiman tracking-normal truncate">
                        {session.title}
                      </p>
                      <p className="text-xs text-muted-foreground font-body tracking-normal">
                        {toBengaliDigits(session.scanCount)}টি খাতা স্ক্যান ·{" "}
                        {formatBengaliRelativeDate(session.updatedAt)}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                  </Link>
                ))}
              </div>
            </div>
          )}

          <ActivityFeedList history={data.recentHistory} />
        </div>
      )}

      {/* Tab 3: Stats & Plan */}
      {activeTab === "STATS" && (
        <div className="space-y-4">
          <AcademicAnalyticsPanel
            metrics={data.metrics}
            monthlyTrend={data.monthlyPaperTrend}
          />
          <CreditHealthCard
            creditBalance={data.metrics.creditBalance}
            lifetimeCreditsSpent={data.metrics.lifetimeCreditsSpent}
            subscription={data.subscription}
          />
          <TeamMiniCard memberCount={data.metrics.teamMemberCount} />
          <ClassDistributionList data={data.classDistribution} />
        </div>
      )}
    </section>
  );
};
