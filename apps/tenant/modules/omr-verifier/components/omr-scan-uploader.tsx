"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  FileUp,
  Info,
  Loader2,
  QrCode,
  ScanLine,
  Send,
  Trash2,
  UploadCloud,
  VideoOff,
  XCircle,
} from "lucide-react";
import {
  analyzeOmrCameraFrame,
  toBengaliDigits,
  type OmrFrameAnalysis,
} from "@workspace/utils";
import { trpc } from "@/trpc/client";
import { toast } from "@workspace/ui/components/sonner";
import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import { Label } from "@workspace/ui/components/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";
import { Switch } from "@workspace/ui/components/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/tabs";
import {
  OmrScanResultDialog,
  type ScanResultSheetCard,
  type ScanResultSummaryData,
} from "./omr-scan-result-dialog";

export interface UnpublishedPaperPromptItem {
  id: string;
  title: string;
  className: string;
  status: string;
  mcqCount: number;
}

export interface QuickVerifyCard {
  scanId: string;
  sessionId: string;
  sessionTitle: string;
  paperId: string;
  paperTitle: string;
  sourceFilename: string;
  pageNumber: number;
  status: "VERIFIED" | "NEEDS_REVIEW" | "FAILED";
  studentRoll: string | null;
  setCode: string | null;
  score: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  multiMarkedCount: number;
  ambiguousCount: number;
  passMarks: number;
  totalQuestions: number;
  reviewReasons: string[];
  subjectBreakdown?: Array<{
    subjectName: string;
    score: number;
    maxMarks: number;
    correctCount: number;
    totalQuestions: number;
  }> | null;
}

interface OmrScanUploaderProps {
  sessionId?: string | null;
  sessionTitle?: string;
  sessionPassMarks?: number;
  sessionTotalQuestions?: number;
  quickVerify?: boolean;
  onScanComplete: (summary: {
    totalPages: number;
    succeededPages: number;
    failedPages: number;
    quickVerify?: boolean;
    primarySessionId?: string;
    primarySessionTitle?: string;
    quickCards?: QuickVerifyCard[];
  }) => void;
  onOpenQuickResult?: (
    sessionId: string,
    scanId: string,
    targetTab: "review" | "results",
  ) => void;
  onNavigateToStep?: (
    targetTab: "review" | "results",
    scanId?: string,
  ) => void;
}

function checkCanvasQuality(canvas: HTMLCanvasElement): {
  brightness: number;
  sharpness: number;
  warning: string | null;
} {
  const sampleW = 240;
  const sampleH = Math.max(1, Math.round((canvas.height / canvas.width) * sampleW));
  const temp = document.createElement("canvas");
  temp.width = sampleW;
  temp.height = sampleH;
  const ctx = temp.getContext("2d");
  if (!ctx) return { brightness: 150, sharpness: 100, warning: null };
  ctx.drawImage(canvas, 0, 0, sampleW, sampleH);
  const { data } = ctx.getImageData(0, 0, sampleW, sampleH);

  let sumLum = 0;
  let edgeSum = 0;
  const lum = new Float32Array(sampleW * sampleH);
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const y = 0.299 * (data[i] ?? 0) + 0.587 * (data[i + 1] ?? 0) + 0.114 * (data[i + 2] ?? 0);
    lum[p] = y;
    sumLum += y;
  }
  for (let r = 1; r < sampleH - 1; r++) {
    for (let c = 1; c < sampleW - 1; c++) {
      const idx = r * sampleW + c;
      const lap = Math.abs(
        4 * lum[idx]! - lum[idx - 1]! - lum[idx + 1]! - lum[idx - sampleW]! - lum[idx + sampleW]!,
      );
      edgeSum += lap;
    }
  }

  const count = sampleW * sampleH;
  const brightness = sumLum / count;
  const sharpness = edgeSum / count;

  let warning: string | null = null;
  if (brightness < 65) warning = "ছবিটি তুলনামূলক অন্ধকার — আলো বাড়ান।";
  else if (sharpness < 3.5) warning = "ছবিটি কিছুটা ঝাপসা হতে পারে — ক্যামেরা স্থির রাখুন।";

  return { brightness, sharpness, warning };
}

