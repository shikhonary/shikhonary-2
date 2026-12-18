"use client";

import React from "react";
import {
  AlertTriangle,
  BarChart3,
  FolderKanban,
  Plus,
  Printer,
  ScanLine,
  Sparkles,
  Trash2,
  Zap,
} from "lucide-react";
import { toBengaliDigits } from "@workspace/utils";
import { Button } from "@workspace/ui/components/button";
import {
  KpiStatsSkeleton,
  CardGridSkeleton,
} from "@/components/skeletons/benchmark-skeletons";
import { OmrScanUploader } from "../omr-scan-uploader";
import { OmrReviewQueue, type OmrScanItem } from "../omr-review-queue";
import { OmrResultsMeritView } from "../omr-results-merit-view";
import {
  DesktopSessionRail,
  type OmrSessionSummaryItem,
} from "./desktop-session-rail";

export interface OmrSessionStatsSummary {
  total: number;
  verified: number;
  pending: number;
  avgScore: number;
  passRate: number;
}

interface DesktopOmrViewProps {
  verifierMode: "quick" | "session";
  onModeChange: (mode: "quick" | "session") => void;
  creditBalance?: number;
  sessions: OmrSessionSummaryItem[];
  loadingSessions: boolean;
  selectedSessionId: string | null;
  onSelectSession: (id: string) => void;
  activeSession: any;
  loadingDetail: boolean;
  activeScans: OmrScanItem[];
  sessionStats: OmrSessionStatsSummary;
  activeTab: "scan" | "review" | "results";
  onTabChange: (tab: "scan" | "review" | "results") => void;
  selectedScanId: string | null;
  onSelectScan: (scanId: string | null) => void;
  onOpenCreate: () => void;
  onOpenPrint: () => void;
  onDeleteSession: (id: string) => void;
  onRefreshActive: () => void;
  onOpenQuickResult: (
    sessionId: string,
    scanId: string,
    targetTab: "review" | "results"
  ) => void;
}

