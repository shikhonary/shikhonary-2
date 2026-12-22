"use client";

import React from "react";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ScanLine,
  Sparkles,
  XCircle,
} from "lucide-react";
import { toBengaliDigits } from "@workspace/utils";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";

export interface ScanResultSheetCard {
  scanId: string;
  sessionId?: string;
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
  passMarks?: number;
  totalQuestions?: number;
  paperTitle?: string;
  reviewReasons: string[];
  subjectBreakdown?: Array<{
    subjectName: string;
    score: number;
    maxMarks: number;
    correctCount: number;
    totalQuestions: number;
  }> | null;
}

export interface ScanResultSummaryData {
  totalPages: number;
  succeededPages: number;
  failedPages: number;
  quickVerify: boolean;
  sessionId?: string;
  sessionTitle?: string;
  creditsCharged?: number;
  cards: ScanResultSheetCard[];
}

interface OmrScanResultDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  summary: ScanResultSummaryData | null;
  onScanNext: () => void;
  onGoToReview: (scanId?: string, sessionId?: string) => void;
  onGoToResults: (scanId?: string, sessionId?: string) => void;
}

const REASON_LABELS: Record<string, string> = {
  BLURRY_IMAGE: "ছবি ঝাপসা",
  PARTIAL_FIDUCIALS: "আংশিক কর্নার মার্কার",
  QR_UNREADABLE: "QR অস্পষ্ট",
  ROLL_NEEDS_REVIEW: "রোল যাচাই প্রয়োজন",
  AMBIGUOUS_ANSWERS: "অস্পষ্ট / কাটাকাটি বৃত্ত",
  MULTI_MARKED_ANSWERS: "একাধিক বৃত্ত ভরাট",
  SET_CODE_NEEDS_REVIEW: "সেট কোড যাচাই প্রয়োজন",
  CORNER_MARKERS_NOT_FOUND: "৪ কোণার মার্কার পাওয়া যায়নি",
  INCOMPLETE_MULTI_PAGE: "অপর পাতা (১/২ বা ২/২) বাকি",
};

