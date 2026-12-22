"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Eye,
  Loader2,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  XCircle,
} from "lucide-react";
import { OMR_OPTION_LABELS_BN, toBengaliDigits } from "@workspace/utils";
import { trpc } from "@/trpc/client";
import { toast } from "@workspace/ui/components/sonner";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";

type OptionOverrideValue = "ক" | "খ" | "গ" | "ঘ" | "BLANK";

export interface OmrScanItem {
  id: string;
  sourceFilename: string;
  pageNumber: number;
  status: "VERIFIED" | "NEEDS_REVIEW" | "FAILED";
  studentRoll: string | null;
  studentName: string | null;
  setCode: string | null;
  score: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  multiMarkedCount: number;
  ambiguousCount: number;
  averageConfidence: number;
  reviewReasons: string[];
  previewImage: string | null;
  detectedData: any;
}

interface OmrReviewQueueProps {
  sessionId: string;
  hasRollNumber: boolean;
  hasSetCode: boolean;
  scans: OmrScanItem[];
  selectedScanId: string | null;
  onSelectScan: (scanId: string | null) => void;
  onUpdated: () => void;
  onGoToResults?: () => void;
}

const REASON_LABELS: Record<string, string> = {
  BLURRY_IMAGE: "ছবি ঝাপসা",
  PARTIAL_FIDUCIALS: "আংশিক কর্নার মার্কার",
  QR_UNREADABLE: "QR অস্পষ্ট (সেশন থেকে পঠিত)",
  ROLL_NEEDS_REVIEW: "রোল যাচাই প্রয়োজন",
  AMBIGUOUS_ANSWERS: "অস্পষ্ট / কাটাকাটি বৃত্ত",
  MULTI_MARKED_ANSWERS: "একাধিক বৃত্ত ভরাট",
  SET_CODE_NEEDS_REVIEW: "সেট কোড যাচাই প্রয়োজন",
  CORNER_MARKERS_NOT_FOUND: "৪ কোণার মার্কার পাওয়া যায়নি",
  INCOMPLETE_MULTI_PAGE: "অপর পাতা (১/২ বা ২/২) স্ক্যান বাকি",
};

const CORNER_LABELS = ["উপর-বাম", "উপর-ডান", "নিচ-ডান", "নিচ-বাম"];

function getOutcomeBadge(q: any) {
  switch (q.outcome) {
    case "CORRECT":
      return (
        <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-[10px]">
          সঠিক ✓
        </Badge>
      );
    case "WRONG":
      return (
        <Badge className="bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30 text-[10px]">
          ভুল ✗
        </Badge>
      );
    case "MULTI_MARK":
      return (
        <Badge variant="destructive" className="text-[10px]">
          একাধিক দাগ{Array.isArray(q.markedOptions) && q.markedOptions.length > 0 ? ` (${q.markedOptions.join(", ")})` : ""}
        </Badge>
      );
    case "AMBIGUOUS":
      return (
        <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30 text-[10px]">
          অস্পষ্ট ({toBengaliDigits(Math.round((q.confidence || 0) * 100))}%)
        </Badge>
      );
    default:
      return (
        <Badge variant="secondary" className="text-[10px]">
          ফাঁকা
        </Badge>
      );
  }
}

