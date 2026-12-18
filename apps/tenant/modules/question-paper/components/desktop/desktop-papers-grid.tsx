"use client";

import React from "react";
import Link from "next/link";
import {
  Sparkles,
  Download,
  Loader2,
  GraduationCap,
  Clock,
  FileQuestion,
  AlertTriangle,
  Plus,
} from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { toBengaliDigits } from "@/modules/subscription-plan/utils";
import {
  formatPaperDateBn,
  formatPaperDurationBn,
  type PaperActionCallbacks,
  type QuestionPaperItem,
} from "../shared/paper-helpers";
import { PaperActionMenu } from "../shared/paper-action-menu";

interface DesktopPapersGridProps extends PaperActionCallbacks {
  items: QuestionPaperItem[];
  isError: boolean;
}

export const DesktopPapersGrid: React.FC<DesktopPapersGridProps> = ({
  items,
  isError,
  ...actions
}) => {
  if (isError) {
    return (
      <div className="py-16 px-6 text-center space-y-2.5">
        <AlertTriangle className="h-10 w-10 mx-auto text-rose-500" />
        <p className="text-base font-bold text-foreground font-solaiman tracking-normal">
          প্রশ্নপত্রের তালিকা লোড করা যায়নি
        </p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="py-16 px-6 text-center space-y-3.5">
        <div className="mx-auto h-12 w-12 rounded-2xl bg-muted text-muted-foreground flex items-center justify-center">
          <FileQuestion className="h-6 w-6" />
        </div>
        <div className="space-y-1">
          <p className="text-base font-bold text-foreground font-solaiman tracking-normal">
            কোনো প্রশ্নপত্র পাওয়া যায়নি
          </p>
          <p className="text-sm text-muted-foreground font-body tracking-normal max-w-sm mx-auto">
            ফিল্টার পরিবর্তন করে দেখুন অথবা নতুন প্রশ্নপত্র তৈরি করুন।
          </p>
        </div>
        <Button
          asChild
          className="h-10 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold font-solaiman tracking-normal px-4 cursor-pointer"
        >
          <Link
            href="/question-papers/create"
            className="inline-flex items-center gap-1.5"
          >
            <Plus className="h-4 w-4" />
            <span>নতুন প্রশ্নপত্র তৈরি করুন</span>
          </Link>
        </Button>
      </div>
    );
  }

  const isAnyDownloading =
    actions.downloadingId !== null && actions.downloadingId !== undefined;

  return (
    <div className="p-5 grid grid-cols-2 lg:grid-cols-3 gap-4">
      {items.map((item) => {
        const isPublished = item.status === "Published";
        const isAnswerMode = Boolean(item.settings?.isAnswerMode);
        const isDownloading = actions.downloadingId === item.id;

        return (
          <article
            key={item.id}
            className="group rounded-2xl border border-border/70 bg-background/60 hover:bg-muted/20 hover:border-border p-4 flex flex-col justify-between gap-4 transition-colors"
          >
            <div className="space-y-3 min-w-0">
              {/* Top Badges + Menu */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="inline-flex items-center gap-1 rounded-lg border border-primary/20 bg-primary/8 px-2.5 py-1 text-xs font-semibold text-primary font-solaiman tracking-normal truncate">
                    <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{item.className}</span>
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
                <div className="flex items-center gap-2">
                  <Link
                    href={`/question-papers/${item.id}/builder`}
                    className="text-[15px] font-bold text-foreground group-hover:text-primary font-solaiman tracking-normal leading-snug line-clamp-2 transition-colors"
                  >
                    {item.title}
                  </Link>
                </div>
                <p className="text-xs text-muted-foreground font-body tracking-normal truncate">
                  {item.examName}
                  {isAnswerMode ? " · উত্তরপত্র" : ""}
                </p>
              </div>

              {/* Metadata */}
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
            </div>

            {/* Footer Actions */}
            <div className="pt-3 border-t border-border/50 flex items-center gap-2">
              <Link
                href={`/question-papers/${item.id}/builder`}
                className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-xl border border-primary/30 bg-primary/10 hover:bg-primary hover:text-primary-foreground text-primary text-xs font-bold font-solaiman tracking-normal transition-colors"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>বিল্ডার খুলুন</span>
              </Link>

              {actions.onDownload && (
                <button
                  type="button"
                  disabled={isAnyDownloading}
                  onClick={() => actions.onDownload?.(item.id, item.title)}
                  className="h-9 px-3 rounded-xl border border-border/70 bg-card hover:bg-muted/60 text-foreground inline-flex items-center justify-center gap-1.5 text-xs font-semibold font-solaiman transition-colors disabled:opacity-50 cursor-pointer shrink-0"
                  title="PDF ডাউনলোড করুন"
                >
                  {isDownloading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                  ) : (
                    <Download className="h-3.5 w-3.5 text-muted-foreground" />
                  )}
                  <span>PDF</span>
                </button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
};
