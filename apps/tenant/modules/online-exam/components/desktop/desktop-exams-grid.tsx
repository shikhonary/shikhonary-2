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

interface DesktopExamsGridProps extends ExamActionCallbacks {
  items: OnlineExamItem[];
  isError: boolean;
}

export const DesktopExamsGrid: React.FC<DesktopExamsGridProps> = ({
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
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="py-16 px-6 text-center space-y-3.5 font-solaiman">
        <div className="mx-auto h-12 w-12 rounded-2xl bg-muted text-muted-foreground flex items-center justify-center">
          <Globe className="h-6 w-6" />
        </div>
        <p className="text-base font-bold text-foreground">
          কোনো অনলাইন পরীক্ষা পাওয়া যায়নি
        </p>
        <Button
          asChild
          className="h-10 rounded-xl bg-primary text-primary-foreground text-sm font-bold px-4 cursor-pointer"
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
    <div className="p-5 grid grid-cols-2 lg:grid-cols-3 gap-4 font-solaiman">
      {items.map((item) => {
        const statusMeta = getExamStatusMeta(item.status);
        const isLive = item.status === "LIVE";
        const isDraftOrScheduled =
          item.status === "DRAFT" || item.status === "SCHEDULED";

        return (
          <article
            key={item.id}
            className="group rounded-2xl border border-border/70 bg-background/60 hover:bg-muted/20 hover:border-border p-4 flex flex-col justify-between gap-4 transition-colors"
          >
            <div className="space-y-3 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={`rounded-md border px-2 py-0.5 text-xs font-semibold shrink-0 ${statusMeta.badgeClass}`}
                  >
                    {statusMeta.label}
                  </span>
                  {item.className && (
                    <span className="inline-flex items-center gap-1 rounded-lg border border-primary/20 bg-primary/8 px-2 py-0.5 text-xs font-semibold text-primary truncate">
                      <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{item.className}</span>
                    </span>
                  )}
                </div>

                <ExamActionMenu item={item} {...actions} />
              </div>

              <div className="space-y-1 min-w-0">
                <Link
                  href={`/online-exam/${item.id}`}
                  className="text-[15px] font-bold text-foreground group-hover:text-primary tracking-normal leading-snug line-clamp-2 block transition-colors"
                >
                  {item.title}
                </Link>
                <p className="text-xs text-muted-foreground font-mono">
                  {item.examCode}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground/90 tabular-nums">
                  {toBengaliDigits(item._count.questions)} প্রশ্ন ·{" "}
                  {toBengaliDigits(item.totalMarks)} মান
                </span>
                <span className="text-border">•</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {formatExamDurationBn(item.durationMinutes)}
                </span>
                <span className="text-border">•</span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Users className="h-3.5 w-3.5" />
                  {toBengaliDigits(item._count.attempts)} জন
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-border/50 flex items-center gap-2">
              {isLive ? (
                <Link
                  href={`/online-exam/${item.id}`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>লাইভ মনিটর</span>
                </Link>
              ) : isDraftOrScheduled && item._count.questions === 0 ? (
                <Link
                  href={`/online-exam/picker/${item.id}`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-xl border border-primary/30 bg-primary/10 hover:bg-primary hover:text-primary-foreground text-primary text-xs font-bold transition-colors"
                >
                  <ListChecks className="h-3.5 w-3.5" />
                  <span>প্রশ্ন বাছাই</span>
                </Link>
              ) : isDraftOrScheduled ? (
                <button
                  type="button"
                  disabled={actions.isMutating}
                  onClick={() => actions.onPublish(item.id)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-600 hover:text-white text-emerald-700 dark:text-emerald-400 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>প্রকাশ করুন</span>
                </button>
              ) : (
                <Link
                  href={`/online-exam/${item.id}`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-xl border border-border/70 bg-card hover:bg-muted/60 text-foreground text-xs font-bold transition-colors"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>ফলাফল দেখুন</span>
                </Link>
              )}

              <button
                type="button"
                onClick={() =>
                  actions.onCopyLink(item.examCode, item.passcode)
                }
                className="h-9 px-3 rounded-xl border border-border/70 bg-card hover:bg-muted/60 text-foreground inline-flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer shrink-0"
                title="লিংক কপি করুন"
              >
                <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                <span>লিংক</span>
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
};