export const DesktopOmrView: React.FC<DesktopOmrViewProps> = ({
  verifierMode,
  onModeChange,
  creditBalance,
  sessions,
  loadingSessions,
  selectedSessionId,
  onSelectSession,
  activeSession,
  loadingDetail,
  activeScans,
  sessionStats,
  activeTab,
  onTabChange,
  selectedScanId,
  onSelectScan,
  onOpenCreate,
  onOpenPrint,
  onDeleteSession,
  onRefreshActive,
  onOpenQuickResult,
}) => {
  const pulseItems = [
    {
      label: "মোট স্ক্যান খাতা",
      value: `${toBengaliDigits(sessionStats.total)}টি`,
      detail: activeSession
        ? `${toBengaliDigits(activeSession.totalQuestions)}টি প্রশ্ন · ${toBengaliDigits(activeSession.columns)} কলাম`
        : "সক্রিয় সেশনের মোট খাতা",
      active: activeTab === "scan",
      highlight: false,
      onClick: () => onTabChange("scan"),
    },
    {
      label: "যাচাইকৃত খাতা",
      value: `${toBengaliDigits(sessionStats.verified)}টি`,
      detail: "স্বয়ংক্রিয় বা ম্যানুয়ালি নিশ্চিত",
      active: activeTab === "results",
      highlight: false,
      onClick: () => onTabChange("results"),
    },
    {
      label: "রিভিউ প্রয়োজন",
      value: `${toBengaliDigits(sessionStats.pending)}টি`,
      detail:
        sessionStats.pending > 0
          ? "অস্পষ্ট বৃত্ত বা রোল যাচাই বাকি"
          : "কোনো রিভিউ বাকি নেই",
      active: activeTab === "review",
      highlight: sessionStats.pending > 0,
      onClick: () => onTabChange("review"),
    },
    {
      label: "গড় নম্বর ও পাস",
      value: toBengaliDigits(sessionStats.avgScore),
      detail: `পাসের হার: ${toBengaliDigits(sessionStats.passRate)}%`,
      active: false,
      highlight: false,
      onClick: () => onTabChange("results"),
    },
  ];

  return (
    <div className="w-full space-y-6 pb-8 animate-in fade-in duration-200 font-solaiman">
      {/* Zone 1: Editorial Header */}
      <header className="flex items-end justify-between gap-6 print:hidden">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl lg:text-[28px] font-bold text-foreground tracking-normal leading-snug">
              OMR শিট ভেরিফায়ার
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              {creditBalance !== undefined
                ? `ব্যালেন্স: ${toBengaliDigits(creditBalance)} ক্রেডিট · প্রতি খাতা ০.২৫`
                : "প্রতি খাতা ০.২৫ ক্রেডিট"}
            </span>
          </div>
          <p className="text-sm text-muted-foreground font-body tracking-normal">
            CamScanner PDF, ছবি অথবা স্মার্ট ক্যামেরা দিয়ে OMR উত্তরপত্র স্ক্যান ও স্বয়ংক্রিয় মূল্যায়ন করুন
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={onOpenPrint}
            className="h-10 rounded-xl border-border bg-card hover:bg-muted/60 text-foreground font-bold text-sm px-4 cursor-pointer"
          >
            <Printer className="h-4 w-4 text-muted-foreground mr-2 shrink-0" />
            <span>ফাঁকা OMR প্রিন্ট</span>
          </Button>

          <Button
            type="button"
            onClick={onOpenCreate}
            className="h-10 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm px-4.5 cursor-pointer"
          >
            <Plus className="h-4 w-4 stroke-[2.5] mr-1.5 shrink-0" />
            <span>নতুন সেশন</span>
          </Button>
        </div>
      </header>

      {/* Zone 2: Mode Switcher + Interactive Pulse Bar */}
      <div className="space-y-4 print:hidden">
        <div
          role="tablist"
          aria-label="OMR ভেরিফায়ার মোড"
          className="inline-flex items-center gap-1 rounded-xl bg-muted/60 p-1 border border-border/60"
        >
          <button
            type="button"
            role="tab"
            aria-selected={verifierMode === "quick"}
            onClick={() => onModeChange("quick")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold tracking-normal transition-all cursor-pointer ${
              verifierMode === "quick"
                ? "bg-card text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Zap className="h-4 w-4 text-primary shrink-0" />
            <span>দ্রুত যাচাই (QR থেকে তাৎক্ষণিক)</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={verifierMode === "session"}
            onClick={() => onModeChange("session")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold tracking-normal transition-all cursor-pointer ${
              verifierMode === "session"
                ? "bg-card text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <FolderKanban className="h-4 w-4 text-primary shrink-0" />
            <span>সেশন ভিত্তিক (মেরিট ও রিভিউ)</span>
            {sessions.length > 0 && (
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground tabular-nums">
                {toBengaliDigits(sessions.length)}
              </span>
            )}
          </button>
        </div>

        {/* Interactive Unified 4-Col Pulse Bar (Session mode only when activeSession exists) */}
        {verifierMode === "session" && activeSession && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-px rounded-2xl border border-border/70 bg-border/60 overflow-hidden">
            {pulseItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className="group bg-card p-4 lg:px-5 text-left hover:bg-muted/30 transition-colors space-y-1 min-w-0 cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-muted-foreground tracking-normal truncate">
                    {item.label}
                  </p>
                  {item.active && (
                    <span className="h-2 w-2 rounded-full bg-primary shrink-0" />
                  )}
                </div>
                <p
                  className={`text-2xl lg:text-3xl font-bold tabular-nums leading-tight transition-colors ${
                    item.highlight
                      ? "text-amber-600 dark:text-amber-400"
                      : item.active
                      ? "text-primary"
                      : "text-foreground group-hover:text-primary"
                  }`}
                >
                  {item.value}
                </p>
                <p className="text-xs text-muted-foreground font-body tracking-normal truncate">
                  {item.detail}
                </p>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Zone 3: Quick Verify Canvas OR Master-Detail Evaluation Desk */}
      {verifierMode === "quick" ? (
        <OmrScanUploader
          quickVerify
          onScanComplete={(summary) => {
            onRefreshActive();
            if (summary.primarySessionId) {
              onSelectSession(summary.primarySessionId);
            }
          }}
          onOpenQuickResult={onOpenQuickResult}
        />
      ) : (
        <div className="grid grid-cols-12 gap-6">
          {/* Left 3 cols: Sticky Session Rail */}
          <div className="col-span-12 lg:col-span-3 min-w-0 print:hidden">
            <DesktopSessionRail
              sessions={sessions}
              selectedSessionId={selectedSessionId}
              loadingSessions={loadingSessions}
              onSelectSession={(id) => {
                onSelectSession(id);
                onSelectScan(null);
              }}
              onCreateSession={onOpenCreate}
            />
          </div>

          {/* Right 9 cols: Single Flat Evaluation Surface */}
          <div className="col-span-12 lg:col-span-9 min-w-0 print:col-span-12">
            {!selectedSessionId && !loadingSessions ? (
              <div className="rounded-2xl border border-border/70 bg-card p-10 text-center space-y-4">
                <div className="mx-auto h-12 w-12 rounded-2xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center">
                  <ScanLine className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-foreground tracking-normal">
                    OMR মূল্যায়ন শুরু করুন
                  </h2>
                  <p className="text-sm text-muted-foreground font-body max-w-md mx-auto leading-relaxed">
                    প্রশ্নপত্র, অনলাইন পরীক্ষা বা কাস্টম উত্তরপত্র দিয়ে একটি সেশন তৈরি করে খাতা স্ক্যান ও মেরিট লিস্ট তৈরি করুন।
                  </p>
                </div>
                <Button
                  type="button"
                  onClick={onOpenCreate}
                  className="h-10 px-5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm cursor-pointer"
                >
                  <Plus className="h-4 w-4 mr-1.5" />
                  প্রথম সেশন তৈরি করুন
                </Button>
              </div>
            ) : loadingDetail || !activeSession ? (
              <div className="space-y-4">
                <KpiStatsSkeleton count={4} />
                <CardGridSkeleton count={3} variant="paper" />
              </div>
            ) : (
              <section className="rounded-2xl border border-border/70 bg-card overflow-hidden divide-y divide-border/60 print:border-none print:rounded-none">
                {/* Band 1: Active Session Header + Delete */}
                <div className="px-5 py-3.5 bg-muted/15 flex items-center justify-between gap-4 print:hidden">
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-foreground tracking-normal truncate">
                      {activeSession.title}
                    </h2>
                    <p className="text-xs text-muted-foreground font-body">
                      {toBengaliDigits(activeSession.totalQuestions)}টি প্রশ্ন ·{" "}
                      {toBengaliDigits(activeSession.columns)} কলাম · পাস নম্বর{" "}
                      {toBengaliDigits(activeSession.passMarks)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteSession(activeSession.id)}
                    className="inline-flex items-center gap-1.5 h-8.5 px-3 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5 shrink-0" />
                    <span>সেশন ডিলিট</span>
                  </button>
                </div>

                {/* Band 2: Workspace Tabs */}
                <div className="px-5 py-3 flex items-center gap-2 print:hidden">
                  <button
                    type="button"
                    onClick={() => onTabChange("scan")}
                    className={`inline-flex items-center gap-2 h-9 px-3.5 rounded-xl text-xs font-bold tracking-normal transition-colors cursor-pointer ${
                      activeTab === "scan"
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                    }`}
                  >
                    <ScanLine className="h-4 w-4 shrink-0" />
                    <span>খাতা স্ক্যান / আপলোড</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onTabChange("review")}
                    className={`inline-flex items-center gap-2 h-9 px-3.5 rounded-xl text-xs font-bold tracking-normal transition-colors cursor-pointer ${
                      activeTab === "review"
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                    }`}
                  >
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>রিভিউ কিউ</span>
                    {sessionStats.pending > 0 && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
                          activeTab === "review"
                            ? "bg-primary-foreground/20 text-primary-foreground"
                            : "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                        }`}
                      >
                        {toBengaliDigits(sessionStats.pending)}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onTabChange("results")}
                    className={`inline-flex items-center gap-2 h-9 px-3.5 rounded-xl text-xs font-bold tracking-normal transition-colors cursor-pointer ${
                      activeTab === "results"
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
                    }`}
                  >
                    <BarChart3 className="h-4 w-4 shrink-0" />
                    <span>ফলাফল ও মেরিট লিস্ট</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
                        activeTab === "results"
                          ? "bg-primary-foreground/20 text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {toBengaliDigits(activeScans.length)}
                    </span>
                  </button>
                </div>

                {/* Band 3: Active Workspace Tool */}
                <div className="p-5 print:p-0">
                  {activeTab === "scan" && (
                    <OmrScanUploader
                      sessionId={activeSession.id}
                      onScanComplete={(summary) => {
                        onRefreshActive();
                        if (summary.failedPages > 0) {
                          onTabChange("review");
                        } else {
                          onTabChange("results");
                        }
                      }}
                    />
                  )}

                  {activeTab === "review" && (
                    <OmrReviewQueue
                      sessionId={activeSession.id}
                      hasRollNumber={activeSession.hasRollNumber}
                      hasSetCode={activeSession.hasSetCode}
                      scans={activeScans}
                      selectedScanId={selectedScanId}
                      onSelectScan={onSelectScan}
                      onUpdated={onRefreshActive}
                    />
                  )}

                  {activeTab === "results" && (
                    <OmrResultsMeritView
                      session={activeSession}
                      onInspectScan={(scanId) => {
                        onSelectScan(scanId);
                        onTabChange("review");
                      }}
                      onUpdated={onRefreshActive}
                    />
                  )}
                </div>
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