export const OmrScanUploader: React.FC<OmrScanUploaderProps> = ({
  sessionId,
  sessionTitle,
  sessionPassMarks,
  sessionTotalQuestions,
  quickVerify = false,
  onScanComplete,
  onOpenQuickResult,
  onNavigateToStep,
}) => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<"upload" | "camera">("camera");
  const [queuedFiles, setQueuedFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [latestQuickCards, setLatestQuickCards] = useState<QuickVerifyCard[]>([]);
  const [resultDialogOpen, setResultDialogOpen] = useState(false);
  const [lastScanSummary, setLastScanSummary] =
    useState<ScanResultSummaryData | null>(null);
  const [latestQuickSession, setLatestQuickSession] = useState<{
    id: string;
    title: string;
  } | null>(null);

  // Unpublished paper & fallback paper-picker modal state for Quick Verify
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [paperSelectModalOpen, setPaperSelectModalOpen] = useState(false);
  const [selectionReason, setSelectionReason] = useState<"QR_UNREADABLE" | "STANDALONE_QR">(
    "QR_UNREADABLE",
  );
  const [selectedFallbackPaperId, setSelectedFallbackPaperId] = useState("");
  const [unpublishedPapers, setUnpublishedPapers] = useState<UnpublishedPaperPromptItem[]>([]);
  const [pendingEngineResults, setPendingEngineResults] = useState<any[] | null>(null);
  const pendingSourceFilesRef = useRef<File[]>([]);
  const [pendingCounts, setPendingCounts] = useState<{
    totalPages: number;
    succeededPages: number;
    failedPages: number;
  } | null>(null);
  const [isPublishingAndResuming, setIsPublishingAndResuming] = useState(false);

  const { data: sourcePapers = [], isLoading: loadingSourcePapers } = useQuery({
    ...trpc.omr.listSourcePapers.queryOptions(),
    enabled: quickVerify && paperSelectModalOpen,
  });

  const publishPaperMutation = useMutation(
    trpc.questionPaper.update.mutationOptions(),
  );
  const recordQuickMutation = useMutation(
    trpc.omr.recordQuickVerifyBatch.mutationOptions(),
  );

  // Camera state
  const videoRef = useRef<HTMLVideoElement>(null);
  const videoStageRef = useRef<HTMLDivElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [lastCaptureWarning, setLastCaptureWarning] = useState<string | null>(null);
  const [autoVerifyOnSnap, setAutoVerifyOnSnap] = useState<boolean>(quickVerify);
  const [autoCaptureOnAlign, setAutoCaptureOnAlign] = useState<boolean>(true);
  const [liveAnalysis, setLiveAnalysis] = useState<OmrFrameAnalysis | null>(null);
  const [stableLockProgress, setStableLockProgress] = useState<number>(0);
  const [awaitingNextSheet, setAwaitingNextSheet] = useState<boolean>(false);
  const [cameraFlash, setCameraFlash] = useState<boolean>(false);
  const [videoDisplayRect, setVideoDisplayRect] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);

  const isSubmittingRef = useRef(isSubmitting);
  isSubmittingRef.current = isSubmitting;
  const autoVerifyRef = useRef(autoVerifyOnSnap);
  autoVerifyRef.current = autoVerifyOnSnap;
  const sameSheetLockRef = useRef(false);
  const cooldownUntilRef = useRef(0);
  const stableStreakRef = useRef(0);
  const prevMarkerCentersRef = useRef<Map<number, { x: number; y: number }>>(new Map());

  useEffect(() => {
    setAutoVerifyOnSnap(quickVerify);
  }, [quickVerify]);

  const recomputeVideoDisplayRect = useCallback(() => {
    const video = videoRef.current;
    const stage = videoStageRef.current;
    if (!video || !stage || !video.videoWidth || !video.videoHeight) {
      setVideoDisplayRect(null);
      return;
    }
    const cw = stage.clientWidth;
    const ch = stage.clientHeight;
    if (!cw || !ch) return;
    const scale = Math.min(cw / video.videoWidth, ch / video.videoHeight);
    const width = video.videoWidth * scale;
    const height = video.videoHeight * scale;
    setVideoDisplayRect({
      left: (cw - width) / 2,
      top: (ch - height) / 2,
      width,
      height,
    });
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setLiveAnalysis(null);
    setStableLockProgress(0);
    setAwaitingNextSheet(false);
    setVideoDisplayRect(null);
    sameSheetLockRef.current = false;
    stableStreakRef.current = 0;
    prevMarkerCentersRef.current.clear();
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  useEffect(() => {
    if (activeTab !== "camera") {
      stopCamera();
    }
  }, [activeTab, stopCamera]);

  useEffect(() => {
    if (!cameraActive || !videoStageRef.current) return;
    const observer = new ResizeObserver(() => recomputeVideoDisplayRect());
    observer.observe(videoStageRef.current);
    return () => observer.disconnect();
  }, [cameraActive, recomputeVideoDisplayRect]);

  const startCamera = async () => {
    setCameraError(null);
    setLiveAnalysis(null);
    setStableLockProgress(0);
    setAwaitingNextSheet(false);
    sameSheetLockRef.current = false;
    stableStreakRef.current = 0;
    prevMarkerCentersRef.current.clear();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1920 },
          height: { ideal: 1440 },
        },
        audio: false,
      });
      streamRef.current = stream;
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play();
        if (video.readyState < 2 || !video.videoWidth) {
          await new Promise<void>((resolve) => {
            const onReady = () => {
              video.removeEventListener("loadeddata", onReady);
              resolve();
            };
            video.addEventListener("loadeddata", onReady);
            window.setTimeout(onReady, 1200);
          });
        }
      }
      setCameraActive(true);
      window.requestAnimationFrame(() => recomputeVideoDisplayRect());
    } catch (err: any) {
      setCameraError(
        err?.name === "NotAllowedError"
          ? "ক্যামেরা ব্যবহারের অনুমতি পাওয়া যায়নি। ব্রাউজার সেটিংস থেকে ক্যামেরা অনুমতি দিন।"
          : "এই ডিভাইসে ক্যামেরা চালু করা যায়নি।",
      );
    }
  };

  const applyScanSuccess = (payload: {
    totalPages: number;
    succeededPages: number;
    failedPages: number;
    quickVerify?: boolean;
    primarySessionId?: string | null;
    primarySessionTitle?: string | null;
    quickCards?: QuickVerifyCard[];
    records?: any[];
    creditsCharged?: number;
  }) => {
    if (payload.quickVerify && Array.isArray(payload.quickCards)) {
      setLatestQuickCards(payload.quickCards);
      setLatestQuickSession(
        payload.primarySessionId
          ? {
              id: payload.primarySessionId,
              title: payload.primarySessionTitle || "দ্রুত যাচাই",
            }
          : null,
      );
    }

    const normalizedCards: ScanResultSheetCard[] =
      Array.isArray(payload.quickCards) && payload.quickCards.length > 0
        ? payload.quickCards.map((c) => ({
            scanId: c.scanId,
            sessionId: c.sessionId,
            sourceFilename: c.sourceFilename,
            pageNumber: c.pageNumber,
            status: c.status,
            studentRoll: c.studentRoll,
            setCode: c.setCode,
            score: c.score,
            correctCount: c.correctCount,
            wrongCount: c.wrongCount,
            unansweredCount: c.unansweredCount,
            multiMarkedCount: c.multiMarkedCount,
            ambiguousCount: c.ambiguousCount,
            passMarks: c.passMarks,
            totalQuestions: c.totalQuestions,
            paperTitle: c.paperTitle,
            reviewReasons: Array.isArray(c.reviewReasons) ? c.reviewReasons : [],
            subjectBreakdown: c.subjectBreakdown ?? null,
          }))
        : Array.isArray(payload.records)
          ? payload.records.map((r: any, idx: number) => ({
              scanId: String(r.id || `scan-${idx}`),
              sessionId: sessionId || undefined,
              sourceFilename: String(r.sourceFilename || `খাতা ${idx + 1}`),
              pageNumber: Number(r.pageNumber || 1),
              status:
                r.status === "FAILED" || r.status === "NEEDS_REVIEW"
                  ? r.status
                  : "VERIFIED",
              studentRoll: r.studentRoll ?? null,
              setCode: r.setCode ?? null,
              score: Number(r.score ?? 0),
              correctCount: Number(r.correctCount ?? 0),
              wrongCount: Number(r.wrongCount ?? 0),
              unansweredCount: Number(r.unansweredCount ?? 0),
              multiMarkedCount: Number(r.multiMarkedCount ?? 0),
              ambiguousCount: Number(r.ambiguousCount ?? 0),
              passMarks: sessionPassMarks,
              totalQuestions: sessionTotalQuestions,
              reviewReasons: Array.isArray(r.reviewReasons)
                ? r.reviewReasons
                : [],
            }))
          : [];

    setLastScanSummary({
      totalPages: payload.totalPages,
      succeededPages: payload.succeededPages,
      failedPages: payload.failedPages,
      quickVerify: Boolean(payload.quickVerify),
      sessionId: payload.primarySessionId ?? sessionId ?? undefined,
      sessionTitle: payload.primarySessionTitle ?? sessionTitle ?? undefined,
      creditsCharged: payload.creditsCharged,
      cards: normalizedCards,
    });
    setResultDialogOpen(true);

    const creditNote =
      typeof payload.creditsCharged === "number" && payload.creditsCharged > 0
        ? ` • ${toBengaliDigits(payload.creditsCharged)} ক্রেডিট চার্জ`
        : "";
    toast.success(
      `${toBengaliDigits(payload.totalPages)}টি খাতা প্রক্রিয়াকরণ সম্পন্ন (${toBengaliDigits(payload.succeededPages)}টি সফল${creditNote})!`,
    );
    queryClient.invalidateQueries({ queryKey: [["credit"]] });
    queryClient.invalidateQueries({ queryKey: [["subscription"]] });
    onScanComplete({
      totalPages: payload.totalPages,
      succeededPages: payload.succeededPages,
      failedPages: payload.failedPages,
      quickVerify: payload.quickVerify,
      primarySessionId: payload.primarySessionId ?? undefined,
      primarySessionTitle: payload.primarySessionTitle ?? undefined,
      quickCards: payload.quickCards,
    });
  };

  const submitFiles = async (
    filesToSubmit: File[],
    clearQueue: boolean,
    opts?: { overridePaperId?: string },
  ) => {
    if (filesToSubmit.length === 0) {
      toast.error("অনুগ্রহ করে অন্তত একটি OMR ছবি বা PDF যোগ করুন।");
      return;
    }
    setIsSubmitting(true);
    try {
      pendingSourceFilesRef.current = filesToSubmit;
      const formData = new FormData();
      if (quickVerify || !sessionId) {
        formData.append("quickVerify", "true");
        if (opts?.overridePaperId) {
          formData.append("overridePaperId", opts.overridePaperId);
        }
      } else {
        formData.append("sessionId", sessionId);
      }
      for (const f of filesToSubmit) {
        formData.append("files", f, f.name);
      }

      const res = await fetch("/api/omr/scan", {
        method: "POST",
        body: formData,
      });

      const body = await res.json();
      if (!res.ok) {
        throw new Error(body?.error || "OMR স্ক্যান ব্যর্থ হয়েছে।");
      }

      if (clearQueue) {
        setQueuedFiles([]);
      }

      if (body.requiresPaperSelection) {
        setSelectionReason(
          body.selectionReason === "STANDALONE_QR" ? "STANDALONE_QR" : "QR_UNREADABLE",
        );
        setSelectedFallbackPaperId("");
        setPendingEngineResults(body.pendingEngineResults ?? null);
        setPendingCounts({
          totalPages: body.totalPages ?? filesToSubmit.length,
          succeededPages: body.succeededPages ?? 0,
          failedPages: body.failedPages ?? 0,
        });
        setPaperSelectModalOpen(true);
        return;
      }

      if (body.requiresPublish && Array.isArray(body.unpublishedPapers)) {
        setUnpublishedPapers(body.unpublishedPapers);
        setPendingEngineResults(body.pendingEngineResults ?? null);
        setPendingCounts({
          totalPages: body.totalPages ?? filesToSubmit.length,
          succeededPages: body.succeededPages ?? 0,
          failedPages: body.failedPages ?? 0,
        });
        setPublishModalOpen(true);
        return;
      }

      applyScanSuccess({
        totalPages: body.totalPages,
        succeededPages: body.succeededPages,
        failedPages: body.failedPages,
        quickVerify: Boolean(body.quickVerify),
        primarySessionId: body.primarySessionId,
        primarySessionTitle: body.primarySessionTitle,
        quickCards: body.quickCards,
        records: body.records,
        creditsCharged: body.creditsCharged,
      });
    } catch (err: any) {
      toast.error(err?.message || "স্ক্যানিংয়ে সমস্যা হয়েছে।");
    } finally {
      setIsSubmitting(false);
    }
  };

  const finalizePendingQuickVerify = async (opts: {
    papersToPublish: Array<{ id: string; mcqCount: number }>;
    overridePaperId?: string;
    rescanWithPaperLayout?: boolean;
  }) => {
    if (!pendingEngineResults) return;
    if (opts.papersToPublish.some((p) => p.mcqCount === 0)) {
      toast.error("MCQ প্রশ্ন না থাকায় প্রশ্নপত্রটি OMR যাচাইয়ের জন্য ব্যবহার করা যাচ্ছে না।");
      return;
    }

    setIsPublishingAndResuming(true);
    try {
      for (const paper of opts.papersToPublish) {
        await publishPaperMutation.mutateAsync({
          id: paper.id,
          status: "Published",
        });
      }

      if (
        opts.rescanWithPaperLayout &&
        opts.overridePaperId &&
        pendingSourceFilesRef.current.length > 0
      ) {
        setPaperSelectModalOpen(false);
        setSelectedFallbackPaperId("");
        setPendingEngineResults(null);
        await submitFiles(pendingSourceFilesRef.current, false, {
          overridePaperId: opts.overridePaperId,
        });
        queryClient.invalidateQueries({ queryKey: [["questionPaper"]] });
        queryClient.invalidateQueries({ queryKey: [["omr"]] });
        queryClient.invalidateQueries({ queryKey: [["subscription"]] });
        return;
      }

      const quickRes = await recordQuickMutation.mutateAsync({
        engineResults: pendingEngineResults,
        overridePaperId: opts.overridePaperId,
      });

      queryClient.invalidateQueries({ queryKey: [["questionPaper"]] });
      queryClient.invalidateQueries({ queryKey: [["omr"]] });
      queryClient.invalidateQueries({ queryKey: [["subscription"]] });

      setPublishModalOpen(false);
      setPaperSelectModalOpen(false);
      setUnpublishedPapers([]);
      setSelectedFallbackPaperId("");
      setPendingEngineResults(null);

      applyScanSuccess({
        totalPages: pendingCounts?.totalPages ?? quickRes.records.length,
        succeededPages:
          pendingCounts?.succeededPages ??
          quickRes.quickCards.filter((c) => c.status !== "FAILED").length,
        failedPages:
          pendingCounts?.failedPages ??
          quickRes.quickCards.filter((c) => c.status === "FAILED").length,
        quickVerify: true,
        primarySessionId: quickRes.primarySessionId,
        primarySessionTitle: quickRes.primarySessionTitle,
        quickCards: quickRes.quickCards,
        creditsCharged: quickRes.creditsCharged,
      });
    } catch (err: any) {
      toast.error(err?.message || "প্রশ্নপত্র পাবলিশ ও মূল্যায়ন করতে সমস্যা হয়েছে।");
    } finally {
      setIsPublishingAndResuming(false);
    }
  };

  const handlePublishAndVerify = async () => {
    if (unpublishedPapers.length === 0) return;
    await finalizePendingQuickVerify({ papersToPublish: unpublishedPapers });
  };

  const selectedFallbackPaper = sourcePapers.find(
    (p) => p.id === selectedFallbackPaperId,
  );

  const handleConfirmPaperSelect = async () => {
    if (!selectedFallbackPaper) {
      toast.error("অনুগ্রহ করে একটি প্রশ্নপত্র নির্বাচন করুন।");
      return;
    }
    await finalizePendingQuickVerify({
      papersToPublish:
        selectedFallbackPaper.status !== "Published"
          ? [{ id: selectedFallbackPaper.id, mcqCount: selectedFallbackPaper.mcqCount }]
          : [],
      overridePaperId: selectedFallbackPaper.id,
      rescanWithPaperLayout: selectionReason === "QR_UNREADABLE",
    });
  };

  const captureFromCamera = (options?: { autoTriggered?: boolean }) => {
    const autoTriggered = Boolean(options?.autoTriggered);
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      if (!autoTriggered) {
        toast.error("ক্যামেরা এখনো প্রস্তুত নয় — অনুগ্রহ করে ১ সেকেন্ড অপেক্ষা করুন।");
      }
      return;
    }
    if (autoVerifyRef.current && isSubmittingRef.current) return;

    if (autoTriggered) {
      sameSheetLockRef.current = true;
      setAwaitingNextSheet(true);
      cooldownUntilRef.current = Date.now() + 2200;
      stableStreakRef.current = 0;
      setStableLockProgress(0);
    }

    setCameraFlash(true);
    window.setTimeout(() => setCameraFlash(false), 180);

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const { warning } = checkCanvasQuality(canvas);
    setLastCaptureWarning(warning);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File(
          [blob],
          `camera_omr_${Date.now()}.jpg`,
          { type: "image/jpeg" },
        );

        if (autoVerifyRef.current) {
          if (warning && !autoTriggered) toast.info(warning);
          void submitFiles([file], false);
          return;
        }

        setQueuedFiles((prev) => [...prev, file]);
        toast.success(
          warning
            ? `ছবি যুক্ত হয়েছে (${warning})`
            : "পরিষ্কার OMR ছবি ক্যু-তে যুক্ত হয়েছে!",
        );
      },
      "image/jpeg",
      0.92,
    );
  };

  const captureFromCameraRef = useRef(captureFromCamera);
  captureFromCameraRef.current = captureFromCamera;

  useEffect(() => {
    if (!cameraActive || publishModalOpen || paperSelectModalOpen) {
      return;
    }

    let cancelled = false;
    let timerId: number | null = null;

    const tick = () => {
      if (cancelled) return;

      const video = videoRef.current;
      if (
        video &&
        video.videoWidth > 0 &&
        video.videoHeight > 0 &&
        !video.paused &&
        !isSubmittingRef.current
      ) {
        let canvas = scanCanvasRef.current;
        if (!canvas) {
          canvas = document.createElement("canvas");
          scanCanvasRef.current = canvas;
        }

        const scale = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight));
        const sw = Math.max(64, Math.round(video.videoWidth * scale));
        const sh = Math.max(64, Math.round(video.videoHeight * scale));
        if (canvas.width !== sw || canvas.height !== sh) {
          canvas.width = sw;
          canvas.height = sh;
        }

        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(video, 0, 0, sw, sh);
          const { data } = ctx.getImageData(0, 0, sw, sh);
          const analysis = analyzeOmrCameraFrame(data, sw, sh);
          setLiveAnalysis(analysis);

          if (analysis.markers.length <= 1) {
            sameSheetLockRef.current = false;
            setAwaitingNextSheet(false);
          }

          let maxDrift = 0;
          let sharedCount = 0;
          const nextMap = new Map<number, { x: number; y: number }>();
          for (const m of analysis.markers) {
            nextMap.set(m.id, m.center);
            const prev = prevMarkerCentersRef.current.get(m.id);
            if (prev) {
              sharedCount++;
              const d = Math.hypot(m.center.x - prev.x, m.center.y - prev.y);
              if (d > maxDrift) maxDrift = d;
            }
          }
          prevMarkerCentersRef.current = nextMap;

          const qualityOk = analysis.brightness >= 50 && analysis.sharpness >= 2.8;
          const spanOk = analysis.allFourFound || (analysis.markers.length >= 3 && analysis.hasValidSpan);
          const steadyOk = sharedCount >= 3 && maxDrift < 0.018;

          if (
            autoCaptureOnAlign &&
            !sameSheetLockRef.current &&
            Date.now() >= cooldownUntilRef.current &&
            spanOk &&
            qualityOk &&
            steadyOk
          ) {
            stableStreakRef.current += 1;
            const needed = analysis.allFourFound ? 2 : 4;
            setStableLockProgress(Math.min(1, stableStreakRef.current / needed));
            if (stableStreakRef.current >= needed) {
              captureFromCameraRef.current({ autoTriggered: true });
            }
          } else {
            stableStreakRef.current = 0;
            setStableLockProgress(0);
          }
        }
      }

      if (!cancelled) {
        timerId = window.setTimeout(tick, 200);
      }
    };

    timerId = window.setTimeout(tick, 220);
    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [cameraActive, autoCaptureOnAlign, publishModalOpen, paperSelectModalOpen]);

  const appendFiles = (incoming: FileList | File[]) => {
    const list = Array.from(incoming).filter((f) => f.size > 0);
    if (list.length === 0) return;
    setQueuedFiles((prev) => [...prev, ...list]);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length) {
      appendFiles(e.dataTransfer.files);
    }
  };

  const handleSubmitBatch = async () => {
    await submitFiles(queuedFiles, true);
  };

  return (
    <div className="space-y-4">
      {quickVerify && (
        <div className="rounded-2xl border border-emerald-200/70 dark:border-emerald-800/40 bg-emerald-50/70 dark:bg-emerald-950/30 p-3 sm:p-3.5 flex items-start gap-2.5 text-xs">
          <QrCode className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5 font-body min-w-0">
            <p className="font-semibold font-headline text-foreground">
              QR কোড থেকে স্বয়ংক্রিয় দ্রুত যাচাই
            </p>
            <p className="text-muted-foreground leading-relaxed">
              আগে থেকে সেশন তৈরি না করেই প্রিন্টেড OMR খাতার ছবি বা PDF দিন—QR কোড ও সেট অনুযায়ী স্বয়ংক্রিয়ভাবে উত্তর মিলিয়ে তাৎক্ষণিক ফলাফল তৈরি হবে।
            </p>
          </div>
        </div>
      )}

      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as "upload" | "camera")}
        className="w-full"
      >
        <TabsList className="grid grid-cols-2 w-full sm:w-[420px] h-auto p-1 rounded-xl">
          <TabsTrigger value="camera" className="gap-1.5 py-2 px-2 sm:px-3 text-[11px] sm:text-sm font-headline rounded-lg min-w-0">
            <Camera className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="truncate">
              <span className="sm:hidden">ক্যামেরা</span>
              <span className="hidden sm:inline">স্মার্ট ক্যামেরা</span>
            </span>
          </TabsTrigger>
          <TabsTrigger value="upload" className="gap-1.5 py-2 px-2 sm:px-3 text-[11px] sm:text-sm font-headline rounded-lg min-w-0">
            <FileUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="truncate">
              <span className="sm:hidden">ফাইল / PDF</span>
              <span className="hidden sm:inline">স্ক্যানার / পিডিএফ / ছবি</span>
            </span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upload" className="pt-3 space-y-3">
          {/* CamScanner Best-Practice Tip */}
          <div className="rounded-2xl border border-indigo-200/70 dark:border-primary/20 bg-indigo-50/60 dark:bg-primary/5 p-3 sm:p-3.5 flex items-start gap-2.5 text-xs">
            <Info className="w-4 h-4 text-indigo-600 dark:text-primary shrink-0 mt-0.5" />
            <div className="space-y-0.5 font-body min-w-0">
              <p className="font-semibold font-headline text-foreground">
                স্ক্যানিং নির্দেশিকা:
              </p>
              <p className="text-muted-foreground leading-relaxed sm:hidden">
                CamScanner-এ <strong>Original/Lighten</strong> মোড ও ৪ কোণার চিহ্ন অক্ষত রেখে ছবি, PDF বা ZIP দিন।
              </p>
              <p className="text-muted-foreground leading-relaxed hidden sm:block">
                CamScanner ব্যবহার করলে <strong>অরিজিনাল (Original)</strong> বা <strong>লাইটেন (Lighten)</strong> মোড দিন (সাদা-কালো বা B&W মোড এড়িয়ে চলুন),
                চার কোণার বর্গাকার চিহ্নগুলো যেন কাটা না পড়ে তা খেয়াল রাখুন, এবং চাইলে একসাথে পুরো ব্যাচের <strong>একাধিক পৃষ্ঠার পিডিএফ</strong> বা <strong>জিপ ফাইল</strong> আপলোড করুন।
              </p>
            </div>
          </div>

          <label
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 sm:p-10 text-center cursor-pointer transition-colors bg-card ${
              isDragging
                ? "border-primary bg-primary/5"
                : "border-slate-200/80 dark:border-white/[0.1] hover:border-primary/60 hover:bg-muted/30"
            }`}
          >
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-indigo-50 dark:bg-primary/10 border border-indigo-100/80 dark:border-primary/20 flex items-center justify-center text-indigo-600 dark:text-primary mb-2.5 sm:mb-3">
              <UploadCloud className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <p className="text-xs sm:text-sm font-bold font-headline text-foreground">
              <span className="sm:hidden">ট্যাপ করে OMR ফাইল নির্বাচন করুন</span>
              <span className="hidden sm:inline">ফাইল ড্র্যাগ করে ছাড়ুন অথবা ক্লিক করে নির্বাচন করুন</span>
            </p>
            <p className="text-[11px] sm:text-xs text-muted-foreground font-body mt-1">
              <span className="sm:hidden">PDF, ছবি (JPG/PNG) বা ZIP</span>
              <span className="hidden sm:inline">সাপোর্টেড: একাধিক পৃষ্ঠার পিডিএফ (CamScanner), ছবি (JPG, PNG, WebP) বা জিপ (ZIP)</span>
            </p>
            <input
              type="file"
              multiple
              accept="image/*,application/pdf,.zip"
              className="hidden"
              onChange={(e) => {
                if (e.target.files) appendFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
        </TabsContent>

        <TabsContent value="camera" className="pt-3 space-y-3">
          <div
            ref={videoStageRef}
            className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-black/95 overflow-hidden relative aspect-[3/4] sm:aspect-video min-h-[280px] max-h-[65dvh] sm:max-h-[480px] w-full flex items-center justify-center"
          >
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              onLoadedMetadata={recomputeVideoDisplayRect}
              onLoadedData={recomputeVideoDisplayRect}
              className={`w-full h-full object-contain transition-opacity duration-150 ${
                cameraActive ? "opacity-100" : "opacity-0 pointer-events-none"
              }`}
            />

            {/* Shutter flash feedback */}
            {cameraFlash && (
              <div className="absolute inset-0 bg-white/75 pointer-events-none z-20 transition-opacity duration-150" />
            )}

            {/* Live Detected ArUco Polygons & Corner Alignment Overlay */}
            {cameraActive && (
              <>
                {videoDisplayRect && liveAnalysis && liveAnalysis.markers.length > 0 && (
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    style={{
                      left: videoDisplayRect.left,
                      top: videoDisplayRect.top,
                      width: videoDisplayRect.width,
                      height: videoDisplayRect.height,
                    }}
                    className="absolute pointer-events-none z-10"
                  >
                    {liveAnalysis.markers.length >= 3 && (
                      <polygon
                        points={[0, 1, 2, 3]
                          .map((id) => liveAnalysis.markers.find((m) => m.id === id))
                          .filter((m): m is NonNullable<typeof m> => Boolean(m))
                          .map((m) => `${m.center.x * 100},${m.center.y * 100}`)
                          .join(" ")}
                        fill={
                          liveAnalysis.allFourFound
                            ? "rgba(16, 185, 129, 0.08)"
                            : "rgba(245, 158, 11, 0.06)"
                        }
                        stroke={liveAnalysis.allFourFound ? "#34d399" : "#fbbf24"}
                        strokeWidth={0.45}
                        strokeDasharray={liveAnalysis.allFourFound ? undefined : "1.5 1"}
                      />
                    )}
                    {liveAnalysis.markers.map((marker) => (
                      <g key={marker.id}>
                        <polygon
                          points={marker.corners
                            .map((pt) => `${pt.x * 100},${pt.y * 100}`)
                            .join(" ")}
                          fill="rgba(16, 185, 129, 0.25)"
                          stroke="#10b981"
                          strokeWidth={0.55}
                        />
                      </g>
                    ))}
                  </svg>
                )}

                <div className="absolute inset-0 pointer-events-none flex items-center justify-center p-3 sm:p-4 z-10">
                  <div
                    className={`relative h-full max-h-full aspect-[210/297] max-w-full border rounded-lg transition-colors ${
                      liveAnalysis?.allFourFound
                        ? "border-emerald-400/70"
                        : "border-white/35"
                    }`}
                  >
                    <span
                      className={`absolute -top-0.5 -left-0.5 w-6 h-6 border-t-4 border-l-4 rounded-tl transition-colors ${
                        liveAnalysis?.detectedIds.includes(0)
                          ? "border-emerald-400"
                          : "border-white/75"
                      }`}
                    />
                    <span
                      className={`absolute -top-0.5 -right-0.5 w-6 h-6 border-t-4 border-r-4 rounded-tr transition-colors ${
                        liveAnalysis?.detectedIds.includes(1)
                          ? "border-emerald-400"
                          : "border-white/75"
                      }`}
                    />
                    <span
                      className={`absolute -bottom-0.5 -left-0.5 w-6 h-6 border-b-4 border-l-4 rounded-bl transition-colors ${
                        liveAnalysis?.detectedIds.includes(3)
                          ? "border-emerald-400"
                          : "border-white/75"
                      }`}
                    />
                    <span
                      className={`absolute -bottom-0.5 -right-0.5 w-6 h-6 border-b-4 border-r-4 rounded-br transition-colors ${
                        liveAnalysis?.detectedIds.includes(2)
                          ? "border-emerald-400"
                          : "border-white/75"
                      }`}
                    />

                    {/* Marker counter badge */}
                    <div className="absolute top-2 left-2">
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-headline font-bold px-2 py-0.5 rounded-full backdrop-blur-sm ${
                          liveAnalysis?.allFourFound
                            ? "bg-emerald-500/90 text-white"
                            : liveAnalysis && liveAnalysis.markers.length > 0
                              ? "bg-amber-500/90 text-white"
                              : "bg-black/70 text-white/85"
                        }`}
                      >
                        কোণা: {toBengaliDigits(liveAnalysis?.markers.length ?? 0)}/৪
                      </span>
                    </div>

                    {/* Live capture status pill */}
                    <div className="absolute bottom-2 inset-x-1 text-center space-y-1">
                      {stableLockProgress > 0 && (
                        <div className="mx-auto w-32 h-1.5 rounded-full bg-black/50 overflow-hidden">
                          <div
                            className="h-full bg-emerald-400 transition-all duration-150"
                            style={{ width: `${Math.round(stableLockProgress * 100)}%` }}
                          />
                        </div>
                      )}
                      <span
                        className={`inline-block text-[10px] sm:text-[11px] px-2.5 py-0.5 rounded-full backdrop-blur-sm ${
                          awaitingNextSheet
                            ? "bg-emerald-600/90 text-white"
                            : liveAnalysis?.hasValidSpan &&
                                liveAnalysis.brightness >= 50 &&
                                liveAnalysis.sharpness >= 2.8
                              ? "bg-emerald-600/90 text-white"
                              : "bg-black/75 text-white"
                        }`}
                      >
                        {isSubmitting
                          ? "খাতা যাচাই হচ্ছে..."
                          : awaitingNextSheet
                            ? "ছবি তোলা হয়েছে — নতুন খাতা ধরুন (বা ম্যানুয়ালি তুলুন)"
                            : !liveAnalysis || liveAnalysis.markers.length === 0
                              ? "৪ কোণার মার্কার খুঁজছে... খাতাটি ফ্রেমে ধরুন"
                              : !liveAnalysis.hasValidSpan
                                ? `মার্কার পাওয়া গেছে (${toBengaliDigits(liveAnalysis.markers.length)}/৪) — সব কোণা ফ্রেমে আনুন`
                                : liveAnalysis.brightness < 50
                                  ? "আলো কম — আলো বাড়ান"
                                  : liveAnalysis.sharpness < 2.8
                                    ? "ক্যামেরা স্থির রাখুন..."
                                    : autoCaptureOnAlign
                                      ? "৪ কোণা মিলেছে — স্থির রাখুন, অটো ছবি উঠছে..."
                                      : "৪ কোণা প্রস্তুত — ছবি তুলুন বাটনে চাপ দিন"}
                      </span>
                    </div>
                  </div>
                </div>
              </>
            )}

            {!cameraActive && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-5 sm:p-6 space-y-3 z-10">
                {cameraError ? (
                  <>
                    <VideoOff className="w-10 h-10 text-rose-400 mx-auto" />
                    <p className="text-xs sm:text-sm text-rose-200 max-w-sm">
                      {cameraError}
                    </p>
                  </>
                ) : (
                  <>
                    <Camera className="w-10 h-10 text-indigo-400 mx-auto" />
                    <p className="text-xs sm:text-sm text-white/80 max-w-sm">
                      সরাসরি ব্রাউজার ক্যামেরা দিয়ে একের পর এক OMR খাতা স্ক্যান করুন।
                    </p>
                  </>
                )}
                <Button
                  type="button"
                  onClick={startCamera}
                  className="rounded-xl bg-primary hover:bg-primary/95 text-primary-foreground gap-1.5 font-headline font-bold h-10 px-4"
                >
                  <Camera className="w-4 h-4" />
                  ক্যামেরা চালু করুন
                </Button>
              </div>
            )}
          </div>

          {cameraActive && (
            <div className="space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="text-xs text-muted-foreground">
                  {lastCaptureWarning ? (
                    <span className="text-amber-600 font-medium">{lastCaptureWarning}</span>
                  ) : (
                    <span>পর্যাপ্ত আলোতে খাতাটি সমতল টেবিলে রেখে ৪ কোণা ফ্রেমে ধরুন।</span>
                  )}
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                  <label className="flex items-center justify-between sm:justify-start gap-2 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-card px-3 py-1.5 text-xs font-body cursor-pointer">
                    <span className="text-foreground font-medium">
                      ৪ কোণা মিললে অটো ছবি
                    </span>
                    <Switch
                      checked={autoCaptureOnAlign}
                      onCheckedChange={setAutoCaptureOnAlign}
                    />
                  </label>
                  <label className="flex items-center justify-between sm:justify-start gap-2 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-card px-3 py-1.5 text-xs font-body cursor-pointer">
                    <span className="text-foreground font-medium">
                      সাথে সাথে যাচাই
                    </span>
                    <Switch
                      checked={autoVerifyOnSnap}
                      onCheckedChange={setAutoVerifyOnSnap}
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:justify-end items-center gap-2 w-full">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={stopCamera}
                  className="h-10 sm:h-9 rounded-xl font-headline"
                >
                  ক্যামেরা বন্ধ
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={autoVerifyOnSnap && isSubmitting}
                  onClick={() => captureFromCamera({ autoTriggered: false })}
                  className="h-10 sm:h-9 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 font-headline font-bold"
                >
                  {autoVerifyOnSnap && isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Camera className="w-4 h-4" />
                  )}
                  {autoVerifyOnSnap && isSubmitting
                    ? "যাচাই হচ্ছে..."
                    : autoVerifyOnSnap
                      ? "ছবি তুলে যাচাই করুন"
                      : `ছবি তুলুন (${toBengaliDigits(queuedFiles.length)})`}
                </Button>
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Queued Files List & Submit Action */}
      {queuedFiles.length > 0 && (
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card shadow-xs p-3.5 sm:p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <div className="flex items-center gap-2 text-xs sm:text-sm font-bold font-headline">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>স্ক্যানের জন্য প্রস্তুত: {toBengaliDigits(queuedFiles.length)}টি ফাইল</span>
              </div>
              <p className="text-[11px] text-muted-foreground font-body mt-0.5 pl-6">
                প্রতি সফল নতুন খাতায় ০.২৫ ক্রেডিট চার্জ হবে (রিস্ক্যান, ২য় পাতা মার্জ ও ব্যর্থ স্ক্যান ফ্রি)
              </p>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setQueuedFiles([])}
                disabled={isSubmitting}
                className="rounded-xl font-headline h-10 sm:h-9 shrink-0"
              >
                <span className="md:hidden">সব ডিলিট</span>
                <span className="hidden md:inline">সব মুছুন</span>
              </Button>
              <Button
                type="button"
                onClick={handleSubmitBatch}
                disabled={isSubmitting}
                className="rounded-xl bg-primary hover:bg-primary/95 text-primary-foreground gap-1.5 font-headline font-bold shadow-sm shadow-primary/20 flex-1 sm:flex-none h-10"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ScanLine className="w-4 h-4" />
                )}
                {isSubmitting ? "মূল্যায়ন চলছে..." : "স্ক্যান ও মূল্যায়ন শুরু করুন"}
              </Button>
            </div>
          </div>

          <div className="max-h-40 overflow-y-auto divide-y text-xs">
            {queuedFiles.map((file, idx) => (
              <div key={`${file.name}-${idx}`} className="py-1.5 flex items-center justify-between gap-2">
                <span className="truncate font-medium">{file.name}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-muted-foreground font-solaiman">
                    {toBengaliDigits((file.size / 1024).toFixed(0))} কেবি
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQueuedFiles((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="text-destructive hover:opacity-80 cursor-pointer p-1"
                    title="সরান"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Instant Quick Verify Graded Cards */}
      {quickVerify && latestQuickCards.length > 0 && (
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card shadow-xs p-3.5 sm:p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-border/60">
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-bold font-headline text-foreground">
                তাৎক্ষণিক মূল্যায়নের ফলাফল ({toBengaliDigits(latestQuickCards.length)}টি খাতা)
              </h3>
              {latestQuickSession && (
                <p className="text-[11px] text-muted-foreground font-body truncate">
                  অটো-সেশন: {latestQuickSession.title}
                </p>
              )}
            </div>
            {latestQuickSession && onOpenQuickResult && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  onOpenQuickResult(
                    latestQuickSession.id,
                    latestQuickCards[0]!.scanId,
                    "results",
                  )
                }
                className="h-9 rounded-xl text-xs font-headline gap-1.5 w-full sm:w-auto shrink-0"
              >
                <span>পূর্ণ মেরিট লিস্ট দেখুন</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {latestQuickCards.map((card) => (
              <div
                key={card.scanId}
                className="rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-muted/20 p-3 space-y-2.5 flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs sm:text-sm font-bold font-solaiman text-foreground">
                        {card.studentRoll
                          ? `রোল: ${toBengaliDigits(card.studentRoll)}`
                          : `${card.sourceFilename} (পৃ. ${toBengaliDigits(card.pageNumber)})`}
                      </span>
                      {card.setCode && (
                        <span className="px-1.5 py-0.5 rounded-md bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 text-[10px] font-bold font-headline">
                          সেট {card.setCode}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate font-body mt-0.5">
                      {card.paperTitle}
                    </p>
                  </div>

                  {card.status === "FAILED" ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-500/15 text-rose-600 dark:text-rose-400 shrink-0 font-headline">
                      <XCircle className="w-3 h-3" />
                      ব্যর্থ
                    </span>
                  ) : card.status === "NEEDS_REVIEW" ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400 shrink-0 font-headline">
                      <AlertTriangle className="w-3 h-3" />
                      রিভিউ
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0 font-headline">
                      <CheckCircle2 className="w-3 h-3" />
                      যাচাইকৃত
                    </span>
                  )}
                </div>

                {card.status !== "FAILED" ? (
                  <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-slate-200/60 dark:border-white/[0.06] text-center text-[11px]">
                    <div>
                      <div className="text-[10px] text-muted-foreground">নম্বর</div>
                      <div className="font-bold text-primary font-solaiman">
                        {toBengaliDigits(card.score)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-muted-foreground">সঠিক</div>
                      <div className="font-bold text-emerald-600 dark:text-emerald-400 font-solaiman">
                        {toBengaliDigits(card.correctCount)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-muted-foreground">ভুল</div>
                      <div className="font-bold text-rose-600 dark:text-rose-400 font-solaiman">
                        {toBengaliDigits(card.wrongCount)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-muted-foreground">ফাঁকা</div>
                      <div className="font-bold text-muted-foreground font-solaiman">
                        {toBengaliDigits(card.unansweredCount)}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-rose-600 dark:text-rose-400 font-body">
                    ৪ কোণার মার্কার স্পষ্ট না হওয়ায় রিভিউ কিউ থেকে রিকভার করুন।
                  </p>
                )}

                {card.subjectBreakdown && card.subjectBreakdown.length > 1 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {card.subjectBreakdown.map((sb) => (
                      <span
                        key={sb.subjectName}
                        className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 text-[10px] font-body"
                      >
                        {sb.subjectName}: {toBengaliDigits(sb.score)}/{toBengaliDigits(sb.maxMarks)}
                      </span>
                    ))}
                  </div>
                )}

                {onOpenQuickResult && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      onOpenQuickResult(
                        card.sessionId,
                        card.scanId,
                        card.status === "VERIFIED" ? "results" : "review",
                      )
                    }
                    className="w-full h-8 rounded-lg text-[11px] font-headline gap-1"
                  >
                    <span>
                      {card.status === "VERIFIED"
                        ? "মেরিট লিস্টে দেখুন"
                        : "রিভিউ ও সংশোধন করুন"}
                    </span>
                    <ArrowRight className="w-3 h-3" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Post-Scan Instant Result Summary Dialog */}
      <OmrScanResultDialog
        open={resultDialogOpen}
        onOpenChange={setResultDialogOpen}
        summary={lastScanSummary}
        onScanNext={() => {
          setResultDialogOpen(false);
        }}
        onGoToReview={(scanId, targetSessionId) => {
          if (quickVerify && onOpenQuickResult && targetSessionId) {
            onOpenQuickResult(targetSessionId, scanId || "", "review");
          } else if (onNavigateToStep) {
            onNavigateToStep("review", scanId);
          }
        }}
        onGoToResults={(scanId, targetSessionId) => {
          if (quickVerify && onOpenQuickResult && targetSessionId) {
            onOpenQuickResult(targetSessionId, scanId || "", "results");
          } else if (onNavigateToStep) {
            onNavigateToStep("results", scanId);
          }
        }}
      />

      {/* Modal: Select Question Paper Fallback when QR is unreadable / standalone */}
      <Dialog
        open={paperSelectModalOpen}
        onOpenChange={(open) => {
          if (isPublishingAndResuming) return;
          setPaperSelectModalOpen(open);
          if (!open) {
            setSelectedFallbackPaperId("");
            setPendingEngineResults(null);
            setPendingCounts(null);
          }
        }}
      >
        <DialogContent className="w-[calc(100vw-1.25rem)] max-w-md p-4 sm:p-6 rounded-2xl border-slate-200/80 dark:border-white/[0.08]">
          <DialogHeader>
            <DialogTitle className="font-headline text-base flex items-center gap-2 pr-6">
              <QrCode className="w-4 h-4 text-primary shrink-0" />
              <span>
                {selectionReason === "STANDALONE_QR"
                  ? "ফাঁকা শিট — প্রশ্নপত্র নির্বাচন করুন"
                  : "QR কোড স্পষ্ট নয় — প্রশ্নপত্র নির্বাচন করুন"}
              </span>
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm font-body pt-1">
              {selectionReason === "STANDALONE_QR"
                ? "এই OMR শিটটিতে নির্দিষ্ট কোনো প্রশ্নপত্র যুক্ত নেই। তালিকা থেকে প্রশ্নপত্র নির্বাচন করলেই স্ক্যানকৃত খাতাটি সাথে সাথে মূল্যায়ন হয়ে যাবে।"
                : "ছবি থেকে QR কোড স্বয়ংক্রিয়ভাবে পড়া যায়নি, তবে উত্তর ও বৃত্তগুলো স্ক্যান হয়েছে। তালিকা থেকে সঠিক প্রশ্নপত্রটি বেছে নিন—আবার আপলোড করতে হবে না।"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-1">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold font-headline">প্রশ্নপত্র নির্বাচন করুন</Label>
              {loadingSourcePapers ? (
                <div className="flex items-center gap-2 text-xs text-muted-foreground py-2 font-body">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                  <span>প্রশ্নপত্র লোড হচ্ছে...</span>
                </div>
              ) : (
                <Select
                  value={selectedFallbackPaperId}
                  onValueChange={setSelectedFallbackPaperId}
                >
                  <SelectTrigger className="w-full h-10 rounded-xl font-body text-xs sm:text-sm">
                    <SelectValue placeholder="-- একটি প্রশ্নপত্র বেছে নিন --" />
                  </SelectTrigger>
                  <SelectContent>
                    {sourcePapers.map((p) => (
                      <SelectItem key={p.id} value={p.id} className="font-body text-xs sm:text-sm">
                        {p.title} ({toBengaliDigits(p.mcqCount)}টি MCQ •{" "}
                        {p.status === "Published" ? "প্রকাশিত" : "ড্রাফট"})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            {selectedFallbackPaper && selectedFallbackPaper.mcqCount === 0 && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                নির্বাচিত প্রশ্নপত্রে কোনো MCQ প্রশ্ন নেই। অনুগ্রহ করে অন্য প্রশ্নপত্র বেছে নিন।
              </p>
            )}

            {selectedFallbackPaper &&
              selectedFallbackPaper.mcqCount > 0 &&
              selectedFallbackPaper.status !== "Published" && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-700 dark:text-amber-300 font-body flex items-start gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>
                    এই প্রশ্নপত্রটি এখনো ড্রাফট অবস্থায় আছে। নিচের বাটনে চাপ দিলে এটি পাবলিশ হয়ে উত্তর কী সহ মূল্যায়ন সম্পন্ন হবে।
                  </span>
                </div>
              )}
          </div>

          <DialogFooter className="flex-col-reverse sm:flex-row gap-2 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={isPublishingAndResuming}
              onClick={() => {
                setPaperSelectModalOpen(false);
                setSelectedFallbackPaperId("");
                setPendingEngineResults(null);
                setPendingCounts(null);
              }}
              className="rounded-xl font-headline w-full sm:w-auto"
            >
              বাতিল
            </Button>
            <Button
              type="button"
              disabled={
                isPublishingAndResuming ||
                !selectedFallbackPaper ||
                selectedFallbackPaper.mcqCount === 0
              }
              onClick={handleConfirmPaperSelect}
              className="rounded-xl bg-primary hover:bg-primary/95 text-primary-foreground gap-1.5 font-headline font-bold shadow-sm shadow-primary/20 w-full sm:w-auto"
            >
              {isPublishingAndResuming ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              {isPublishingAndResuming
                ? "মূল্যায়ন চলছে..."
                : selectedFallbackPaper && selectedFallbackPaper.status !== "Published"
                  ? "পাবলিশ করে মূল্যায়ন করুন"
                  : "মূল্যায়ন সম্পন্ন করুন"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal: Publish Draft Question Paper & Auto-Resume Verification */}
      <Dialog
        open={publishModalOpen}
        onOpenChange={(open) => {
          if (isPublishingAndResuming) return;
          setPublishModalOpen(open);
          if (!open) {
            setUnpublishedPapers([]);
            setPendingEngineResults(null);
            setPendingCounts(null);
          }
        }}
      >
        <DialogContent className="w-[calc(100vw-1.25rem)] max-w-md p-4 sm:p-6 rounded-2xl border-slate-200/80 dark:border-white/[0.08]">
          <DialogHeader>
            <DialogTitle className="font-headline text-base flex items-center gap-2 pr-6">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
              <span>প্রশ্নপত্রটি এখনো প্রকাশিত (Published) নয়</span>
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm font-body pt-1">
              খাতা যাচাইয়ের জন্য উত্তরপত্র কী তৈরি করতে প্রশ্নপত্রটি এখনই পাবলিশ করতে হবে। পাবলিশ করার সাথে সাথেই স্ক্যানকৃত খাতাগুলো স্বয়ংক্রিয়ভাবে মূল্যায়ন হয়ে যাবে—আবার আপলোড করতে হবে না।
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 py-1">
            {unpublishedPapers.map((paper) => (
              <div
                key={paper.id}
                className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-muted/30 p-3 space-y-1"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs sm:text-sm font-bold font-headline text-foreground">
                    {paper.title}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400 shrink-0 font-headline">
                    ড্রাফট
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground font-body">
                  {paper.className} • {toBengaliDigits(paper.mcqCount)}টি MCQ প্রশ্ন
                </p>
                {paper.mcqCount === 0 && (
                  <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium pt-0.5">
                    এই প্রশ্নপত্রে কোনো MCQ প্রশ্ন নেই। অনুগ্রহ করে প্রশ্নপত্র এডিটর থেকে MCQ যুক্ত করুন।
                  </p>
                )}
              </div>
            ))}
          </div>

          <DialogFooter className="flex-col-reverse sm:flex-row gap-2 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={isPublishingAndResuming}
              onClick={() => {
                setPublishModalOpen(false);
                setUnpublishedPapers([]);
                setPendingEngineResults(null);
                setPendingCounts(null);
              }}
              className="rounded-xl font-headline w-full sm:w-auto"
            >
              বাতিল
            </Button>
            <Button
              type="button"
              disabled={
                isPublishingAndResuming ||
                unpublishedPapers.length === 0 ||
                unpublishedPapers.some((p) => p.mcqCount === 0)
              }
              onClick={handlePublishAndVerify}
              className="rounded-xl bg-primary hover:bg-primary/95 text-primary-foreground gap-1.5 font-headline font-bold shadow-sm shadow-primary/20 w-full sm:w-auto"
            >
              {isPublishingAndResuming ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              {isPublishingAndResuming
                ? "পাবলিশ ও মূল্যায়ন চলছে..."
                : "পাবলিশ করে মূল্যায়ন করুন"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
