"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Award,
  BarChart3,
  CheckCircle2,
  FileCheck2,
  FolderKanban,
  Loader2,
  Plus,
  Printer,
  ScanLine,
  Sparkles,
  Trash2,
  Zap,
} from "lucide-react";
import { toBengaliDigits } from "@workspace/utils";
import { trpc } from "@/trpc/client";
import { toast } from "@workspace/ui/components/sonner";
import { cn } from "@workspace/ui/lib/utils";
import { Button } from "@workspace/ui/components/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";
import { CreateOmrSessionDialog } from "./create-omr-session-dialog";
import { StandaloneOmrPrintDialog } from "./standalone-omr-print-dialog";
import { OmrScanUploader } from "./omr-scan-uploader";
import { OmrReviewQueue, type OmrScanItem } from "./omr-review-queue";
import { OmrResultsMeritView } from "./omr-results-merit-view";

export const OmrVerifierView: React.FC = () => {
  const queryClient = useQueryClient();
  const [verifierMode, setVerifierMode] = useState<"quick" | "session">("quick");
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"scan" | "review" | "results">("scan");
  const [selectedScanId, setSelectedScanId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);

  const { data: subData } = useQuery({
    ...trpc.subscription.getMySubscription.queryOptions(),
    retry: false,
  });

  const { data: sessionsData, isLoading: loadingSessions } = useQuery(
    trpc.omr.listSessions.queryOptions({ page: 1, limit: 30 }),
  );

  const sessions = sessionsData?.items ?? [];

  useEffect(() => {
    if (!selectedSessionId && sessions.length > 0) {
      setSelectedSessionId(sessions[0]!.id);
    }
  }, [sessions, selectedSessionId]);

  const { data: activeSession, isLoading: loadingDetail } = useQuery({
    ...trpc.omr.getSessionById.queryOptions({ id: selectedSessionId || "" }),
    enabled: Boolean(selectedSessionId),
  });

  const deleteSessionMutation = useMutation(
    trpc.omr.deleteSession.mutationOptions({
      onSuccess: () => {
        toast.success("সেশনটি মুছে ফেলা হয়েছে।");
        setSelectedSessionId(null);
        queryClient.invalidateQueries({ queryKey: [["omr"]] });
      },
      onError: (err) => toast.error(err.message),
    }),
  );

  const refreshActive = () => {
    queryClient.invalidateQueries({ queryKey: [["omr"]] });
    queryClient.invalidateQueries({ queryKey: [["subscription"]] });
  };

  const omrQuota = subData?.quotas?.omrSheets;
  const activeScans = (activeSession?.scans || []) as OmrScanItem[];
  const pendingReviewCount = activeScans.filter((s) => s.status !== "VERIFIED").length;
  const verifiedCount = activeScans.filter((s) => s.status === "VERIFIED").length;

  const sessionStats = useMemo(() => {
    const valid = activeScans.filter((s) => s.status !== "FAILED");
    const avgScore =
      valid.length > 0
        ? Math.round((valid.reduce((acc, s) => acc + s.score, 0) / valid.length) * 100) / 100
        : 0;
    const passCount = activeSession
      ? valid.filter((s) => s.score >= activeSession.passMarks).length
      : 0;
    const passRate = valid.length > 0 ? Math.round((passCount / valid.length) * 100) : 0;
    return {
      total: activeScans.length,
      verified: verifiedCount,
      pending: pendingReviewCount,
      avgScore,
      passRate,
    };
  }, [activeScans, verifiedCount, pendingReviewCount, activeSession]);

  const kpiCards = [
    {
      title: "মোট স্ক্যান খাতা",
      value: `${toBengaliDigits(sessionStats.total)}টি`,
      subtitle: activeSession
        ? `${toBengaliDigits(activeSession.totalQuestions)}টি প্রশ্ন • ${toBengaliDigits(activeSession.columns)} কলাম`
        : "সক্রিয় সেশনের মোট খাতা",
      icon: FileCheck2,
      iconColor: "text-indigo-600 dark:text-indigo-400",
      iconBg: "bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-800/40",
    },
    {
      title: "যাচাইকৃত খাতা",
      value: `${toBengaliDigits(sessionStats.verified)}টি`,
      subtitle: "স্বয়ংক্রিয় বা ম্যানুয়ালি নিশ্চিত",
      icon: CheckCircle2,
      iconColor: "text-emerald-600 dark:text-emerald-400",
      iconBg: "bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-800/40",
    },
    {
      title: "রিভিউ প্রয়োজন",
      value: `${toBengaliDigits(sessionStats.pending)}টি`,
      subtitle: "অস্পষ্ট বৃত্ত বা রোল যাচাই বাকি",
      icon: AlertTriangle,
      iconColor: "text-amber-600 dark:text-amber-400",
      iconBg: "bg-amber-50 dark:bg-amber-950/40 border border-amber-100 dark:border-amber-800/40",
    },
    {
      title: "গড় নম্বর ও পাস",
      value: `${toBengaliDigits(sessionStats.avgScore)}`,
      subtitle: `পাসের হার: ${toBengaliDigits(sessionStats.passRate)}%`,
      icon: Award,
      iconColor: "text-teal-600 dark:text-teal-400",
      iconBg: "bg-teal-50 dark:bg-teal-950/40 border border-teal-100 dark:border-teal-800/40",
    },
  ];

  return (
    <div className="w-full space-y-6 sm:space-y-8 pb-10">
      {/* ── Page Header (Matching QuestionPaperPageHeader) ── */}
      <header className="w-full min-w-0 flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-2 border-b border-border/50 print:hidden">
        <div className="flex items-center gap-3.5 min-w-0 max-w-full">
          <div className="shrink-0 w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-indigo-50 dark:bg-primary/10 border border-indigo-100/80 dark:border-primary/20 flex items-center justify-center text-indigo-600 dark:text-primary shadow-xs">
            <ScanLine className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.8]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold font-headline tracking-normal text-foreground leading-none">
                ওএমআর শিট ভেরিফায়ার
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40 shrink-0 font-headline">
                <Sparkles className="w-3 h-3 text-emerald-500" />
                {omrQuota ? (
                  <span>
                    কোটা: {toBengaliDigits(omrQuota.used)} / {toBengaliDigits(omrQuota.limit)} {omrQuota.unit}
                  </span>
                ) : (
                  <span>স্মার্ট ভিশন ইঞ্জিন</span>
                )}
              </span>
            </div>
            <p className="mt-1.5 text-xs sm:text-[13px] text-muted-foreground font-body line-clamp-2 sm:line-clamp-1 max-w-2xl">
              CamScanner PDF/ছবি বা সরাসরি স্মার্ট ক্যামেরা দিয়ে ওএমআর উত্তরপত্র স্ক্যান ও স্বয়ংক্রিয় মূল্যায়ন করুন
            </p>
          </div>
        </div>

        <div
          className={cn(
            "gap-2 sm:gap-3 shrink-0 w-full md:w-auto",
            verifierMode === "session" && activeSession
              ? "grid grid-cols-2 sm:flex sm:items-center"
              : "flex items-center",
          )}
        >
          {verifierMode === "session" && activeSession && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setPrintOpen(true)}
              className="h-10 sm:h-11 px-3 sm:px-4 rounded-xl sm:rounded-2xl border-border bg-card hover:bg-muted text-xs sm:text-sm font-bold font-headline text-foreground cursor-pointer flex items-center justify-center gap-1.5 sm:gap-2 min-w-0"
            >
              <Printer className="w-4 h-4 text-muted-foreground shrink-0" />
              <span className="truncate">ফাঁকা ওএমআর প্রিন্ট</span>
            </Button>
          )}
          <Button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="group relative h-10 sm:h-11 px-3.5 sm:px-5 rounded-xl sm:rounded-2xl bg-primary hover:bg-primary/95 text-primary-foreground font-bold text-xs sm:text-sm shadow-md shadow-primary/25 transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 sm:gap-2 font-headline flex-1 sm:flex-none min-w-0"
          >
            <Plus className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:rotate-90" />
            <span className="truncate">নতুন মূল্যায়ন সেশন</span>
          </Button>
        </div>
      </header>

      {/* ── Mode Switcher: Quick QR Verify vs Session Workspace ── */}
      <div className="grid grid-cols-2 sm:inline-flex items-center gap-1.5 p-1 rounded-2xl bg-card border border-slate-200/80 dark:border-white/[0.06] shadow-2xs print:hidden">
        <button
          type="button"
          onClick={() => setVerifierMode("quick")}
          className={cn(
            "px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold font-headline transition-all cursor-pointer flex items-center justify-center gap-1.5 sm:gap-2",
            verifierMode === "quick"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/50",
          )}
        >
          <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span className="truncate">
            <span className="sm:hidden">দ্রুত যাচাই (QR)</span>
            <span className="hidden sm:inline">দ্রুত যাচাই (QR থেকে তাৎক্ষণিক)</span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => setVerifierMode("session")}
          className={cn(
            "px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold font-headline transition-all cursor-pointer flex items-center justify-center gap-1.5 sm:gap-2",
            verifierMode === "session"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/50",
          )}
        >
          <FolderKanban className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span className="truncate">
            <span className="sm:hidden">মূল্যায়ন সেশন</span>
            <span className="hidden sm:inline">সেশন ভিত্তিক (মেরিট ও রিভিউ)</span>
          </span>
          {sessions.length > 0 && (
            <span
              className={cn(
                "px-1.5 py-0.5 rounded-full text-[10px] font-solaiman shrink-0",
                verifierMode === "session"
                  ? "bg-primary-foreground/20 text-inherit"
                  : "bg-muted text-muted-foreground",
              )}
            >
              {toBengaliDigits(sessions.length)}
            </span>
          )}
        </button>
      </div>

      {verifierMode === "quick" ? (
        <OmrScanUploader
          quickVerify
          onScanComplete={(summary) => {
            refreshActive();
            if (summary.primarySessionId) {
              setSelectedSessionId(summary.primarySessionId);
            }
          }}
          onOpenQuickResult={(sessionId, scanId, targetTab) => {
            setSelectedSessionId(sessionId);
            setSelectedScanId(scanId);
            setActiveTab(targetTab);
            setVerifierMode("session");
          }}
        />
      ) : (
        <>
          {/* ── KPI Stats Cards (Matching QuestionPaperStatsCards) ── */}
      {activeSession && (
        <section aria-label="ওএমআর পরিসংখ্যান" className="print:hidden">
          <div className="grid grid-cols-2 gap-2 sm:hidden">
            {kpiCards.map((card, idx) => {
              const Icon = card.icon;
              return (
                <div
                  key={idx}
                  className="bg-card rounded-xl p-2.5 border border-slate-200/80 dark:border-white/[0.06] shadow-2xs flex items-center gap-2.5 min-w-0"
                >
                  <div
                    className={`w-8 h-8 rounded-lg ${card.iconBg} ${card.iconColor} flex items-center justify-center shrink-0`}
                  >
                    <Icon className="w-4 h-4 stroke-[2]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-medium text-muted-foreground truncate font-body leading-tight">
                      {card.title}
                    </p>
                    <p className="text-base font-bold font-headline text-foreground font-solaiman leading-tight mt-0.5">
                      {card.value}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden sm:grid grid-cols-2 lg:grid-cols-4 gap-4.5">
            {kpiCards.map((card, idx) => {
              const Icon = card.icon;
              return (
                <article
                  key={idx}
                  className="bg-card rounded-2xl p-5 border border-slate-200/80 dark:border-white/[0.06] shadow-xs hover:shadow-md transition-all duration-200 relative group flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground font-body">
                        {card.title}
                      </p>
                      <h3 className="text-2xl sm:text-3xl font-bold font-headline text-foreground mt-1.5 font-solaiman">
                        {card.value}
                      </h3>
                    </div>
                    <div
                      className={`w-10 h-10 rounded-xl ${card.iconBg} ${card.iconColor} flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-200`}
                    >
                      <Icon className="w-5 h-5 stroke-[1.8]" />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground/80 mt-3 font-body font-normal border-t border-slate-100 dark:border-white/[0.06] pt-3 truncate">
                    {card.subtitle}
                  </p>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* ── Session Selector Bar (Matching Filter Bar Style) ── */}
      <div className="bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.06] shadow-xs p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1 min-w-0">
          <span className="text-xs font-semibold text-muted-foreground font-headline shrink-0">
            চলমান মূল্যায়ন সেশন:
          </span>
          {loadingSessions ? (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
              <span>সেশন লোড হচ্ছে...</span>
            </div>
          ) : sessions.length === 0 ? (
            <span className="text-xs text-muted-foreground font-body">
              কোনো সেশন নেই — উপরের বাটন থেকে নতুন সেশন তৈরি করুন।
            </span>
          ) : (
            <Select
              value={selectedSessionId || ""}
              onValueChange={(val) => {
                setSelectedSessionId(val);
                setSelectedScanId(null);
              }}
            >
              <SelectTrigger className="w-full sm:max-w-md h-10 rounded-xl border-slate-200/80 dark:border-white/[0.08] bg-background font-body text-xs sm:text-sm">
                <SelectValue placeholder="একটি সেশন নির্বাচন করুন" />
              </SelectTrigger>
              <SelectContent>
                {sessions.map((s) => (
                  <SelectItem key={s.id} value={s.id} className="font-body text-xs sm:text-sm">
                    {s.title} ({toBengaliDigits(s.scanCount)}টি খাতা{s.isQuickAuto ? " • অটো" : ""})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        {activeSession && (
          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 shrink-0 pt-1 sm:pt-0 border-t sm:border-t-0 border-border/40">
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-muted/60 text-muted-foreground border border-slate-200/60 dark:border-white/[0.06] font-headline">
              {toBengaliDigits(activeSession.totalQuestions)}টি প্রশ্ন • {toBengaliDigits(activeSession.columns)} কলাম
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => deleteSessionMutation.mutate({ id: activeSession.id })}
              className="h-9 px-3 rounded-xl text-destructive hover:text-destructive hover:bg-destructive/10 text-xs font-headline gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>সেশন মুছুন</span>
            </Button>
          </div>
        )}
      </div>

      {/* ── Empty State or Active Workspace ── */}
      {!selectedSessionId && !loadingSessions ? (
        <div className="bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.06] shadow-xs p-6 sm:p-12 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-primary/10 border border-indigo-100/80 dark:border-primary/20 flex items-center justify-center text-indigo-600 dark:text-primary mx-auto">
            <ScanLine className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-lg font-bold font-headline text-foreground">
              OMR মূল্যায়ন শুরু করুন
            </h3>
            <p className="text-xs sm:text-sm text-muted-foreground font-body max-w-md mx-auto">
              আপনার তৈরি প্রশ্নপত্র, অনলাইন পরীক্ষা অথবা কাস্টম উত্তরপত্র দিয়ে একটি সেশন তৈরি করুন এবং CamScanner PDF বা ক্যামেরা দিয়ে খাতা যাচাই করুন।
            </p>
          </div>
          <Button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="h-11 px-5 rounded-2xl bg-primary hover:bg-primary/95 text-primary-foreground font-bold text-sm shadow-md shadow-primary/25 cursor-pointer gap-2 font-headline w-full sm:w-auto"
          >
            <Plus className="w-4 h-4" />
            <span>প্রথম সেশন তৈরি করুন</span>
          </Button>
        </div>
      ) : loadingDetail || !activeSession ? (
        <div className="bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.06] shadow-xs p-8 sm:p-12 flex items-center justify-center gap-2.5 text-sm text-muted-foreground font-body">
          <Loader2 className="w-5 h-5 animate-spin text-primary" />
          <span>সেশন তথ্য লোড হচ্ছে...</span>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Pill Tabs Matching QuestionPaperManagementView */}
          <div className="grid grid-cols-3 sm:flex items-center gap-1.5 sm:gap-2 border-b border-border/60 pb-3 print:hidden">
            <button
              type="button"
              onClick={() => setActiveTab("scan")}
              className={cn(
                "px-2 py-2 sm:px-4 sm:py-2 rounded-xl text-[11px] sm:text-sm font-bold font-headline transition-all cursor-pointer flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 border min-w-0",
                activeTab === "scan"
                  ? "bg-primary text-primary-foreground border-primary shadow-xs"
                  : "bg-transparent text-muted-foreground border-transparent hover:text-foreground hover:bg-muted/50",
              )}
            >
              <ScanLine className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="truncate">
                <span className="sm:hidden">স্ক্যান</span>
                <span className="hidden sm:inline">খাতা স্ক্যান / আপলোড</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("review")}
              className={cn(
                "px-2 py-2 sm:px-4 sm:py-2 rounded-xl text-[11px] sm:text-sm font-bold font-headline transition-all cursor-pointer flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 border min-w-0",
                activeTab === "review"
                  ? "bg-primary text-primary-foreground border-primary shadow-xs"
                  : "bg-transparent text-muted-foreground border-transparent hover:text-foreground hover:bg-muted/50",
              )}
            >
              <AlertTriangle className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="truncate">
                <span className="sm:hidden">রিভিউ</span>
                <span className="hidden sm:inline">রিভিউ কিউ</span>
              </span>
              {pendingReviewCount > 0 && (
                <span
                  className={cn(
                    "px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-headline shrink-0",
                    activeTab === "review"
                      ? "bg-primary-foreground/20 text-inherit"
                      : "bg-amber-500/15 text-amber-600 dark:text-amber-400",
                  )}
                >
                  {toBengaliDigits(pendingReviewCount)}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("results")}
              className={cn(
                "px-2 py-2 sm:px-4 sm:py-2 rounded-xl text-[11px] sm:text-sm font-bold font-headline transition-all cursor-pointer flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 border min-w-0",
                activeTab === "results"
                  ? "bg-primary text-primary-foreground border-primary shadow-xs"
                  : "bg-transparent text-muted-foreground border-transparent hover:text-foreground hover:bg-muted/50",
              )}
            >
              <BarChart3 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="truncate">
                <span className="sm:hidden">ফলাফল</span>
                <span className="hidden sm:inline">ফলাফল ও মেরিট লিস্ট</span>
              </span>
              <span
                className={cn(
                  "px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-headline shrink-0",
                  activeTab === "results"
                    ? "bg-primary-foreground/20 text-inherit"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {toBengaliDigits(activeScans.length)}
              </span>
            </button>
          </div>

          {activeTab === "scan" && (
            <OmrScanUploader
              sessionId={activeSession.id}
              onScanComplete={(summary) => {
                refreshActive();
                if (summary.failedPages > 0) {
                  setActiveTab("review");
                } else {
                  setActiveTab("results");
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
              onSelectScan={setSelectedScanId}
              onUpdated={refreshActive}
            />
          )}

          {activeTab === "results" && (
            <OmrResultsMeritView
              session={activeSession as any}
              onInspectScan={(scanId) => {
                setSelectedScanId(scanId);
                setActiveTab("review");
              }}
              onUpdated={refreshActive}
            />
          )}
        </div>
      )}
        </>
      )}

      <CreateOmrSessionDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={(id) => {
          setSelectedSessionId(id);
          setActiveTab("scan");
          setVerifierMode("session");
        }}
      />

      {activeSession && (
        <StandaloneOmrPrintDialog
          open={printOpen}
          onOpenChange={setPrintOpen}
          session={activeSession}
        />
      )}
    </div>
  );
};
