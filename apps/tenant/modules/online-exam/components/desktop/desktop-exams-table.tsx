"use client";

import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Clock,
  Copy,
  Eye,
  Globe,
  GraduationCap,
  ListChecks,
  Lock,
  Play,
  Plus,
  Users,
} from "lucide-react";
import { toBengaliDigits } from "@workspace/utils";
import { Button } from "@workspace/ui/components/button";
import {
  formatExamDurationBn,
  getExamStatusMeta,
  type ExamActionCallbacks,
  type OnlineExamItem,
} from "../shared/exam-helpers";
import { ExamActionMenu } from "../shared/exam-action-menu";

interface DesktopExamsTableProps extends ExamActionCallbacks {
  items: OnlineExamItem[];
  isError: boolean;
}

export const DesktopExamsTable: React.FC<DesktopExamsTableProps> = ({
  items,
  isError,
  ...actions
}) => {
  if (isError) {
    return (
      <div className="py-16 px-6 text-center space-y-2.5 font-solaiman">
        <AlertTriangle className="h-10 w-10 mx-auto text-rose-500" />
        <p className="text-base font-bold text-foreground">
          অনলাইন পরীক্ষার তালিকা লোড করা যায়নি
        </p>
        <p className="text-sm text-muted-foreground font-body">
          অনুগ্রহ করে পেজটি রিফ্রেশ করে আবার চেষ্টা করুন।
        </p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="py-16 px-6 text-center space-y-3.5 font-solaiman">
        <div className="mx-auto h-12 w-12 rounded-2xl bg-muted text-muted-foreground flex items-center justify-center">
          <Globe className="h-6 w-6" />
        </div>
        <div className="space-y-1">
          <p className="text-base font-bold text-foreground">
            কোনো অনলাইন পরীক্ষা পাওয়া যায়নি
          </p>
          <p className="text-sm text-muted-foreground font-body max-w-sm mx-auto">
            নতুন অনলাইন MCQ পরীক্ষা তৈরি করে শিক্ষার্থীদের সাথে লিংক শেয়ার করুন।
          </p>
        </div>
        <Button
          asChild
          className="h-10 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold px-4 cursor-pointer"
        >
          <Link
            href="/online-exam/create"
            className="inline-flex items-center gap-1.5"
          >
            <Plus className="h-4 w-4" />
            <span>নতুন অনলাইন পরীক্ষা</span>
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto font-solaiman">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-border/60 bg-muted/15 text-xs font-bold text-muted-foreground tracking-normal">
            <th className="py-3 px-5">পরীক্ষা ও কোড</th>
            <th className="py-3 px-4">শ্রেণি</th>
            <th className="py-3 px-4">প্রশ্ন ও সময়</th>
            <th className="py-3 px-4">অংশগ্রহণ</th>
            <th className="py-3 px-4">স্ট্যাটাস</th>
            <th className="py-3 px-5 text-right">অ্যাকশন</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/50">
          {items.map((item) => {
            const statusMeta = getExamStatusMeta(item.status);
            const isLive = item.status === "LIVE";
            const isDraftOrScheduled =
              item.status === "DRAFT" || item.status === "SCHEDULED";

            return (
              <tr
                key={item.id}
                className="group hover:bg-muted/25 transition-colors"
              >
                {/* Title & Exam Code */}
                <td className="py-4 px-5 max-w-md">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className={`mt-2 h-2.5 w-2.5 rounded-full shrink-0 ${statusMeta.dotClass}`}
                    />
                    <div className="min-w-0 space-y-0.5">
                      <Link
                        href={`/online-exam/${item.id}`}
                        className="text-[15px] font-bold text-foreground group-hover:text-primary tracking-normal leading-snug line-clamp-1 block transition-colors"
                      >
                        {item.title}
                      </Link>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
                        <span>{item.examCode}</span>
                        {item.passcode && (
                          <span className="inline-flex items-center gap-1 font-solaiman text-amber-600 dark:text-amber-400">
                            <Lock className="h-3 w-3" /> পাসকোড
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </td>

                {/* Class */}
                <td className="py-4 px-4 whitespace-nowrap">
                  {item.className ? (
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-primary/20 bg-primary/8 px-2.5 py-1 text-xs font-semibold text-primary">
                      <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                      {item.className}
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </td>

                {/* Questions, Marks, Duration */}
                <td className="py-4 px-4 whitespace-nowrap">
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-foreground tabular-nums">
                      {toBengaliDigits(item._count.questions)}টি প্রশ্ন · মান{" "}
                      {toBengaliDigits(item.totalMarks)}
                    </p>
                    <p className="inline-flex items-center gap-1 text-xs text-muted-foreground font-body">
                      <Clock className="h-3 w-3 shrink-0" />
                      {formatExamDurationBn(item.durationMinutes)}
                    </p>
                  </div>
                </td>

                {/* Attempts */}
                <td className="py-4 px-4 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground tabular-nums">
                    <Users className="h-3.5 w-3.5 text-muted-foreground" />
                    {toBengaliDigits(item._count.attempts)} জন
                  </span>
                </td>

                {/* Status */}
                <td className="py-4 px-4 whitespace-nowrap">
                  <span
                    className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-semibold tracking-normal ${statusMeta.badgeClass}`}
                  >
                    {statusMeta.label}
                  </span>
                </td>

                {/* Lifecycle-Aware Primary Action + Copy + Overflow Menu */}
                <td className="py-4 px-5 whitespace-nowrap text-right">
                  <div className="inline-flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        actions.onCopyLink(item.examCode, item.passcode)
                      }
                      className="h-9 w-9 rounded-xl border border-border/70 bg-background hover:bg-muted/60 text-muted-foreground hover:text-foreground inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
                      title="লিংক কপি করুন"
                      aria-label="লিংক কপি করুন"
                    >
                      <Copy className="h-4 w-4" />
                    </button>

                    {isLive ? (
                      <Link
                        href={`/online-exam/${item.id}`}
                        className="inline-flex items-center gap-1.5 h-9 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 text-xs font-bold tracking-normal transition-colors shrink-0"
                      >
                        <Eye className="h-3.5 w-3.5 shrink-0" />
                        <span>মনিটর</span>
                      </Link>
                    ) : isDraftOrScheduled ? (
                      item._count.questions === 0 ? (
                        <Link
                          href={`/online-exam/picker/${item.id}`}
                          className="inline-flex items-center gap-1.5 h-9 rounded-xl border border-primary/30 bg-primary/10 hover:bg-primary hover:text-primary-foreground text-primary px-3.5 text-xs font-bold tracking-normal transition-colors shrink-0"
                        >
                          <ListChecks className="h-3.5 w-3.5 shrink-0" />
                          <span>প্রশ্ন বাছাই</span>
                        </Link>
                      ) : (
                        <button
                          type="button"
                          disabled={actions.isMutating}
                          onClick={() => actions.onPublish(item.id)}
                          className="inline-flex items-center gap-1.5 h-9 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-600 hover:text-white text-emerald-700 dark:text-emerald-400 px-3.5 text-xs font-bold tracking-normal transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                        >
                          <Play className="h-3.5 w-3.5 shrink-0" />
                          <span>প্রকাশ</span>
                        </button>
                      )
                    ) : (
                      <Link
                        href={`/online-exam/${item.id}`}
                        className="inline-flex items-center gap-1.5 h-9 rounded-xl border border-border/70 bg-background hover:bg-muted/60 text-foreground px-3.5 text-xs font-bold tracking-normal transition-colors shrink-0"
                      >
                        <Eye className="h-3.5 w-3.5 shrink-0" />
                        <span>ফলাফল</span>
                      </Link>
                    )}

                    <ExamActionMenu item={item} {...actions} />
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
