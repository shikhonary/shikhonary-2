"use client";

import React, { useMemo } from "react";
import { getPaperMcqSummary, toBengaliDigits } from "@workspace/utils";
import { useQuestionPaperById } from "@/modules/question-paper/services/use-question-paper";
import { toast } from "@workspace/ui/components/sonner";
import { useBuilderStore } from "../../../../store/use-builder-store";
import { useDownloadPaper } from "../../../../hooks/use-download-paper";
import { Button } from "@workspace/ui/components/button";
import { Label } from "@workspace/ui/components/label";
import { Switch } from "@workspace/ui/components/switch";
import { AlertTriangle, CheckSquare2, Columns, Download, Info, Layers, Loader2, Lock, UserCheck } from "lucide-react";

export const OMRSettingsCard: React.FC = () => {
  const settings = useBuilderStore((state) => state.settings);
  const paperId = useBuilderStore((state) => state.paperId);
  const storeIsPublished = useBuilderStore((state) => state.isPublished);
  const toggleOMRSheet = useBuilderStore((state) => state.toggleOMRSheet);
  const setOMRSetting = useBuilderStore((state) => state.setOMRSetting);
  const { isDownloading } = useDownloadPaper();
  const { data: paperQuery } = useQuestionPaperById(paperId || "");
  const isPublished = storeIsPublished || paperQuery?.status === "Published";

  const mcqSummary = useMemo(() => getPaperMcqSummary(paperQuery), [paperQuery]);

  const handleToggleOmr = (checked: boolean) => {
    if (checked && paperQuery && !mcqSummary.hasAnyMcqSetup) {
      toast.warning("এই প্রশ্নপত্রে কোনো MCQ নেই — OMR শিট যুক্ত করতে আগে MCQ বিভাগ বা প্রশ্ন যোগ করুন।");
      return;
    }

    if (checked && paperQuery && mcqSummary.plannedMcqs > 0 && mcqSummary.placedMcqs === 0) {
      toast.info(
        `নির্ধারিত ${toBengaliDigits(mcqSummary.plannedMcqs)}টি MCQ অনুযায়ী OMR প্রিভিউ যুক্ত হয়েছে।`,
      );
    }

    toggleOMRSheet(checked);
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-card p-4 shadow-xs space-y-4">
      {/* Card Header */}
      <div className="flex items-center gap-2.5 pb-1 border-b border-border/60">
        <div className="size-7 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-200/50 dark:border-indigo-800/30">
          <CheckSquare2 className="w-3.5 h-3.5" />
        </div>
        <div>
          <h3 className="font-headline font-bold text-xs sm:text-sm text-foreground">
            OMR শিট সেটিংস
          </h3>
          <p className="text-[11px] text-muted-foreground font-body">
            স্বয়ংক্রিয় OMR শিট যোগ করুন
          </p>
        </div>
      </div>

      {/* Main OMR Toggle */}
      <div className="flex items-center justify-between">
        <div>
          <Label htmlFor="omr-toggle" className="text-xs sm:text-sm font-semibold text-foreground font-headline block cursor-pointer">
            OMR শিট যুক্ত করুন
          </Label>
          <span className="text-[11px] text-muted-foreground font-body">
            প্রশ্নপত্রের শেষে OMR শিট যোগ হবে
          </span>
        </div>
        <Switch 
          id="omr-toggle"
          checked={settings.showOMRSheet}
          onCheckedChange={handleToggleOmr}
          className="data-[state=checked]:bg-indigo-600 cursor-pointer"
        />
      </div>

      {/* Warning when paper has no MCQ distribution / questions */}
      {paperQuery && !mcqSummary.hasAnyMcqSetup && (
        <div className="rounded-xl border border-rose-200/80 dark:border-rose-900/50 bg-rose-50/70 dark:bg-rose-950/30 px-3 py-2 flex items-start gap-2 text-[11px] text-rose-800 dark:text-rose-200 font-body">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
          <span>
            এই প্রশ্নপত্রে কোনো MCQ নেই। OMR শিট ব্যবহার করতে আগে MCQ বিভাগ বা প্রশ্ন যুক্ত করুন।
          </span>
        </div>
      )}

      {/* Info notice when MCQ distribution is planned but no questions picked yet */}
      {settings.showOMRSheet && paperQuery && mcqSummary.plannedMcqs > 0 && mcqSummary.placedMcqs === 0 && (
        <div className="rounded-xl border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/30 px-3 py-2 flex items-start gap-2 text-[11px] text-amber-800 dark:text-amber-200 font-body">
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <span>
            নির্ধারিত {toBengaliDigits(mcqSummary.plannedMcqs)}টি MCQ অনুযায়ী প্রিভিউ দেখাচ্ছে — ভেরিফিকেশনের আগে প্রশ্নগুলো যুক্ত করুন।
          </span>
        </div>
      )}

      {settings.showOMRSheet && (
        <div className="pt-3 border-t border-border/60 space-y-3.5 animate-in fade-in-50 duration-200">
          {/* OMR Columns */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-muted-foreground font-headline">
              OMR কলাম
            </Label>
            <div className="grid grid-cols-3 gap-2">
              {[2, 3, 4].map((cols) => {
                const isSelected = settings.omrSettings?.columns === cols;
                return (
                  <button
                    key={cols}
                    type="button"
                    onClick={() => setOMRSetting('columns', cols)}
                    className={`py-2 px-2.5 text-xs rounded-xl font-headline transition-all cursor-pointer border flex items-center justify-between ${
                      isSelected
                        ? "bg-indigo-50/80 dark:bg-indigo-950/60 border-indigo-500 text-indigo-950 dark:text-indigo-200 font-bold shadow-2xs"
                        : "bg-muted/30 hover:bg-muted/60 text-muted-foreground border-slate-200/60 dark:border-white/[0.06] hover:text-foreground"
                    }`}
                  >
                    <div className="flex items-center gap-1">
                      <Columns className="w-3 h-3 opacity-70" />
                      <span>{cols} কলাম</span>
                    </div>
                    <span className={`size-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                      isSelected
                        ? "border-indigo-600 dark:border-indigo-400"
                        : "border-slate-300 dark:border-zinc-600"
                    }`}>
                      {isSelected && (
                        <span className="size-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Roll & Reg Grid */}
          <div className="flex items-center justify-between pt-1">
            <div>
              <div className="flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <Label htmlFor="roll-toggle" className="text-xs sm:text-sm font-semibold text-foreground font-headline cursor-pointer">
                  রোল ও রেজিঃ নম্বর গ্রিড
                </Label>
              </div>
              <span className="text-[11px] text-muted-foreground font-body pl-5">
                শিক্ষার্থীদের রোল ও রেজিঃ নম্বরের বাবল গ্রিড
              </span>
            </div>
            <Switch 
              id="roll-toggle"
              checked={Boolean(settings.omrSettings?.includeRollNumber)}
              onCheckedChange={(c) => setOMRSetting('includeRollNumber', c)}
              className="data-[state=checked]:bg-indigo-600 cursor-pointer"
            />
          </div>

          {/* Set Code Grid */}
          <div className="flex items-center justify-between pt-1">
            <div>
              <div className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <Label htmlFor="set-code-toggle" className="text-xs sm:text-sm font-semibold text-foreground font-headline cursor-pointer">
                  সেট কোড বাবল (ক/খ/গ/ঘ)
                </Label>
              </div>
              <span className="text-[11px] text-muted-foreground font-body pl-5">
                একাধিক প্রশ্ন সেটের জন্য সেট কোড বাবল যুক্ত করুন
              </span>
            </div>
            <Switch
              id="set-code-toggle"
              checked={Boolean(settings.omrSettings?.includeSetCode)}
              onCheckedChange={(c) => setOMRSetting('includeSetCode', c)}
              className="data-[state=checked]:bg-indigo-600 cursor-pointer"
            />
          </div>

          {/* Separate A4 OMR PDF Download */}
          <div className="pt-2 border-t border-border/60 space-y-2">
            {!isPublished && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5 flex items-start gap-2 text-[11px] text-amber-800 dark:text-amber-300 font-body">
                <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>
                  OMR ডাউনলোড করলে প্রশ্নপত্রটি পাবলিশ ও উত্তরপত্র কী স্থায়ীভাবে লক হবে।
                </span>
              </div>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                window.dispatchEvent(new CustomEvent("shikhonary:request-omr-download"))
              }
              disabled={isDownloading}
              className="w-full h-9 rounded-xl border-indigo-200/80 dark:border-indigo-800/50 bg-indigo-50/50 dark:bg-indigo-950/40 hover:bg-indigo-100/70 dark:hover:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 font-headline font-bold text-xs gap-1.5 cursor-pointer"
            >
              {isDownloading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>
                {isPublished
                  ? "OMR শিট ডাউনলোড (A4 PDF)"
                  : "পাবলিশ করে OMR ডাউনলোড"}
              </span>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
