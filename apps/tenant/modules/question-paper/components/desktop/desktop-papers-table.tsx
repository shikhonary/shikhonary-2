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

interface DesktopPapersTableProps extends PaperActionCallbacks {
  items: QuestionPaperItem[];
  isError: boolean;
}

export const DesktopPapersTable: React.FC<DesktopPapersTableProps> = ({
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
        <p className="text-sm text-muted-foreground font-body tracking-normal">
          অনুগ্রহ করে পেজটি রিফ্রেশ করুন অথবা কিছুক্ষণ পর আবার চেষ্টা করুন।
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
          <p className="text-sm text-muted-foreground font-body tracking-normal max-w-sm mx-auto leading-relaxed">
            ফিল্টার পরিবর্তন করে দেখুন অথবা নতুন প্রশ্নপত্র তৈরি শুরু করুন।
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
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-border/60 bg-muted/15 text-xs font-bold text-muted-foreground font-solaiman tracking-normal">
            <th className="py-3 px-5">প্রশ্নপত্র</th>
            <th className="py-3 px-4">শ্রেণি</th>
            <th className="py-3 px-4">পূর্ণমান ও সময়</th>
            <th className="py-3 px-4">স্ট্যাটাস</th>
            <th className="py-3 px-4">তারিখ</th>
            <th className="py-3 px-5 text-right">অ্যাকশন</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/50">
          {items.map((item) => {
            const isPublished = item.status === "Published";
            const isAnswerMode = Boolean(item.settings?.isAnswerMode);
            const isDownloading = actions.downloadingId === item.id;

            return (
              <tr
                key={item.id}
                className="group hover:bg-muted/25 transition-colors"
              >
                {/* Paper Title & Exam Name */}
                <td className="py-4 px-5 max-w-md">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className={`mt-2 h-2.5 w-2.5 rounded-full shrink-0 ${
                        isPublished ? "bg-emerald-500" : "bg-amber-500"
                      }`}
                      title={isPublished ? "প্রকাশিত" : "খসড়া"}
                    />
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link
                          href={`/question-papers/${item.id}/builder`}
                          className="text-[15px] font-bold text-foreground group-hover:text-primary font-solaiman tracking-normal leading-snug line-clamp-1 transition-colors"
                        >
                          {item.title}
                        </Link>
                        {isAnswerMode && (
                          <span className="rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 font-solaiman shrink-0">
                            উত্তরপত্র
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground font-body tracking-normal truncate">
                        {item.examName}
                      </p>
                    </div>
                  </div>
                </td>

                {/* Class */}
                <td className="py-4 px-4 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-primary/20 bg-primary/8 px-2.5 py-1 text-xs font-semibold text-primary font-solaiman tracking-normal">
                    <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                    {item.className}
                  </span>
                </td>

                {/* Marks & Duration */}
                <td className="py-4 px-4 whitespace-nowrap">
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-foreground font-solaiman tabular-nums">
                      পূর্ণমান {toBengaliDigits(item.total)}
                    </p>
                    <p className="inline-flex items-center gap-1 text-xs text-muted-foreground font-body">
                      <Clock className="h-3 w-3 shrink-0" />
                      {formatPaperDurationBn(item.timeInMinutes)}
                    </p>
                  </div>
                </td>

                {/* Status */}
                <td className="py-4 px-4 whitespace-nowrap">
                  <span
                    className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-semibold font-solaiman tracking-normal ${
                      isPublished
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25"
                        : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25"
                    }`}
                  >
                    {isPublished ? "প্রকাশিত" : "খসড়া"}
                  </span>
                </td>

                {/* Created Date */}
                <td className="py-4 px-4 whitespace-nowrap">
                  <span className="text-xs text-muted-foreground font-solaiman tracking-normal">
                    {formatPaperDateBn(item.createdAt)}
                  </span>
                </td>

                {/* Focused Actions: PDF + Builder + Overflow Menu */}
                <td className="py-4 px-5 whitespace-nowrap text-right">
                  <div className="inline-flex items-center justify-end gap-1.5">
                    {actions.onDownload && (
                      <button
                        type="button"
                        disabled={isAnyDownloading}
                        onClick={() => actions.onDownload?.(item.id, item.title)}
                        className="h-9 w-9 rounded-xl border border-border/70 bg-background hover:bg-muted/60 text-foreground inline-flex items-center justify-center transition-colors disabled:opacity-50 cursor-pointer shrink-0"
                        title="PDF ডাউনলোড করুন"
                        aria-label="PDF ডাউনলোড করুন"
                      >
                        {isDownloading ? (
                          <Loader2 className="h-4 w-4 animate-spin text-primary" />
                        ) : (
                          <Download className="h-4 w-4 text-muted-foreground" />
                        )}
                      </button>
                    )}

                    <Link
                      href={`/question-papers/${item.id}/builder`}
                      className="inline-flex items-center gap-1.5 h-9 rounded-xl border border-primary/30 bg-primary/10 hover:bg-primary hover:text-primary-foreground text-primary px-3.5 text-xs font-bold font-solaiman tracking-normal transition-colors shrink-0"
                    >
                      <Sparkles className="h-3.5 w-3.5 shrink-0" />
                      <span>বিল্ডার</span>
                    </Link>

                    <PaperActionMenu item={item} {...actions} />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
