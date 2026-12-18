"use client";

import React from "react";
import {
  AlertTriangle,
  BarChart3,
  FolderKanban,
  Plus,
  Printer,
  ScanLine,
  Trash2,
  Zap,
} from "lucide-react";
import { toBengaliDigits } from "@workspace/utils";
import { Button } from "@workspace/ui/components/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";
import {
  KpiStatsSkeleton,
  CardGridSkeleton,
} from "@/components/skeletons/benchmark-skeletons";
import { OmrScanUploader } from "../omr-scan-uploader";
import { OmrReviewQueue, type OmrScanItem } from "../omr-review-queue";
import { OmrResultsMeritView } from "../omr-results-merit-view";
import type { OmrSessionSummaryItem } from "../desktop/desktop-session-rail";
import type { OmrSessionStatsSummary } from "../desktop/desktop-omr-view";
import { MobileOmrPulseGrid } from "./mobile-omr-pulse-grid";

interface MobileOmrViewProps {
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

export const MobileOmrView: React.FC<MobileOmrViewProps> = ({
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
  return (
    <div className="w-full space-y-4 pb-4 animate-in fade-in duration-200 font-solaiman">
      {/* 1. Compact Header */}
      <header className="flex items-center justify-between gap-2 print:hidden">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-foreground tracking-normal leading-snug truncate">
            OMR ভেরিফায়ার
          </h1>
          <p className="text-xs text-muted-foreground font-body tracking-normal truncate">
            {creditBalance !== undefined
              ? `ব্যালেন্স: ${toBengaliDigits(creditBalance)} · ০.২৫/খাতা`
              : "প্রতি খাতা ০.২৫ ক্রেডিট"}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenPrint}
            className="h-9.5 w-9.5 rounded-xl border border-border/70 bg-card text-foreground inline-flex items-center justify-center active:bg-muted cursor-pointer shrink-0"
            title="ফাঁকা OMR প্রিন্ট"
            aria-label="ফাঁকা OMR প্রিন্ট"
          >
            <Printer className="h-4 w-4 text-muted-foreground" />
          </button>

          <button
            type="button"
            onClick={onOpenCreate}
            className="h-9.5 px-3 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer shrink-0"
          >
            <Plus className="h-4 w-4 stroke-[2.5] shrink-0" />
            <span>নতুন সেশন</span>
          </button>
        </div>
      </header>

      {/* 2. 2-Tab Mode Switcher */}
      <div
        role="tablist"
        aria-label="OMR ভেরিফায়ার মোড"
        className="grid grid-cols-2 gap-1 rounded-2xl bg-muted/70 p-1 border border-border/60 print:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={verifierMode === "quick"}
          onClick={() => onModeChange("quick")}
          className={`min-h-[40px] rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            verifierMode === "quick"
              ? "bg-card text-foreground shadow-2xs"
              : "text-muted-foreground"
          }`}
        >
          <Zap className="h-3.5 w-3.5 text-primary shrink-0" />
          <span>দ্রুত যাচাই (QR)</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={verifierMode === "session"}
          onClick={() => onModeChange("session")}
          className={`min-h-[40px] rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            verifierMode === "session"
              ? "bg-card text-foreground shadow-2xs"
              : "text-muted-foreground"
          }`}
        >
          <FolderKanban className="h-3.5 w-3.5 text-primary shrink-0" />
          <span>সেশন ({toBengaliDigits(sessions.length)})</span>
        </button>
      </div>

      {/* 3. Quick QR Mode OR Session Mode */}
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
        <div className="space-y-4">
          {/* Compact 1-Row Session Picker + Delete Icon */}
          <div className="flex items-center gap-2 print:hidden">
            {loadingSessions ? (
              <div className="h-10 flex-1 rounded-xl bg-muted animate-pulse" />
            ) : sessions.length === 0 ? (
              <div className="flex-1 h-10 px-3 rounded-xl border border-border/70 bg-card flex items-center text-xs text-muted-foreground">
                কোনো মূল্যায়ন সেশন নেই
              </div>
            ) : (
              <div className="flex-1 min-w-0">
                <Select
                  value={selectedSessionId || ""}
                  onValueChange={(val) => {
                    onSelectSession(val);
                    onSelectScan(null);
                  }}
                >
                  <SelectTrigger className="h-10 w-full rounded-xl border-border/70 bg-card text-xs font-semibold font-solaiman">
                    <SelectValue placeholder="সেশন নির্বাচন করুন" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-border bg-popover font-solaiman">
                    {sessions.map((s) => (
                      <SelectItem key={s.id} value={s.id} className="text-xs">
                        {s.title} ({toBengaliDigits(s.scanCount)}টি
                        {s.isQuickAuto ? " · অটো" : ""})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {activeSession && (
              <button
                type="button"
                onClick={() => onDeleteSession(activeSession.id)}
                className="h-10 w-10 rounded-xl border border-rose-500/25 bg-rose-500/8 text-rose-600 dark:text-rose-400 inline-flex items-center justify-center shrink-0 active:bg-rose-500/15 cursor-pointer"
                title="সেশন ডিলিট"
                aria-label="সেশন ডিলিট"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>

          {!selectedSessionId && !loadingSessions ? (
            <div className="rounded-2xl border border-border/70 bg-card p-7 text-center space-y-3">
              <div className="mx-auto h-11 w-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                <ScanLine className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h2 className="text-sm font-bold text-foreground">
                  OMR মূল্যায়ন শুরু করুন
                </h2>
                <p className="text-xs text-muted-foreground font-body leading-relaxed">
                  নতুন সেশন তৈরি করে ক্যামেরা বা PDF দিয়ে খাতা যাচাই করুন।
                </p>
              </div>
              <Button
                type="button"
                onClick={onOpenCreate}
                className="h-10 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-bold cursor-pointer"
              >
                <Plus className="h-4 w-4 mr-1" />
                প্রথম সেশন তৈরি করুন
              </Button>
            </div>
          ) : loadingDetail || !activeSession ? (
            <div className="space-y-3">
              <KpiStatsSkeleton count={4} />
              <CardGridSkeleton count={2} variant="paper" />
            </div>
          ) : (
            <>
              {/* Compact Unified 2x2 Interactive Stat Grid */}
              <MobileOmrPulseGrid
                stats={sessionStats}
                onSelectTab={onTabChange}
              />

              {/* Sticky 3-Tab Switcher */}
              <div className="sticky top-[72px] z-20 grid grid-cols-3 gap-1 rounded-2xl bg-card/95 backdrop-blur-md p-1 border border-border/70 shadow-2xs print:hidden">
                <button
                  type="button"
                  onClick={() => onTabChange("scan")}
                  className={`min-h-[38px] rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                    activeTab === "scan"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  <ScanLine className="h-3.5 w-3.5 shrink-0" />
                  <span>স্ক্যান</span>
                </button>

                <button
                  type="button"
                  onClick={() => onTabChange("review")}
                  className={`min-h-[38px] rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                    activeTab === "review"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>রিভিউ</span>
                  {sessionStats.pending > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[11px] leading-none tabular-nums ${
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
                  className={`min-h-[38px] rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                    activeTab === "results"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  <BarChart3 className="h-3.5 w-3.5 shrink-0" />
                  <span>ফলাফল</span>
                </button>
              </div>

              {/* Active Tool */}
              <div>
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
            </>
          )}
        </div>
      )}
    </div>
  );
};
