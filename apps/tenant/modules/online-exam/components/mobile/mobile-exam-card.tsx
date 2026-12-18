"use client";

import React from "react";
import Link from "next/link";
import {
  Clock,
  Copy,
  Eye,
  GraduationCap,
  ListChecks,
  Lock,
  Play,
  Users,
} from "lucide-react";
import { toBengaliDigits } from "@workspace/utils";
import {
  formatExamDurationBn,
  getExamStatusMeta,
  type ExamActionCallbacks,
  type OnlineExamItem,
} from "../shared/exam-helpers";
import { ExamActionMenu } from "../shared/exam-action-menu";

interface MobileExamCardProps extends ExamActionCallbacks {
  item: OnlineExamItem;
}

export const MobileExamCard: React.FC<MobileExamCardProps> = ({
  item,
  ...actions
}) => {
  const statusMeta = getExamStatusMeta(item.status);
  const isLive = item.status === "LIVE";
  const isDraftOrScheduled =
    item.status === "DRAFT" || item.status === "SCHEDULED";

  return (
    <article className="rounded-2xl border border-border/70 bg-card p-4 space-y-3 font-solaiman">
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
              <span className="truncate max-w-[130px]">{item.className}</span>
            </span>
          )}
        </div>

        <ExamActionMenu item={item} {...actions} />
      </div>

      <div className="space-y-1 min-w-0">
        <Link
          href={`/online-exam/${item.id}`}
          className="text-[15px] font-bold text-foreground tracking-normal leading-snug line-clamp-2 block"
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

      <div className="pt-3 border-t border-border/50 flex items-center gap-2">
        {isLive ? (
          <Link
            href={`/online-exam/${item.id}`}
            className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[40px] rounded-xl bg-emerald-600 text-white text-xs font-bold"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>লাইভ মনিটর</span>
          </Link>
        ) : isDraftOrScheduled && item._count.questions === 0 ? (
          <Link
            href={`/online-exam/picker/${item.id}`}
            className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[40px] rounded-xl border border-primary/30 bg-primary/10 text-primary text-xs font-bold"
          >
            <ListChecks className="h-3.5 w-3.5" />
            <span>প্রশ্ন বাছাই</span>
          </Link>
        ) : isDraftOrScheduled ? (
          <button
            type="button"
            disabled={actions.isMutating}
            onClick={() => actions.onPublish(item.id)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[40px] rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            <span>প্রকাশ করুন</span>
          </button>
        ) : (
          <Link
            href={`/online-exam/${item.id}`}
            className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[40px] rounded-xl border border-border/70 bg-background text-foreground text-xs font-bold"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>ফলাফল দেখুন</span>
          </Link>
        )}

        <button
          type="button"
          onClick={() => actions.onCopyLink(item.examCode, item.passcode)}
          className="min-h-[40px] px-3.5 rounded-xl border border-border/70 bg-background active:bg-muted text-foreground inline-flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer shrink-0"
          title="লিংক কপি করুন"
        >
          <Copy className="h-3.5 w-3.5 text-muted-foreground" />
          <span>লিংক</span>
        </button>
      </div>
    </article>
  );
};
