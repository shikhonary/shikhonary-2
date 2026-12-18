"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  FileText,
  Globe,
  ScanLine,
  ChevronRight,
  Plus,
  GraduationCap,
  Clock,
  Users,
  Search,
  X,
} from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { toBengaliDigits } from "@/modules/subscription-plan/utils";
import type {
  DashboardOmrSession,
  DashboardOnlineExam,
  DashboardRecentPaper,
} from "../shared/dashboard-types";
import {
  formatBengaliRelativeDate,
  getOnlineExamStatusMeta,
} from "../shared/dashboard-helpers";

interface DesktopOperationalLedgerProps {
  recentPapers: DashboardRecentPaper[];
  onlineExams: DashboardOnlineExam[];
  omrSessions: DashboardOmrSession[];
}

type LedgerTab = "PAPERS" | "ONLINE_EXAMS" | "OMR";
type PaperFilter = "ALL" | "DRAFT" | "PUBLISHED";

export const DesktopOperationalLedger: React.FC<
  DesktopOperationalLedgerProps
> = ({ recentPapers, onlineExams, omrSessions }) => {
  const [activeTab, setActiveTab] = useState<LedgerTab>("PAPERS");
  const [paperFilter, setPaperFilter] = useState<PaperFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const draftCount = recentPapers.filter((p) => p.status !== "Published").length;
  const publishedCount = recentPapers.filter(
    (p) => p.status === "Published"
  ).length;

  const filteredPapers = recentPapers.filter((paper) => {
    if (paperFilter === "DRAFT" && paper.status === "Published") return false;
    if (paperFilter === "PUBLISHED" && paper.status !== "Published") return false;
    if (!normalizedQuery) return true;
    const haystack = [
      paper.title,
      paper.examName,
      paper.className,
      ...paper.subjects.map((s) => s.subjectName),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  const filteredOnlineExams = onlineExams.filter((exam) => {
    if (!normalizedQuery) return true;
    const haystack = [exam.title, exam.className ?? "", exam.examCode]
      .join(" ")
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  const filteredOmrSessions = omrSessions.filter((session) => {
    if (!normalizedQuery) return true;
    return session.title.toLowerCase().includes(normalizedQuery);
  });

  const viewAllHref =
    activeTab === "PAPERS"
      ? "/question-papers"
      : activeTab === "ONLINE_EXAMS"
      ? "/online-exam"
      : "/omr-verifier";

  return (
    <section className="rounded-2xl border border-border/70 bg-card overflow-hidden">
      {/* Top Ledger Bar: Segmented Module Tabs + View All */}
      <div className="px-5 py-4 border-b border-border/60 flex items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="অপারেশনাল ওয়ার্কস্পেস"
          className="inline-flex items-center gap-1 rounded-xl bg-muted/60 p-1 border border-border/50"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "PAPERS"}
            onClick={() => setActiveTab("PAPERS")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-bold font-solaiman tracking-normal transition-all cursor-pointer ${
              activeTab === "PAPERS"
                ? "bg-card text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <FileText className="h-4 w-4 text-primary" />
            <span>প্রশ্নপত্র</span>
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground tabular-nums">
              {toBengaliDigits(recentPapers.length)}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "ONLINE_EXAMS"}
            onClick={() => setActiveTab("ONLINE_EXAMS")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-bold font-solaiman tracking-normal transition-all cursor-pointer ${
              activeTab === "ONLINE_EXAMS"
                ? "bg-card text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Globe className="h-4 w-4 text-emerald-500" />
            <span>অনলাইন পরীক্ষা</span>
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground tabular-nums">
              {toBengaliDigits(onlineExams.length)}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "OMR"}
            onClick={() => setActiveTab("OMR")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-bold font-solaiman tracking-normal transition-all cursor-pointer ${
              activeTab === "OMR"
                ? "bg-card text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <ScanLine className="h-4 w-4 text-indigo-500" />
            <span>OMR সেশন</span>
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground tabular-nums">
              {toBengaliDigits(omrSessions.length)}
            </span>
          </button>
        </div>

        <Link
          href={viewAllHref}
          className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline font-solaiman tracking-normal shrink-0"
        >
          <span>সব দেখুন</span>
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Sub-filter & Inline Search Bar */}
      <div className="px-5 py-2.5 bg-muted/20 border-b border-border/50 flex items-center justify-between gap-3">
        {activeTab === "PAPERS" ? (
          <div className="flex items-center gap-1.5">
            {(
              [
                { key: "ALL", label: `সকল (${toBengaliDigits(recentPapers.length)})` },
                { key: "DRAFT", label: `খসড়া (${toBengaliDigits(draftCount)})` },
                {
                  key: "PUBLISHED",
                  label: `প্রকাশিত (${toBengaliDigits(publishedCount)})`,
                },
              ] as const
            ).map((filter) => (
              <button
                key={filter.key}
                type="button"
                onClick={() => setPaperFilter(filter.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold font-solaiman tracking-normal transition-colors cursor-pointer ${
                  paperFilter === filter.key
                    ? "bg-primary/12 text-primary border border-primary/25"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/60 border border-transparent"
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        ) : (
          <span className="text-xs text-muted-foreground font-body tracking-normal">
            সর্বশেষ আপডেট অনুযায়ী সাজানো
          </span>
        )}

        <div className="relative w-52 lg:w-60 shrink-0">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="দ্রুত খুঁজুন..."
            aria-label="তালিকায় খুঁজুন"
            className="h-8 w-full rounded-lg border border-border/70 bg-background pl-8 pr-7 text-xs text-foreground placeholder:text-muted-foreground font-solaiman tracking-normal focus:outline-none focus:border-primary/50 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              aria-label="খোঁজা মুছুন"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Tab Panel 1: Question Papers Ledger */}
      {activeTab === "PAPERS" && (
        <div>
          {filteredPapers.length === 0 ? (
            <div className="py-14 px-6 text-center space-y-3">
              <div className="mx-auto h-12 w-12 rounded-2xl bg-muted/70 text-muted-foreground flex items-center justify-center">
                <FileText className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <p className="text-base font-bold text-foreground font-solaiman tracking-normal">
                  {paperFilter === "ALL"
                    ? "এখনো কোনো প্রশ্নপত্র তৈরি হয়নি"
                    : paperFilter === "DRAFT"
                    ? "কোনো চলমান খসড়া নেই"
                    : "কোনো প্রকাশিত প্রশ্নপত্র নেই"}
                </p>
                <p className="text-sm text-muted-foreground font-body tracking-normal max-w-sm mx-auto leading-relaxed">
                  নতুন প্রশ্নপত্র তৈরি করে বিষয়ভিত্তিক প্রশ্ন ও নম্বর বণ্টন সাজিয়ে নিন।
                </p>
              </div>
              <Button
                asChild
                className="h-10 rounded-xl bg-primary text-primary-foreground text-sm font-bold font-solaiman tracking-normal px-4 cursor-pointer"
              >
                <Link href="/question-papers/create" className="inline-flex items-center gap-1.5">
                  <Plus className="h-4 w-4" />
                  নতুন প্রশ্নপত্র তৈরি
                </Link>
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-border/50">
              {filteredPapers.map((paper) => {
                const isPublished = paper.status === "Published";
                const subjectSummary = paper.subjects
                  .map((s) => s.subjectName)
                  .join(", ");

                return (
                  <li
                    key={paper.id}
                    className="group px-5 py-4 hover:bg-muted/25 transition-colors flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                            isPublished ? "bg-emerald-500" : "bg-amber-500"
                          }`}
                          title={isPublished ? "প্রকাশিত" : "খসড়া"}
                        />
                        <Link
                          href={`/question-papers/${paper.id}/builder`}
                          className="text-[15px] font-bold text-foreground group-hover:text-primary font-solaiman tracking-normal leading-snug truncate transition-colors"
                        >
                          {paper.title || paper.examName}
                        </Link>
                        <span
                          className={`rounded-md px-2 py-0.5 text-xs font-semibold font-solaiman tracking-normal shrink-0 border ${
                            isPublished
                              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25"
                              : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25"
                          }`}
                        >
                          {isPublished ? "প্রকাশিত" : "খসড়া"}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground font-body tracking-normal pl-5">
                        <span className="inline-flex items-center gap-1 font-medium text-foreground/85">
                          <GraduationCap className="h-3.5 w-3.5 text-primary" />
                          {paper.className}
                        </span>
                        {subjectSummary && (
                          <>
                            <span className="text-border">•</span>
                            <span className="truncate max-w-xs">
                              {subjectSummary}
                            </span>
                          </>
                        )}
                        <span className="text-border">•</span>
                        <span>
                          {toBengaliDigits(paper.questionCount)}টি প্রশ্ন · পূর্ণমান{" "}
                          {toBengaliDigits(paper.total)}
                        </span>
                        <span className="text-border">•</span>
                        <span>{formatBengaliRelativeDate(paper.updatedAt)}</span>
                      </div>
                    </div>

                    <Link
                      href={`/question-papers/${paper.id}/builder`}
                      className="inline-flex items-center gap-1.5 min-h-[38px] rounded-xl border border-border bg-background hover:bg-primary/10 hover:text-primary hover:border-primary/30 px-3.5 text-xs font-bold text-foreground font-solaiman tracking-normal shrink-0 transition-colors"
                    >
                      <span>{isPublished ? "বিল্ডার খুলুন" : "এডিট করুন"}</span>
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* Tab Panel 2: Online Exams Ledger */}
      {activeTab === "ONLINE_EXAMS" && (
        <div>
          {filteredOnlineExams.length === 0 ? (
            <div className="py-14 px-6 text-center space-y-3">
              <div className="mx-auto h-12 w-12 rounded-2xl bg-muted/70 text-muted-foreground flex items-center justify-center">
                <Globe className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <p className="text-base font-bold text-foreground font-solaiman tracking-normal">
                  কোনো অনলাইন পরীক্ষা তৈরি করা হয়নি
                </p>
                <p className="text-sm text-muted-foreground font-body tracking-normal max-w-sm mx-auto leading-relaxed">
                  শিক্ষার্থীদের জন্য সময়নির্ধারিত অনলাইন MCQ পরীক্ষা ও তাৎক্ষণিক ফলাফল চালু করুন।
                </p>
              </div>
              <Button
                asChild
                className="h-10 rounded-xl bg-primary text-primary-foreground text-sm font-bold font-solaiman tracking-normal px-4 cursor-pointer"
              >
                <Link href="/online-exam/create" className="inline-flex items-center gap-1.5">
                  <Plus className="h-4 w-4" />
                  নতুন অনলাইন পরীক্ষা
                </Link>
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-border/50">
              {filteredOnlineExams.map((exam) => {
                const statusMeta = getOnlineExamStatusMeta(exam.status);
                const statusClass =
                  statusMeta.tone === "live"
                    ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border-emerald-500/25"
                    : statusMeta.tone === "scheduled"
                    ? "bg-sky-500/12 text-sky-700 dark:text-sky-400 border-sky-500/25"
                    : statusMeta.tone === "ended"
                    ? "bg-muted text-muted-foreground border-border"
                    : "bg-amber-500/12 text-amber-700 dark:text-amber-400 border-amber-500/25";

                return (
                  <li
                    key={exam.id}
                    className="group px-5 py-4 hover:bg-muted/25 transition-colors flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Link
                          href={`/online-exam/${exam.id}`}
                          className="text-[15px] font-bold text-foreground group-hover:text-primary font-solaiman tracking-normal leading-snug truncate transition-colors"
                        >
                          {exam.title}
                        </Link>
                        <span
                          className={`rounded-md px-2 py-0.5 text-xs font-semibold font-solaiman tracking-normal shrink-0 border ${statusClass}`}
                        >
                          {statusMeta.label}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground font-body tracking-normal">
                        {exam.className && (
                          <>
                            <span className="font-medium text-foreground/85">
                              {exam.className}
                            </span>
                            <span className="text-border">•</span>
                          </>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {toBengaliDigits(exam.durationMinutes)} মিনিট
                        </span>
                        <span className="text-border">•</span>
                        <span>{toBengaliDigits(exam.questionCount)}টি প্রশ্ন</span>
                        <span className="text-border">•</span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" />
                          {toBengaliDigits(exam.attemptCount)} জন অংশগ্রহণ
                        </span>
                      </div>
                    </div>

                    <Link
                      href={`/online-exam/${exam.id}`}
                      className="inline-flex items-center gap-1.5 min-h-[38px] rounded-xl border border-border bg-background hover:bg-primary/10 hover:text-primary hover:border-primary/30 px-3.5 text-xs font-bold text-foreground font-solaiman tracking-normal shrink-0 transition-colors"
                    >
                      <span>বিস্তারিত</span>
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* Tab Panel 3: OMR Sessions Ledger */}
      {activeTab === "OMR" && (
        <div>
          {filteredOmrSessions.length === 0 ? (
            <div className="py-14 px-6 text-center space-y-3">
              <div className="mx-auto h-12 w-12 rounded-2xl bg-muted/70 text-muted-foreground flex items-center justify-center">
                <ScanLine className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <p className="text-base font-bold text-foreground font-solaiman tracking-normal">
                  কোনো OMR মূল্যায়ন সেশন নেই
                </p>
                <p className="text-sm text-muted-foreground font-body tracking-normal max-w-sm mx-auto leading-relaxed">
                  ক্যামেরা বা স্ক্যানার দিয়ে উত্তরপত্র যাচাই করে স্বয়ংক্রিয় মেরিট লিস্ট তৈরি করুন।
                </p>
              </div>
              <Button
                asChild
                className="h-10 rounded-xl bg-primary text-primary-foreground text-sm font-bold font-solaiman tracking-normal px-4 cursor-pointer"
              >
                <Link href="/omr-verifier" className="inline-flex items-center gap-1.5">
                  <ScanLine className="h-4 w-4" />
                  OMR ভেরিফায়ার খুলুন
                </Link>
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-border/50">
              {filteredOmrSessions.map((session) => (
                <li
                  key={session.id}
                  className="group px-5 py-4 hover:bg-muted/25 transition-colors flex items-center justify-between gap-4"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <Link
                      href="/omr-verifier"
                      className="text-[15px] font-bold text-foreground group-hover:text-primary font-solaiman tracking-normal leading-snug truncate block transition-colors"
                    >
                      {session.title}
                    </Link>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground font-body tracking-normal">
                      <span>{toBengaliDigits(session.totalQuestions)}টি প্রশ্ন</span>
                      <span className="text-border">•</span>
                      <span>
                        স্ক্যানকৃত খাতা:{" "}
                        <strong className="text-foreground">
                          {toBengaliDigits(session.scanCount)}
                        </strong>
                      </span>
                      <span className="text-border">•</span>
                      <span>{formatBengaliRelativeDate(session.updatedAt)}</span>
                    </div>
                  </div>

                  <Link
                    href="/omr-verifier"
                    className="inline-flex items-center gap-1.5 min-h-[38px] rounded-xl border border-border bg-background hover:bg-primary/10 hover:text-primary hover:border-primary/30 px-3.5 text-xs font-bold text-foreground font-solaiman tracking-normal shrink-0 transition-colors"
                  >
                    <span>খুলুন</span>
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
};
