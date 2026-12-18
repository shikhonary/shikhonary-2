"use client";

import React from "react";
import Link from "next/link";
import {
  Sparkles,
  Download,
  Loader2,
  GraduationCap,
  Clock,
} from "lucide-react";
import { toBengaliDigits } from "@/modules/subscription-plan/utils";
import {
  formatPaperDateBn,
  formatPaperDurationBn,
  type PaperActionCallbacks,
  type QuestionPaperItem,
} from "../shared/paper-helpers";
import { PaperActionMenu } from "../shared/paper-action-menu";

interface MobilePaperCardProps extends PaperActionCallbacks {
  item: QuestionPaperItem;
}

export const MobilePaperCard: React.FC<MobilePaperCardProps> = ({
  item,
  ...actions
}) => {
  const isPublished = item.status === "Published";
  const isAnswerMode = Boolean(item.settings?.isAnswerMode);
  const isDownloading = actions.downloadingId === item.id;
  const isAnyDownloading =
    actions.downloadingId !== null && actions.downloadingId !== undefined;

  return (
    <article className="rounded-2xl border border-border/70 bg-card p-4 space-y-3">
      {/* Top Row: Class + Status + Overflow Menu */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="inline-flex items-center gap-1 rounded-lg border border-primary/20 bg-primary/8 px-2.5 py-1 text-xs font-semibold text-primary font-solaiman tracking-normal truncate">
            <GraduationCap className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate max-w-[140px]">{item.className}</span>
          </span>
          <span
            className={`rounded-md border px-2 py-0.5 text-xs font-semibold font-solaiman tracking-normal shrink-0 ${
              isPublished
                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25"
                : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25"
            }`}
          >
            {isPublished ? "প্রকাশিত" : "খসড়া"}
          </span>
        </div>

        <PaperActionMenu item={item} {...actions} />
      </div>

      {/* Title & Exam Name */}
      <div className="space-y-1 min-w-0">
        <Link
          href={`/question-papers/${item.id}/builder`}
          className="text-[15px] font-bold text-foreground font-solaiman tracking-normal leading-snug line-clamp-2 block"
        >
          {item.title}
        </Link>
        <p className="text-xs text-muted-foreground font-body tracking-normal truncate">
          {item.examName}
          {isAnswerMode ? " · উত্তরপত্র" : ""}
        </p>
      </div>

      {/* Metadata Strip */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground font-solaiman tracking-normal">
        <span className="font-semibold text-foreground/90 tabular-nums">
          পূর্ণমান {toBengaliDigits(item.total)}
        </span>
        <span className="text-border">•</span>
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" />
          {formatPaperDurationBn(item.timeInMinutes)}
        </span>
        <span className="text-border">•</span>
        <span>{formatPaperDateBn(item.createdAt)}</span>
      </div>

      {/* Focused Footer Actions */}
      <div className="pt-3 border-t border-border/50 flex items-center gap-2">
        <Link
          href={`/question-papers/${item.id}/builder`}
          className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[42px] rounded-xl border border-primary/30 bg-primary/10 active:bg-primary active:text-primary-foreground text-primary text-xs font-bold font-solaiman tracking-normal transition-colors"
        >
          <Sparkles className="h-3.5 w-3.5 shrink-0" />
          <span>বিল্ডার খুলুন</span>
        </Link>

        {actions.onDownload && (
          <button
            type="button"
            disabled={isAnyDownloading}
            onClick={() => actions.onDownload?.(item.id, item.title)}
            className="min-h-[42px] px-3.5 rounded-xl border border-border/70 bg-background active:bg-muted text-foreground inline-flex items-center justify-center gap-1.5 text-xs font-semibold font-solaiman transition-colors disabled:opacity-50 cursor-pointer shrink-0"
            title="PDF ডাউনলোড করুন"
          >
            {isDownloading ? (
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
            ) : (
              <Download className="h-4 w-4 text-muted-foreground" />
            )}
            <span>PDF</span>
          </button>
        )}
      </div>
    </article>
  );
};