export const OmrScanResultDialog: React.FC<OmrScanResultDialogProps> = ({
  open,
  onOpenChange,
  summary,
  onScanNext,
  onGoToReview,
  onGoToResults,
}) => {
  if (!summary) return null;

  const cards = summary.cards;
  const needsReviewCards = cards.filter((c) => c.status !== "VERIFIED");
  const verifiedCards = cards.filter((c) => c.status === "VERIFIED");
  const hasReviewItems = needsReviewCards.length > 0 || summary.failedPages > 0;
  const firstReviewCard = needsReviewCards[0];
  const firstCard = cards[0];
  const targetSessionId =
    firstReviewCard?.sessionId || firstCard?.sessionId || summary.sessionId;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-1.25rem)] max-w-xl p-0 overflow-hidden rounded-2xl border-slate-200/80 dark:border-white/[0.08]">
        {/* Top Status Hero */}
        <div
          className={`px-5 pt-5 pb-4 border-b ${
            hasReviewItems
              ? "bg-amber-500/10 border-amber-500/20"
              : "bg-emerald-500/10 border-emerald-500/20"
          }`}
        >
          <DialogHeader className="space-y-1.5 text-left">
            <div className="flex items-center gap-2.5 pr-7">
              <div
                className={`size-9 rounded-xl flex items-center justify-center shrink-0 ${
                  hasReviewItems
                    ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                    : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                }`}
              >
                {hasReviewItems ? (
                  <AlertTriangle className="size-5" />
                ) : (
                  <CheckCircle2 className="size-5" />
                )}
              </div>
              <div className="min-w-0">
                <DialogTitle className="font-headline text-base sm:text-lg text-foreground leading-snug">
                  {hasReviewItems
                    ? "স্ক্যান সম্পন্ন — কিছু খাতা রিভিউ প্রয়োজন"
                    : "খাতা যাচাই সফলভাবে সম্পন্ন হয়েছে!"}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground font-body mt-0.5">
                  মোট {toBengaliDigits(summary.totalPages)}টি খাতা প্রক্রিয়াকরণ করা হয়েছে
                  {verifiedCards.length > 0 &&
                    ` • ${toBengaliDigits(verifiedCards.length)}টি যাচাইকৃত`}
                  {needsReviewCards.length > 0 &&
                    ` • ${toBengaliDigits(needsReviewCards.length)}টি রিভিউ বাকি`}
                </DialogDescription>
              </div>
            </div>

            {(summary.sessionTitle ||
              (typeof summary.creditsCharged === "number" &&
                summary.creditsCharged > 0)) && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {summary.sessionTitle && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-background/80 border border-border/60 px-2 py-0.5 text-[11px] font-medium text-foreground">
                    সেশন: {summary.sessionTitle}
                  </span>
                )}
                {typeof summary.creditsCharged === "number" &&
                  summary.creditsCharged > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-background/80 border border-border/60 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                      <Sparkles className="size-3 text-primary" />
                      {toBengaliDigits(summary.creditsCharged)} ক্রেডিট ব্যবহৃত
                    </span>
                  )}
              </div>
            )}
          </DialogHeader>
        </div>

        {/* Scrollable Sheet Result Cards */}
        <div className="px-5 py-4 max-h-[55vh] overflow-y-auto space-y-3">
          {cards.length === 0 ? (
            <div className="rounded-xl border border-border/70 bg-muted/20 p-4 text-center text-xs text-muted-foreground">
              {toBengaliDigits(summary.totalPages)}টি খাতা প্রসেস হয়েছে। বিস্তারিত দেখতে নিচের বাটনে ক্লিক করুন।
            </div>
          ) : (
            cards.map((card) => {
              const isFailed = card.status === "FAILED";
              const isReview = card.status === "NEEDS_REVIEW";
              const isPassed =
                !isFailed &&
                typeof card.passMarks === "number" &&
                card.passMarks > 0
                  ? card.score >= card.passMarks
                  : null;
              const flaggedCount =
                (card.multiMarkedCount || 0) + (card.ambiguousCount || 0);

              return (
                <div
                  key={card.scanId}
                  className={`rounded-xl border p-3.5 space-y-3 ${
                    isFailed
                      ? "border-rose-500/30 bg-rose-500/5"
                      : isReview
                        ? "border-amber-500/30 bg-amber-500/5"
                        : "border-emerald-500/25 bg-card"
                  }`}
                >
                  {/* Card Header: Student Roll / File + Status + Score */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-bold font-solaiman text-foreground">
                          {card.studentRoll
                            ? `রোল: ${toBengaliDigits(card.studentRoll)}`
                            : `${card.sourceFilename} (পৃ. ${toBengaliDigits(card.pageNumber)})`}
                        </span>
                        {card.setCode && (
                          <Badge
                            variant="secondary"
                            className="text-[10px] px-1.5 py-0 h-5 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-0"
                          >
                            সেট {card.setCode}
                          </Badge>
                        )}
                        {isPassed !== null && (
                          <Badge
                            variant="secondary"
                            className={`text-[10px] px-1.5 py-0 h-5 border-0 ${
                              isPassed
                                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                            }`}
                          >
                            {isPassed ? "উত্তীর্ণ" : "অনুত্তীর্ণ"}
                          </Badge>
                        )}
                      </div>
                      {card.paperTitle && (
                        <p className="text-[11px] text-muted-foreground truncate">
                          {card.paperTitle}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col items-end shrink-0 gap-1">
                      {!isFailed ? (
                        <div className="text-right leading-none">
                          <span className="text-lg font-extrabold font-solaiman text-primary tabular-nums">
                            {toBengaliDigits(card.score)}
                          </span>
                          {typeof card.totalQuestions === "number" &&
                            card.totalQuestions > 0 && (
                              <span className="text-xs text-muted-foreground font-solaiman">
                                {" "}
                                / {toBengaliDigits(card.totalQuestions)}
                              </span>
                            )}
                        </div>
                      ) : null}

                      {isFailed ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-500/15 text-rose-600 dark:text-rose-400">
                          <XCircle className="size-3" />
                          ব্যর্থ
                        </span>
                      ) : isReview ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300">
                          <AlertTriangle className="size-3" />
                          রিভিউ প্রয়োজন
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="size-3" />
                          যাচাইকৃত
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Color-coded Stats Breakdown */}
                  {!isFailed ? (
                    <div
                      className={`grid gap-2 text-center ${
                        flaggedCount > 0 ? "grid-cols-4" : "grid-cols-3"
                      }`}
                    >
                      <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 py-1.5 px-2">
                        <div className="text-[10px] text-emerald-700/80 dark:text-emerald-300/80 font-medium">
                          সঠিক
                        </div>
                        <div className="text-sm font-bold text-emerald-700 dark:text-emerald-300 font-solaiman tabular-nums">
                          {toBengaliDigits(card.correctCount)}
                        </div>
                      </div>
                      <div className="rounded-lg bg-rose-500/10 border border-rose-500/20 py-1.5 px-2">
                        <div className="text-[10px] text-rose-700/80 dark:text-rose-300/80 font-medium">
                          ভুল
                        </div>
                        <div className="text-sm font-bold text-rose-700 dark:text-rose-300 font-solaiman tabular-nums">
                          {toBengaliDigits(card.wrongCount)}
                        </div>
                      </div>
                      <div className="rounded-lg bg-muted/60 border border-border/60 py-1.5 px-2">
                        <div className="text-[10px] text-muted-foreground font-medium">
                          উত্তরহীন
                        </div>
                        <div className="text-sm font-bold text-foreground font-solaiman tabular-nums">
                          {toBengaliDigits(card.unansweredCount)}
                        </div>
                      </div>
                      {flaggedCount > 0 && (
                        <div className="rounded-lg bg-amber-500/10 border border-amber-500/25 py-1.5 px-2">
                          <div className="text-[10px] text-amber-700/80 dark:text-amber-300/80 font-medium">
                            অস্পষ্ট
                          </div>
                          <div className="text-sm font-bold text-amber-700 dark:text-amber-300 font-solaiman tabular-nums">
                            {toBengaliDigits(flaggedCount)}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-rose-700 dark:text-rose-300 font-body">
                      ৪ কোণার মার্কার স্পষ্টভাবে শনাক্ত হয়নি। রিভিউ ধাপ থেকে ৪ কোণায় ক্লিক করে সহজেই খাতাটি রিকভার করতে পারবেন।
                    </p>
                  )}

                  {/* Review Reasons */}
                  {card.reviewReasons.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {card.reviewReasons.map((reason) => (
                        <span
                          key={reason}
                          className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/25 text-[10px] font-medium text-amber-800 dark:text-amber-300"
                        >
                          {REASON_LABELS[reason] || reason}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Subject Breakdown (Multi-subject papers) */}
                  {card.subjectBreakdown && card.subjectBreakdown.length > 1 && (
                    <div className="flex flex-wrap gap-1.5 pt-1 border-t border-border/50">
                      {card.subjectBreakdown.map((sb) => (
                        <span
                          key={sb.subjectName}
                          className="inline-flex items-center px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 text-[10px] font-medium"
                        >
                          {sb.subjectName}: {toBengaliDigits(sb.score)}/
                          {toBengaliDigits(sb.maxMarks)}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Individual quick link when multiple cards */}
                  {cards.length > 1 && (
                    <div className="pt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          onOpenChange(false);
                          if (card.status === "VERIFIED") {
                            onGoToResults(card.scanId, card.sessionId);
                          } else {
                            onGoToReview(card.scanId, card.sessionId);
                          }
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline cursor-pointer"
                      >
                        <span>
                          {card.status === "VERIFIED"
                            ? "ফলাফলে দেখুন"
                            : "এই খাতাটি রিভিউ করুন"}
                        </span>
                        <ArrowRight className="size-3" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Crystal-Clear Footer Actions */}
        <DialogFooter className="px-5 py-3.5 border-t border-border/70 bg-muted/20 flex-col-reverse sm:flex-row gap-2 sm:justify-between sm:items-center">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              onOpenChange(false);
              onScanNext();
            }}
            className="h-10 rounded-xl font-headline font-bold text-xs gap-1.5 w-full sm:w-auto cursor-pointer"
          >
            <ScanLine className="size-4" />
            <span>পরবর্তী খাতা স্ক্যান করুন</span>
          </Button>

          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            {hasReviewItems && verifiedCards.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  onOpenChange(false);
                  onGoToResults(firstCard?.scanId, targetSessionId);
                }}
                className="h-10 rounded-xl font-headline font-bold text-xs gap-1.5 w-full sm:w-auto cursor-pointer"
              >
                <BarChart3 className="size-4" />
                <span>মেরিট লিস্ট</span>
              </Button>
            )}

            {hasReviewItems ? (
              <Button
                type="button"
                onClick={() => {
                  onOpenChange(false);
                  onGoToReview(firstReviewCard?.scanId, targetSessionId);
                }}
                className="h-10 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-headline font-bold text-xs gap-1.5 w-full sm:w-auto cursor-pointer shadow-sm"
              >
                <AlertTriangle className="size-4" />
                <span>রিভিউ ও সংশোধন করুন</span>
                <ArrowRight className="size-3.5" />
              </Button>
            ) : (
              <Button
                type="button"
                onClick={() => {
                  onOpenChange(false);
                  onGoToResults(firstCard?.scanId, targetSessionId);
                }}
                className="h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-headline font-bold text-xs gap-1.5 w-full sm:w-auto cursor-pointer shadow-sm"
              >
                <BarChart3 className="size-4" />
                <span>মেরিট লিস্ট দেখুন</span>
                <ArrowRight className="size-3.5" />
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
