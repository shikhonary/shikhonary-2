"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Lock, Copy, Download, Loader2 } from "lucide-react";
import { CanvasHistoryControls } from "../toolbar/canvas-history-controls";
import {
  CompletionProgressPill,
  type IncompleteDistSummary,
} from "./completion-progress-pill";

interface MobileStudioHeaderProps {
  paperId: string;
  paperTitle: string;
  paperStatus: string;
  saveStatus: string;
  hasUnsavedChanges: boolean;
  isDownloading: boolean;
  isPaperComplete: boolean;
  totalAddedQuestions: number;
  totalTargetQuestions: number;
  incompleteDistributions: IncompleteDistSummary[];
  showOMRSheet: boolean;
  onDownloadPdf: () => void;
  onDownloadOmr: () => void;
  onGenerateSets: () => void;
  onSaveAsTemplate: () => void;
}

export const MobileStudioHeader: React.FC<MobileStudioHeaderProps> = ({
  paperId,
  paperTitle,
  paperStatus,
  saveStatus,
  hasUnsavedChanges,
  isDownloading,
  isPaperComplete,
  totalAddedQuestions,
  totalTargetQuestions,
  incompleteDistributions,
  onDownloadPdf,
  onGenerateSets,
}) => {
  const isPublished = paperStatus === "Published";
  const saveDotColor =
    saveStatus === "saving"
      ? "bg-primary animate-pulse"
      : hasUnsavedChanges
      ? "bg-amber-500 animate-pulse"
      : saveStatus === "error"
      ? "bg-rose-500"
      : "bg-emerald-500";

  return (
    <div className="md:hidden shrink-0 print:hidden z-40 font-solaiman">
      {/* Row 1: Compact Studio Top Bar (Direct action buttons preserved) */}
      <header className="h-13 px-2.5 border-b border-border/70 bg-card flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <Link
            href="/question-papers"
            className="h-8.5 w-8.5 rounded-xl border border-border/70 bg-background text-foreground inline-flex items-center justify-center shrink-0"
            aria-label="প্রশ্নপত্র তালিকায় ফিরে যান"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>

          <div className="min-w-0 flex items-center gap-1.5">
            <span
              className={`h-2 w-2 rounded-full shrink-0 ${saveDotColor}`}
              title={
                hasUnsavedChanges
                  ? "অসংরক্ষিত পরিবর্তন"
                  : saveStatus === "saving"
                  ? "সেভ হচ্ছে"
                  : "সেভ হয়েছে"
              }
            />
            <h1 className="text-sm font-bold text-foreground tracking-normal truncate">
              {paperTitle}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <CanvasHistoryControls className="flex" />

          {/* Direct Generate Sets Icon Button */}
          <button
            type="button"
            onClick={onGenerateSets}
            aria-label="সেট তৈরি"
            title="সেট তৈরি"
            className="h-8.5 w-8.5 rounded-xl border border-border/70 bg-background text-foreground inline-flex items-center justify-center active:bg-muted cursor-pointer shrink-0"
          >
            <Copy
              className={`h-3.5 w-3.5 ${
                !isPaperComplete ? "text-amber-500" : "text-muted-foreground"
              }`}
            />
          </button>

          {/* Direct PDF Download Button */}
          <button
            type="button"
            onClick={onDownloadPdf}
            disabled={isDownloading}
            aria-label="PDF ডাউনলোড"
            title="PDF ডাউনলোড"
            className="h-8.5 px-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
          >
            {isDownloading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
            ) : (
              <Download className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>PDF</span>
          </button>
        </div>
      </header>

      {/* Row 2: Single Slim Status & Progress Strip */}
      {(totalTargetQuestions > 0 || isPublished) && (
        <div className="h-9 px-3 border-b border-border/60 bg-muted/25 flex items-center justify-between gap-2">
          <CompletionProgressPill
            paperId={paperId}
            totalAddedQuestions={totalAddedQuestions}
            totalTargetQuestions={totalTargetQuestions}
            isPaperComplete={isPaperComplete}
            incompleteDistributions={incompleteDistributions}
            compact
          />

          {isPublished && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
              <Lock className="h-3 w-3" />
              প্রকাশিত
            </span>
          )}
        </div>
      )}
    </div>
  );
};