export const OmrReviewQueue: React.FC<OmrReviewQueueProps> = ({
  sessionId,
  hasRollNumber,
  hasSetCode,
  scans,
  selectedScanId,
  onSelectScan,
  onUpdated,
  onGoToResults,
}) => {
  const queryClient = useQueryClient();

  const reviewScans = useMemo(
    () => scans.filter((s) => s.status !== "VERIFIED"),
    [scans],
  );

  const activeScan = useMemo(() => {
    if (selectedScanId) {
      return scans.find((s) => s.id === selectedScanId) || reviewScans[0] || scans[0] || null;
    }
    return reviewScans[0] || scans[0] || null;
  }, [scans, reviewScans, selectedScanId]);

  const [rollInput, setRollInput] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [setCodeInput, setSetCodeInput] = useState("");
  const [questionOverrides, setQuestionOverrides] = useState<
    Record<string, OptionOverrideValue>
  >({});
  const [showAllQuestions, setShowAllQuestions] = useState(false);
  const [focusedQuestion, setFocusedQuestion] = useState<number | null>(null);
  const [mobilePane, setMobilePane] = useState<"inspect" | "preview">("inspect");

  // 4-corner manual recovery for FAILED scans
  const [manualCorners, setManualCorners] = useState<Array<[number, number]>>([]);
  const [isReprocessing, setIsReprocessing] = useState(false);

  useEffect(() => {
    if (!activeScan) return;
    setRollInput(activeScan.studentRoll || "");
    setNameInput(activeScan.studentName || "");
    setSetCodeInput(activeScan.setCode || "");
    setQuestionOverrides({});
    setManualCorners([]);
    setShowAllQuestions(false);
    setFocusedQuestion(null);
    setMobilePane(activeScan.status === "FAILED" ? "preview" : "inspect");
  }, [activeScan?.id]);

  const overrideMutation = useMutation(
    trpc.omr.overrideScanResult.mutationOptions({
      onSuccess: () => {
        toast.success("খাতাটি যাচাই ও সংরক্ষণ করা হয়েছে!");
        queryClient.invalidateQueries({ queryKey: [["omr"]] });
        onUpdated();
      },
      onError: (err) => toast.error(err.message),
    }),
  );

  const deleteMutation = useMutation(
    trpc.omr.deleteScanRecord.mutationOptions({
      onSuccess: () => {
        toast.success("স্ক্যান রেকর্ডটি মুছে ফেলা হয়েছে।");
        queryClient.invalidateQueries({ queryKey: [["omr"]] });
        onSelectScan(null);
        onUpdated();
      },
      onError: (err) => toast.error(err.message),
    }),
  );

  const handleSaveVerification = () => {
    if (!activeScan) return;
    overrideMutation.mutate({
      scanId: activeScan.id,
      studentRoll: rollInput.trim() || null,
      studentName: nameInput.trim() || null,
      setCode: setCodeInput.trim() || null,
      questionOverrides,
      markVerified: true,
    });
  };

  const handleImageCornerClick = (e: React.MouseEvent<HTMLImageElement>) => {
    if (!activeScan || activeScan.status !== "FAILED") return;
    if (manualCorners.length >= 4) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    setManualCorners((prev) => [...prev, [Number(x.toFixed(4)), Number(y.toFixed(4))]]);
  };

  const handleManualReprocess = async () => {
    if (!activeScan || !activeScan.previewImage || manualCorners.length !== 4) {
      toast.error("অনুগ্রহ করে ছবির ৪টি কোণায় (TL, TR, BR, BL) ক্লিক করুন।");
      return;
    }

    setIsReprocessing(true);
    try {
      const resp = await fetch(activeScan.previewImage);
      const blob = await resp.blob();
      const file = new File([blob], activeScan.sourceFilename || "manual.jpg", {
        type: blob.type || "image/jpeg",
      });

      const formData = new FormData();
      formData.append("sessionId", sessionId);
      formData.append("replaceScanId", activeScan.id);
      formData.append("manualCornersJson", JSON.stringify(manualCorners));
      formData.append("files", file);

      const res = await fetch("/api/omr/scan", {
        method: "POST",
        body: formData,
      });
      const body = await res.json();
      if (!res.ok) {
        throw new Error(body?.error || "পুনরায় স্ক্যান ব্যর্থ হয়েছে।");
      }

      toast.success("ম্যানুয়াল ক্যালিব্রেশনসহ পুনরায় স্ক্যান সম্পন্ন!");
      setManualCorners([]);
      queryClient.invalidateQueries({ queryKey: [["omr"]] });
      onUpdated();
    } catch (err: any) {
      toast.error(err?.message || "পুনরায় স্ক্যান করতে সমস্যা হয়েছে।");
    } finally {
      setIsReprocessing(false);
    }
  };

  if (scans.length === 0) {
    return (
      <div className="rounded-2xl border bg-card p-10 text-center text-sm text-muted-foreground">
        এখনো কোনো OMR খাতা স্ক্যান করা হয়নি।
      </div>
    );
  }

  const questions: any[] = Array.isArray(activeScan?.detectedData?.questions)
    ? activeScan.detectedData.questions
    : [];

  const visibleQuestions = showAllQuestions
    ? questions
    : questions.filter(
        (q) =>
          q.questionNumber === focusedQuestion ||
          q.status === "AMBIGUOUS" ||
          q.status === "MULTI_MARK" ||
          Boolean(questionOverrides[String(q.questionNumber)]),
      );

  const rollCrop: string | null = activeScan?.detectedData?.rollCropBase64 || null;
  const singleWrongCount = activeScan
    ? Math.max(0, activeScan.wrongCount - activeScan.multiMarkedCount)
    : 0;

  const activeScanIndex = activeScan
    ? scans.findIndex((s) => s.id === activeScan.id)
    : -1;

  const formatScanShortLabel = (scan: OmrScanItem) =>
    scan.studentRoll
      ? `রোল: ${toBengaliDigits(scan.studentRoll)}`
      : `${scan.sourceFilename} (পৃ. ${toBengaliDigits(scan.pageNumber)})`;

  const renderFailedRecoveryControls = () => (
    <div className="space-y-4">
      <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 flex items-start gap-2.5 text-xs">
        <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-rose-700 dark:text-rose-300">
            স্বয়ংক্রিয় মার্কার শনাক্ত করা যায়নি
          </p>
          <p className="text-muted-foreground mt-0.5">
            ছবিতে পর্যায়ক্রমে ৪টি ArUco কর্নারে ক্লিক/ট্যাপ করুন:{" "}
            <strong>{CORNER_LABELS.join(" → ")}</strong>
          </p>
        </div>
      </div>

      <div className="text-xs space-y-1.5">
        <div className="font-semibold">
          নির্বাচিত কোণা: {toBengaliDigits(manualCorners.length)} / ৪
        </div>
        {manualCorners.length < 4 && (
          <p className="text-indigo-600 font-medium">
            পরবর্তী ক্লিক করুন: {CORNER_LABELS[manualCorners.length]}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setManualCorners([])}
          className="gap-1.5 h-10 sm:h-9 rounded-xl"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          রিসেট
        </Button>
        <Button
          type="button"
          disabled={manualCorners.length !== 4 || isReprocessing}
          onClick={handleManualReprocess}
          className="bg-indigo-600 hover:bg-indigo-700 text-white gap-1.5 h-10 sm:h-9 rounded-xl flex-1 sm:flex-none"
        >
          {isReprocessing ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Crosshair className="w-4 h-4" />
          )}
          পুনরায় স্ক্যান করুন
        </Button>
      </div>
    </div>
  );

  return (
    <div className="space-y-3.5">
      {/* All Verified Celebration & Next-Step Banner */}
      {scans.length > 0 && reviewScans.length === 0 && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="size-8 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="size-4.5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-emerald-800 dark:text-emerald-300 font-headline">
                সব খাতা যাচাই সম্পন্ন!
              </p>
              <p className="text-[11px] text-emerald-700/80 dark:text-emerald-300/80 font-body">
                মোট {toBengaliDigits(scans.length)}টি খাতার কোনো রিভিউ বাকি নেই। নিচ থেকে যেকোনো খাতা চাইলে পুনরায় দেখতে পারবেন।
              </p>
            </div>
          </div>

          {onGoToResults && (
            <Button
              type="button"
              size="sm"
              onClick={onGoToResults}
              className="h-9 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-headline font-bold text-xs gap-1.5 shrink-0 cursor-pointer"
            >
              <BarChart3 className="size-3.5" />
              <span>ফলাফল ও মেরিট লিস্ট দেখুন</span>
              <ArrowRight className="size-3.5" />
            </Button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left Queue Selector (compact Prev/Dropdown/Next on mobile, vertical sidebar on lg+) */}
      <div className="lg:col-span-3 min-w-0 rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card shadow-xs p-3 sm:p-3.5 space-y-2.5 lg:max-h-[760px] lg:overflow-y-auto">
        <div className="flex items-center justify-between pb-2 border-b border-border/60 text-xs font-bold font-headline">
          <span>রিভিউ বাকি ({toBengaliDigits(reviewScans.length)})</span>
          <span className="text-muted-foreground font-normal font-solaiman">
            {activeScanIndex >= 0
              ? `${toBengaliDigits(activeScanIndex + 1)} / ${toBengaliDigits(scans.length)}`
              : `মোট ${toBengaliDigits(scans.length)}`}
          </span>
        </div>

        {/* Mobile Compact Sheet Switcher */}
        <div className="flex items-center gap-1.5 lg:hidden">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="পূর্ববর্তী খাতা"
            disabled={activeScanIndex <= 0}
            onClick={() => {
              const prev = scans[activeScanIndex - 1];
              if (prev) onSelectScan(prev.id);
            }}
            className="h-9 w-9 shrink-0 rounded-xl"
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>

          <Select
            value={activeScan?.id || ""}
            onValueChange={(val) => onSelectScan(val)}
          >
            <SelectTrigger className="h-9 flex-1 min-w-0 rounded-xl text-xs font-solaiman">
              <SelectValue placeholder="খাতা নির্বাচন করুন" />
            </SelectTrigger>
            <SelectContent>
              {scans.map((scan) => {
                const statusLabel =
                  scan.status === "FAILED"
                    ? "ব্যর্থ"
                    : scan.status === "NEEDS_REVIEW"
                      ? "রিভিউ"
                      : "যাচাইকৃত";
                return (
                  <SelectItem key={scan.id} value={scan.id} className="text-xs font-solaiman">
                    {formatScanShortLabel(scan)} • {statusLabel}
                    {scan.status !== "FAILED" ? ` (${toBengaliDigits(scan.score)})` : ""}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>

          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="পরবর্তী খাতা"
            disabled={activeScanIndex < 0 || activeScanIndex >= scans.length - 1}
            onClick={() => {
              const next = scans[activeScanIndex + 1];
              if (next) onSelectScan(next.id);
            }}
            className="h-9 w-9 shrink-0 rounded-xl"
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>

        {/* Desktop Vertical Queue Sidebar */}
        <div className="hidden lg:flex lg:flex-col gap-2">
          {scans.map((scan) => {
            const isSelected = activeScan?.id === scan.id;
            return (
              <button
                key={scan.id}
                type="button"
                onClick={() => onSelectScan(scan.id)}
                className={`w-full text-left rounded-xl border p-2.5 text-xs transition-colors cursor-pointer space-y-1 ${
                  isSelected
                    ? "border-primary/40 bg-primary/10"
                    : "border-slate-200/60 dark:border-white/[0.06] hover:bg-muted/40"
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-semibold truncate font-solaiman">
                    {formatScanShortLabel(scan)}
                  </span>
                  {scan.status === "FAILED" ? (
                    <Badge variant="destructive" className="text-[10px] px-1.5 shrink-0">
                      ব্যর্থ
                    </Badge>
                  ) : scan.status === "NEEDS_REVIEW" ? (
                    <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30 text-[10px] px-1.5 shrink-0">
                      রিভিউ
                    </Badge>
                  ) : (
                    <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-[10px] px-1.5 shrink-0">
                      যাচাইকৃত
                    </Badge>
                  )}
                </div>
                <div className="text-[11px] text-muted-foreground truncate font-solaiman">
                  {scan.status === "FAILED"
                    ? "৪ কোণার মার্কার পাওয়া যায়নি"
                    : `নম্বর: ${toBengaliDigits(scan.score)} • সঠিক ${toBengaliDigits(scan.correctCount)} • ভুল ${toBengaliDigits(scan.wrongCount)}`}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Scan Inspector */}
      {activeScan && (
        <div className="lg:col-span-9 min-w-0 space-y-3">
          {/* Mobile / Tablet Pane Switcher: Correction vs Full Sheet Image */}
          {activeScan.status !== "FAILED" && (
            <div className="xl:hidden grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-muted/60 border border-slate-200/70 dark:border-white/[0.06]">
              <button
                type="button"
                onClick={() => setMobilePane("inspect")}
                className={`py-2 px-3 rounded-lg text-xs font-bold font-headline flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  mobilePane === "inspect"
                    ? "bg-card text-foreground shadow-xs border border-slate-200/80 dark:border-white/[0.08]"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                <span>সংশোধন ও নম্বর</span>
              </button>
              <button
                type="button"
                onClick={() => setMobilePane("preview")}
                className={`py-2 px-3 rounded-lg text-xs font-bold font-headline flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  mobilePane === "preview"
                    ? "bg-card text-foreground shadow-xs border border-slate-200/80 dark:border-white/[0.08]"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Eye className="w-3.5 h-3.5 shrink-0" />
                <span>মূল খাতা (ছবি)</span>
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            {/* Preview Image Pane */}
            <div
              className={`xl:col-span-6 rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card shadow-xs p-3 sm:p-3.5 space-y-2.5 min-w-0 ${
                activeScan.status === "FAILED" || mobilePane === "preview"
                  ? "block"
                  : "hidden xl:block"
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold truncate min-w-0">
                  {activeScan.sourceFilename} (পৃষ্ঠা {toBengaliDigits(activeScan.pageNumber)})
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => deleteMutation.mutate({ scanId: activeScan.id })}
                  className="text-destructive h-8 px-2 gap-1 text-xs shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="md:hidden">ডিলিট</span>
                  <span className="hidden md:inline">মুছুন</span>
                </Button>
              </div>

              {activeScan.status !== "FAILED" && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] bg-muted/40 rounded-lg px-2.5 py-1.5 border">
                  <span className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full border-2 border-emerald-500 bg-emerald-500/20" />
                    শনাক্তকৃত উত্তর
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full border-2 border-amber-500 bg-amber-500/20" />
                    অস্পষ্ট / কাটাকাটি
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full border-2 border-rose-600 bg-rose-600/20" />
                    একাধিক দাগ
                  </span>
                </div>
              )}

              {activeScan.previewImage ? (
                <div className="space-y-2.5">
                  <div className="relative border rounded-xl overflow-hidden bg-muted/30">
                    <img
                      src={activeScan.previewImage}
                      alt="OMR Scan Preview"
                      onClick={handleImageCornerClick}
                      className={`w-full h-auto block ${
                        activeScan.status === "FAILED" ? "cursor-crosshair" : ""
                      }`}
                    />
                    {activeScan.status === "FAILED" &&
                      manualCorners.map(([nx, ny], idx) => (
                        <div
                          key={idx}
                          style={{ left: `${nx * 100}%`, top: `${ny * 100}%` }}
                          className="absolute -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center border-2 border-white shadow font-solaiman"
                        >
                          {toBengaliDigits(idx + 1)}
                        </div>
                      ))}
                  </div>
                  {activeScan.detectedData?.multiPage?.pagePreviews?.["2"] &&
                    activeScan.detectedData.multiPage.pagePreviews["2"] !== activeScan.previewImage && (
                      <div className="border rounded-xl overflow-hidden bg-muted/30">
                        <div className="px-2.5 py-1 text-[10px] font-headline font-semibold bg-muted/60 border-b">
                          পৃষ্ঠা ২/২ প্রিভিউ (প্রশ্ন ৫১+)
                        </div>
                        <img
                          src={activeScan.detectedData.multiPage.pagePreviews["2"]}
                          alt="OMR Scan Page 2 Preview"
                          className="w-full h-auto block"
                        />
                      </div>
                    )}
                </div>
              ) : (
                <div className="h-52 sm:h-64 flex items-center justify-center text-xs text-muted-foreground border rounded-xl">
                  প্রিভিউ ছবি উপলব্ধ নেই।
                </div>
              )}

              {/* Mobile / Tablet inline recovery controls right below the failed scan preview */}
              {activeScan.status === "FAILED" && (
                <div className="xl:hidden pt-1">{renderFailedRecoveryControls()}</div>
              )}
            </div>

            {/* Action / Correction Pane */}
            <div
              className={`xl:col-span-6 rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card shadow-xs p-3.5 sm:p-4 space-y-4 xl:max-h-[760px] xl:overflow-y-auto min-w-0 ${
                activeScan.status !== "FAILED" && mobilePane === "inspect"
                  ? "block"
                  : "hidden xl:block"
              }`}
            >
              {activeScan.status === "FAILED" ? (
                renderFailedRecoveryControls()
              ) : (
              <>
                {/* Score & Breakdown Summary */}
                <div className="space-y-2 pb-2.5 border-b">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {activeScan.status === "VERIFIED" ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-500" />
                      )}
                      <span className="text-sm font-bold font-solaiman">
                        মোট নম্বর: {toBengaliDigits(activeScan.score)}
                      </span>
                    </div>
                    <span className="text-[11px] text-muted-foreground font-solaiman">
                      গড় নিশ্চয়তা: {toBengaliDigits(Math.round(activeScan.averageConfidence * 100))}%
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-semibold">
                      সঠিক: {toBengaliDigits(activeScan.correctCount)}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-700 dark:text-rose-300 font-semibold">
                      ভুল: {toBengaliDigits(singleWrongCount)}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-red-600/10 text-red-700 dark:text-red-300 font-semibold">
                      একাধিক দাগ: {toBengaliDigits(activeScan.multiMarkedCount)}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-300 font-semibold">
                      অস্পষ্ট: {toBengaliDigits(activeScan.ambiguousCount)}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-muted text-muted-foreground font-semibold">
                      ফাঁকা: {toBengaliDigits(activeScan.unansweredCount)}
                    </span>
                  </div>

                  {activeScan.reviewReasons.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {activeScan.reviewReasons.map((reason) => (
                        <Badge key={reason} variant="outline" className="text-[10px]">
                          {REASON_LABELS[reason] || reason}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                {/* Compact Q1..QN Visual Detection Matrix */}
                {questions.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-xs font-semibold">
                        সকল প্রশ্নের ফলাফল (ক্লিক করে সংশোধন করুন)
                      </span>
                      <div className="flex flex-wrap items-center gap-2 text-[10px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <span className="size-2 rounded-xs bg-emerald-500" />
                          সঠিক
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="size-2 rounded-xs bg-rose-500" />
                          ভুল
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="size-2 rounded-xs bg-amber-500" />
                          অস্পষ্ট
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="size-2 rounded-xs bg-muted-foreground/40" />
                          ফাঁকা
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-4 sm:grid-cols-6 xl:grid-cols-5 gap-1.5">
                      {questions.map((q) => {
                        const qKey = String(q.questionNumber);
                        const ov = questionOverrides[qKey];
                        const displayOpt = ov
                          ? ov === "BLANK"
                            ? "—"
                            : ov
                          : q.status === "MULTI_MARK"
                            ? (Array.isArray(q.markedOptions) && q.markedOptions.length > 0
                                ? q.markedOptions.join(",")
                                : "একাধিক")
                            : q.status === "AMBIGUOUS"
                              ? `?${q.bestGuess || ""}`
                              : q.selectedOption || "—";

                        const pillClass =
                          ov
                            ? "border-primary/50 bg-primary/15 text-primary"
                            : q.outcome === "CORRECT"
                              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                              : q.outcome === "MULTI_MARK"
                                ? "border-red-500/50 bg-red-500/15 text-red-700 dark:text-red-300"
                                : q.outcome === "WRONG"
                                  ? "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                                  : q.outcome === "AMBIGUOUS"
                                    ? "border-amber-500/60 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                    : "border-border bg-muted/40 text-muted-foreground";

                        return (
                          <button
                            key={q.questionNumber}
                            type="button"
                            onClick={() => {
                              setFocusedQuestion(q.questionNumber);
                              if (!showAllQuestions && q.status !== "AMBIGUOUS" && q.status !== "MULTI_MARK") {
                                setShowAllQuestions(true);
                              }
                            }}
                            title={`প্রশ্ন ${q.questionNumber}: শনাক্ত=${displayOpt}${q.expectedOption ? `, সঠিক উত্তর=${q.expectedOption}` : ""}`}
                            className={`rounded-lg border px-1.5 py-1 text-[10px] font-semibold flex items-center justify-between gap-0.5 cursor-pointer transition-all hover:scale-[1.03] ${pillClass}`}
                          >
                            <span>{toBengaliDigits(q.questionNumber)}</span>
                            <span className="truncate">{displayOpt}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Identity Fields + Roll Crop */}
                <div className="space-y-3 pt-2 border-t">
                  {rollCrop && (
                    <div className="rounded-lg border p-2 bg-muted/20">
                      <div className="text-[11px] font-semibold mb-1 text-amber-700 dark:text-amber-300">
                        রোল গ্রিড জুম (যাচাই করুন):
                      </div>
                      <img
                        src={`data:image/jpeg;base64,${rollCrop}`}
                        alt="Roll Grid Crop"
                        className="max-h-40 rounded border"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {hasRollNumber && (
                      <div className="space-y-1">
                        <Label className="text-xs">রোল নম্বর</Label>
                        <Input
                          value={rollInput}
                          onChange={(e) => setRollInput(e.target.value)}
                          placeholder="যেমন: 105382"
                          className="h-10 sm:h-8 text-xs font-mono"
                        />
                      </div>
                    )}

                    <div className={`space-y-1 ${hasRollNumber ? "sm:col-span-2" : "sm:col-span-3"}`}>
                      <Label className="text-xs">শিক্ষার্থীর নাম (ঐচ্ছিক)</Label>
                      <Input
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        placeholder="শিক্ষার্থীর নাম"
                        className="h-10 sm:h-8 text-xs"
                      />
                    </div>

                    {hasSetCode && (
                      <div className="space-y-1">
                        <Label className="text-xs font-headline">সেট কোড</Label>
                        <Select
                          value={setCodeInput || "NONE"}
                          onValueChange={(v) => setSetCodeInput(v === "NONE" ? "" : v)}
                        >
                          <SelectTrigger className="h-10 sm:h-8 rounded-lg text-xs font-body">
                            <SelectValue placeholder="-- নির্বাচন --" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="NONE" className="text-xs font-body">
                              -- নির্বাচন --
                            </SelectItem>
                            {OMR_OPTION_LABELS_BN.map((s) => (
                              <SelectItem key={s} value={s} className="text-xs font-body">
                                সেট {s}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>
                </div>

                {/* Flagged / All Questions Correction */}
                <div className="space-y-2.5 pt-2 border-t">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">
                      {showAllQuestions
                        ? `সকল প্রশ্ন (${toBengaliDigits(questions.length)})`
                        : `সংশয়পূর্ণ / একাধিক দাগ (${toBengaliDigits(visibleQuestions.length)})`}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowAllQuestions((v) => !v)}
                      className="h-7 text-xs"
                    >
                      {showAllQuestions ? "শুধু সংশয়পূর্ণ দেখুন" : "সকল প্রশ্ন দেখুন"}
                    </Button>
                  </div>

                  {visibleQuestions.length === 0 ? (
                    <div className="rounded-xl border bg-emerald-500/5 p-3 text-xs text-emerald-700 dark:text-emerald-300">
                      সবগুলো প্রশ্নের উত্তর পরিষ্কারভাবে শনাক্ত হয়েছে।
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {visibleQuestions.map((q) => {
                        const qKey = String(q.questionNumber);
                        const activeOverrideOrSingle =
                          questionOverrides[qKey] ??
                          q.overrideOption ??
                          (q.status === "SELECTED"
                            ? q.selectedOption
                            : q.status === "BLANK"
                              ? "BLANK"
                              : null);

                        return (
                          <div
                            key={q.questionNumber}
                            className={`rounded-xl border p-2.5 space-y-2 ${
                              focusedQuestion === q.questionNumber
                                ? "border-primary/40 bg-primary/5"
                                : "border-slate-200/80 dark:border-white/[0.06] bg-muted/15"
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold">
                                  প্রশ্ন {toBengaliDigits(q.questionNumber)}
                                </span>
                                {getOutcomeBadge(q)}
                              </div>
                              {q.expectedOption && (
                                <span className="text-[11px] text-muted-foreground">
                                  সঠিক উত্তর: <strong className="text-foreground">{q.expectedOption}</strong>
                                </span>
                              )}
                            </div>

                            {q.cropBase64 && (
                              <img
                                src={`data:image/jpeg;base64,${q.cropBase64}`}
                                alt={`Q${q.questionNumber} strip`}
                                className="h-10 w-auto rounded border bg-white"
                              />
                            )}

                            <div className="flex flex-wrap gap-1.5">
                              {OMR_OPTION_LABELS_BN.map((opt) => (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() =>
                                    setQuestionOverrides((prev) => ({
                                      ...prev,
                                      [qKey]: opt,
                                    }))
                                  }
                                  className={`px-3 py-1.5 sm:px-2.5 sm:py-1 rounded-lg text-xs border cursor-pointer transition-colors ${
                                    activeOverrideOrSingle === opt
                                      ? "bg-primary text-primary-foreground border-primary font-bold"
                                      : "bg-background border-slate-200/80 dark:border-white/[0.08] hover:bg-muted"
                                  }`}
                                >
                                  {opt}
                                </button>
                              ))}
                              <button
                                type="button"
                                onClick={() =>
                                  setQuestionOverrides((prev) => ({
                                    ...prev,
                                    [qKey]: "BLANK",
                                  }))
                                }
                                className={`px-3 py-1.5 sm:px-2.5 sm:py-1 rounded-lg text-xs border cursor-pointer transition-colors ${
                                  activeOverrideOrSingle === "BLANK"
                                    ? "bg-slate-700 text-white border-slate-700 font-bold"
                                    : "bg-background hover:bg-muted text-muted-foreground"
                                }`}
                              >
                                ফাঁকা
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t flex justify-end">
                  <Button
                    type="button"
                    onClick={handleSaveVerification}
                    disabled={overrideMutation.isPending}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 w-full sm:w-auto h-11 sm:h-10 rounded-xl font-headline font-bold"
                  >
                    {overrideMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                    যাচাই সম্পন্ন ও সংরক্ষণ করুন
                  </Button>
                </div>
              </>
            )}
          </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};
