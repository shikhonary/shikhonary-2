"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { trpc } from "@/trpc/client";
import { toast } from "@workspace/ui/components/sonner";
import { CreateOmrSessionDialog } from "./create-omr-session-dialog";
import { StandaloneOmrPrintDialog } from "./standalone-omr-print-dialog";
import type { OmrScanItem } from "./omr-review-queue";
import { DesktopOmrView } from "./desktop/desktop-omr-view";
import { MobileOmrView } from "./mobile/mobile-omr-view";

export const OmrVerifierView: React.FC = () => {
  const queryClient = useQueryClient();
  const [verifierMode, setVerifierMode] = useState<"quick" | "session">(
    "quick"
  );
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    null
  );
  const [activeTab, setActiveTab] = useState<"scan" | "review" | "results">(
    "scan"
  );
  const [selectedScanId, setSelectedScanId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);

  const { data: subData } = useQuery({
    ...trpc.subscription.getMySubscription.queryOptions(),
    retry: false,
  });

  const { data: sessionsData, isLoading: loadingSessions } = useQuery(
    trpc.omr.listSessions.queryOptions({ page: 1, limit: 30 })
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
        toast.success("সেশনটি ডিলিট করা হয়েছে।");
        setSelectedSessionId(null);
        queryClient.invalidateQueries({ queryKey: [["omr"]] });
      },
      onError: (err) => toast.error(err.message),
    })
  );

  const refreshActive = () => {
    queryClient.invalidateQueries({ queryKey: [["omr"]] });
    queryClient.invalidateQueries({ queryKey: [["subscription"]] });
    queryClient.invalidateQueries({ queryKey: [["credit"]] });
  };

  const creditBalance = subData?.quotas?.credits?.balance;
  const activeScans = (activeSession?.scans || []) as OmrScanItem[];
  const pendingReviewCount = activeScans.filter(
    (s) => s.status !== "VERIFIED"
  ).length;
  const verifiedCount = activeScans.filter(
    (s) => s.status === "VERIFIED"
  ).length;

  const sessionStats = useMemo(() => {
    const valid = activeScans.filter((s) => s.status !== "FAILED");
    const avgScore =
      valid.length > 0
        ? Math.round(
            (valid.reduce((acc, s) => acc + s.score, 0) / valid.length) * 100
          ) / 100
        : 0;
    const passCount = activeSession
      ? valid.filter((s) => s.score >= activeSession.passMarks).length
      : 0;
    const passRate =
      valid.length > 0 ? Math.round((passCount / valid.length) * 100) : 0;

    return {
      total: activeScans.length,
      verified: verifiedCount,
      pending: pendingReviewCount,
      avgScore,
      passRate,
    };
  }, [activeScans, verifiedCount, pendingReviewCount, activeSession]);

  const sharedProps = {
    verifierMode,
    onModeChange: setVerifierMode,
    creditBalance,
    sessions,
    loadingSessions,
    selectedSessionId,
    onSelectSession: setSelectedSessionId,
    activeSession,
    loadingDetail,
    activeScans,
    sessionStats,
    activeTab,
    onTabChange: setActiveTab,
    selectedScanId,
    onSelectScan: setSelectedScanId,
    onOpenCreate: () => setCreateOpen(true),
    onOpenPrint: () => setPrintOpen(true),
    onDeleteSession: (id: string) => deleteSessionMutation.mutate({ id }),
    onRefreshActive: refreshActive,
    onOpenQuickResult: (
      sessionId: string,
      scanId: string,
      targetTab: "review" | "results"
    ) => {
      setSelectedSessionId(sessionId);
      setSelectedScanId(scanId);
      setActiveTab(targetTab);
      setVerifierMode("session");
    },
  };

  return (
    <>
      {/* Desktop — Master-Detail OMR Evaluation Desk */}
      <div className="hidden md:block">
        <DesktopOmrView {...sharedProps} />
      </div>

      {/* Mobile — Purpose-Built Compact OMR Flow */}
      <div className="md:hidden">
        <MobileOmrView {...sharedProps} />
      </div>

      {/* Dialogs */}
      <CreateOmrSessionDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={(id) => {
          setSelectedSessionId(id);
          setActiveTab("scan");
          setVerifierMode("session");
        }}
      />

      <StandaloneOmrPrintDialog
        open={printOpen}
        onOpenChange={setPrintOpen}
        session={verifierMode === "session" ? activeSession ?? null : null}
      />
    </>
  );
};
