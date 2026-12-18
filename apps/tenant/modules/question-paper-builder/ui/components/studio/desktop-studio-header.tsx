"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Loader2,
  Save,
  Lock,
  PanelLeft,
  Sparkles,
  Copy,
  FileCheck2,
  Download,
} from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { CanvasHistoryControls } from "../toolbar/canvas-history-controls";
import {
  CompletionProgressPill,
  type IncompleteDistSummary,
} from "./completion-progress-pill";

interface DesktopStudioHeaderProps {
  paperId: string;
  paperTitle: string;
  paperStatus: string;
  saveStatus: string;
  hasUnsavedChanges: boolean;
  isManualSaving: boolean;
  isDownloading: boolean;
  isPaperComplete: boolean;
  totalAddedQuestions: number;
  totalTargetQuestions: number;
  incompleteDistributions: IncompleteDistSummary[];
  showOMRSheet: boolean;
  isInspectorOpen: boolean;
  isAiPanelOpen: boolean;
  onToggleInspector: () => void;
  onToggleAiPanel: () => void;
  onManualSave: () => void;
  onDownloadPdf: () => void;
  onDownloadOmr: () => void;
  onGenerateSets: () => void;
  onSaveAsTemplate: () => void;
}

export const DesktopStudioHeader: React.FC<DesktopStudioHeaderProps> = ({
  paperId,
  paperTitle,
  paperStatus,
  saveStatus,
  hasUnsavedChanges,
  isManualSaving,
  isDownloading,
  isPaperComplete,
  totalAddedQuestions,
  totalTargetQuestions,
  incompleteDistributions,
  showOMRSheet,
  isInspectorOpen,
  isAiPanelOpen,
  onToggleInspector,
  onToggleAiPanel,
  onManualSave,
  onDownloadPdf,
  onDownloadOmr,
  onGenerateSets,
}) => {
  const isPublished = paperStatus === "Published";
  const isSaving = saveStatus === "saving" || isManualSaving;

  return (
    <header className="hidden md:flex h-14 items-center justify-between gap-3 px-4 border-b border-border/70 bg-card shrink-0 print:hidden z-40 font-solaiman">
      {/* Left Zone: Back + Toggle Inspector + Title + Save Pill */}
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <Link
          href="/question-papers"
          className="h-9 w-9 rounded-xl border border-border/70 bg-background hover:bg-muted/60 text-muted-foreground hover:text-foreground inline-flex items-center justify-center transition-colors shrink-0"
          title="প্রশ্নপত্র তালিকায় ফিরে যান"
          aria-label="প্রশ্নপত্র তালিকায় ফিরে যান"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>

        {/* Tablet-only Settings Sheet Trigger (Settings sidebar is fixed on xl+ desktop) */}
        <button
          type="button"
          onClick={onToggleInspector}
          className={`xl:hidden h-9 w-9 rounded-xl border inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
            isInspectorOpen
              ? "bg-primary/10 text-primary border-primary/25"
              : "bg-background text-muted-foreground border-border/70 hover:text-foreground hover:bg-muted/60"
          }`}
          title="সেটিংস প্যানেল খুলুন"
          aria-label="সেটিংস প্যানেল খুলুন"
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        <div className="min-w-0 flex flex-col justify-center">
          <div className="flex items-center gap-2 min-w-0">
            <h1
              className="text-sm lg:text-[15px] font-bold text-foreground tracking-normal truncate max-w-[180px] lg:max-w-[260px] xl:max-w-[340px] leading-tight"
              title={paperTitle}
            >
              {paperTitle}
            </h1>
            {isPublished && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                <Lock className="h-3 w-3" />
                প্রকাশিত
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs leading-none mt-0.5">
            {isSaving ? (
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                <Loader2 className="h-3 w-3 animate-spin text-primary" />
                সেভ হচ্ছে...
              </span>
            ) : hasUnsavedChanges ? (
              <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                অসংরক্ষিত পরিবর্তন
              </span>
            ) : saveStatus === "error" ? (
              <span className="text-rose-600 dark:text-rose-400 font-semibold">
                সেভ হয়নি
              </span>
            ) : (
              <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                ✓ সেভ হয়েছে
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Center Zone: Live Completion Progress Pill */}
      <div className="hidden xl:flex items-center justify-center shrink-0">
        <CompletionProgressPill
          paperId={paperId}
          totalAddedQuestions={totalAddedQuestions}
          totalTargetQuestions={totalTargetQuestions}
          isPaperComplete={isPaperComplete}
          incompleteDistributions={incompleteDistributions}
        />
      </div>

      {/* Right Zone: Direct Action Buttons (Original Rendering Conditions + Updated Studio Style) */}
      <div className="flex items-center justify-end gap-1.5 lg:gap-2 shrink-0">
        <CanvasHistoryControls className="flex" />

        {/* Generate Sets */}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onGenerateSets}
          title="মাল্টিপল সেট তৈরি করুন"
          className="h-9 px-2.5 lg:px-3 rounded-xl border-border/70 bg-background hover:bg-muted/60 text-foreground text-xs font-bold gap-1.5 cursor-pointer shrink-0"
        >
          <Copy
            className={`h-3.5 w-3.5 shrink-0 ${
              !isPaperComplete ? "text-amber-500" : "text-muted-foreground"
            }`}
          />
          <span className="hidden lg:inline">সেট তৈরি</span>
        </Button>

        {/* Conditional Separate OMR Sheet PDF Download (same condition as before: settings.showOMRSheet) */}
        {showOMRSheet && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onDownloadOmr}
            disabled={isDownloading}
            title="শুধুমাত্র OMR উত্তরপত্র (A4 PDF) ডাউনলোড করুন"
            className="hidden xl:inline-flex h-9 px-3 rounded-xl border-emerald-500/30 bg-emerald-500/8 hover:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-xs font-bold gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
          >
            {isDownloading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
            ) : (
              <FileCheck2 className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>OMR ডাউনলোড</span>
          </Button>
        )}

        {/* PDF Download */}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onDownloadPdf}
          disabled={isDownloading}
          title="প্রশ্নপত্র PDF ডাউনলোড করুন"
          className="h-9 px-2.5 lg:px-3 rounded-xl border-border/70 bg-background hover:bg-muted/60 text-foreground text-xs font-bold gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
        >
          {isDownloading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary shrink-0" />
          ) : (
            <Download
              className={`h-3.5 w-3.5 shrink-0 ${
                !isPaperComplete ? "text-amber-500" : "text-primary"
              }`}
            />
          )}
          <span>PDF ডাউনলোড</span>
        </Button>

        {/* Save Button */}
        <Button
          type="button"
          size="sm"
          onClick={onManualSave}
          disabled={isSaving}
          title="পরিবর্তন সেভ করুন (Ctrl+S)"
          className="h-9 px-3 lg:px-3.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
        >
          {isSaving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
          ) : (
            <Save className="h-3.5 w-3.5 shrink-0" />
          )}
          <span>সেভ</span>
        </Button>

        {/* Tablet-only AI Sheet Trigger (AI sidebar is fixed on xl+ desktop) */}
        <button
          type="button"
          onClick={onToggleAiPanel}
          className={`xl:hidden h-9 px-2.5 rounded-xl border inline-flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer shrink-0 ${
            isAiPanelOpen
              ? "bg-primary/12 text-primary border-primary/30"
              : "bg-background text-foreground border-border/70 hover:bg-muted/60"
          }`}
          title="AI সহকারী খুলুন"
        >
          <Sparkles className="h-3.5 w-3.5 text-primary shrink-0" />
          <span>AI</span>
        </button>
      </div>
    </header>
  );
};
