"use client";

import React from "react";
import Link from "next/link";
import { CheckCircle2, AlertTriangle, ArrowRight } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover";
import { toBengaliDigits } from "@workspace/utils";

export interface IncompleteDistSummary {
  distributionId: string;
  subjectName?: string;
  questionTypeName?: string;
  questionTypeNameBn?: string | null;
  questionTypeLabel?: string | null;
  targetCount: number;
  addedCount: number;
}

interface CompletionProgressPillProps {
  paperId: string;
  totalAddedQuestions: number;
  totalTargetQuestions: number;
  isPaperComplete: boolean;
  incompleteDistributions: IncompleteDistSummary[];
  compact?: boolean;
}

export const CompletionProgressPill: React.FC<CompletionProgressPillProps> = ({
  paperId,
  totalAddedQuestions,
  totalTargetQuestions,
  isPaperComplete,
  incompleteDistributions,
  compact = false,
}) => {
  if (totalTargetQuestions <= 0) return null;

  const pill = (
    <button
      type="button"
      className={`inline-flex items-center gap-1.5 rounded-full border font-solaiman tracking-normal font-bold transition-colors cursor-pointer shrink-0 ${
        compact ? "h-6 px-2 text-xs" : "h-8 px-3 text-xs"
      } ${
        isPaperComplete
          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25 hover:bg-emerald-500/15"
          : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25 hover:bg-amber-500/15"
      }`}
      title={
        isPaperComplete
          ? "সব নির্ধারিত প্রশ্ন যুক্ত হয়েছে"
          : "বাকি প্রশ্নগুলো দেখতে ক্লিক করুন"
      }
    >
      {isPaperComplete ? (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
      ) : (
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
      )}
      <span className="tabular-nums">
        {compact
          ? `${toBengaliDigits(totalAddedQuestions)}/${toBengaliDigits(totalTargetQuestions)} প্রশ্ন`
          : `প্রশ্ন: ${toBengaliDigits(totalAddedQuestions)}/${toBengaliDigits(totalTargetQuestions)}`}
      </span>
    </button>
  );

  if (isPaperComplete || incompleteDistributions.length === 0) {
    return pill;
  }

  return (
    <Popover>
      <PopoverTrigger asChild>{pill}</PopoverTrigger>
      <PopoverContent
        align="center"
        sideOffset={8}
        className="w-80 rounded-2xl border border-border bg-popover p-0 shadow-xl overflow-hidden font-solaiman z-50"
      >
        <div className="px-4 py-3 border-b border-border/60 bg-amber-500/8 flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-foreground tracking-normal">
            বাকি প্রশ্ন সেকশন ({toBengaliDigits(incompleteDistributions.length)}টি)
          </span>
          <span className="text-xs font-bold text-amber-700 dark:text-amber-400 tabular-nums">
            বাকি {toBengaliDigits(Math.max(0, totalTargetQuestions - totalAddedQuestions))}টি
          </span>
        </div>

        <ul className="divide-y divide-border/50 max-h-64 overflow-y-auto">
          {incompleteDistributions.map((dist) => {
            const label =
              dist.questionTypeNameBn ||
              dist.questionTypeName ||
              dist.questionTypeLabel ||
              "প্রশ্ন সেকশন";
            return (
              <li
                key={dist.distributionId}
                className="px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-muted/30 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-foreground truncate">
                    {label}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {dist.subjectName ? `${dist.subjectName} · ` : ""}
                    {toBengaliDigits(dist.addedCount)}/
                    {toBengaliDigits(dist.targetCount)}টি
                  </p>
                </div>

                <Link
                  href={`/question-papers/${paperId}/distributions/${dist.distributionId}/pick`}
                  className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-primary/10 hover:bg-primary hover:text-primary-foreground text-primary text-xs font-bold transition-colors shrink-0"
                >
                  <span>যোগ</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
};
