"use client";

import React from "react";
import Link from "next/link";
import {
  MoreVertical,
  Eye,
  ListChecks,
  Copy,
  Play,
  StopCircle,
  Trash,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu";
import type { ExamActionCallbacks, OnlineExamItem } from "./exam-helpers";

interface ExamActionMenuProps extends ExamActionCallbacks {
  item: OnlineExamItem;
}

export const ExamActionMenu: React.FC<ExamActionMenuProps> = ({
  item,
  onCopyLink,
  onPublish,
  onEnd,
  onDelete,
  isMutating,
}) => {
  const isLive = item.status === "LIVE";
  const isDraftOrScheduled =
    item.status === "DRAFT" || item.status === "SCHEDULED";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="h-9 w-9 rounded-xl border border-transparent hover:border-border/70 hover:bg-muted/60 text-muted-foreground hover:text-foreground inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
          aria-label="আরও অপশন"
          title="আরও অপশন"
        >
          <MoreVertical className="h-4 w-4" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        className="w-52 rounded-xl border border-border bg-popover p-1.5 shadow-lg font-solaiman"
      >
        <DropdownMenuItem
          asChild
          className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-bold text-primary focus:bg-primary/10 focus:text-primary"
        >
          <Link href={`/online-exam/${item.id}`}>
            <Eye className="h-4 w-4 shrink-0" />
            <span>{isLive ? "লাইভ মনিটর" : "বিস্তারিত ও ফলাফল"}</span>
          </Link>
        </DropdownMenuItem>

        <DropdownMenuItem
          asChild
          className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-foreground"
        >
          <Link href={`/online-exam/picker/${item.id}`}>
            <ListChecks className="h-4 w-4 text-muted-foreground shrink-0" />
            <span>প্রশ্ন বাছাই ও সম্পাদনা</span>
          </Link>
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={() => onCopyLink(item.examCode, item.passcode)}
          className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-foreground"
        >
          <Copy className="h-4 w-4 text-sky-500 shrink-0" />
          <span>পরীক্ষার লিংক কপি</span>
        </DropdownMenuItem>

        <DropdownMenuSeparator className="my-1" />

        {isDraftOrScheduled && (
          <DropdownMenuItem
            disabled={isMutating}
            onClick={() => onPublish(item.id)}
            className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400"
          >
            <Play className="h-4 w-4 shrink-0" />
            <span>প্রকাশ করুন (লাইভ)</span>
          </DropdownMenuItem>
        )}

        {isLive && (
          <DropdownMenuItem
            disabled={isMutating}
            onClick={() => onEnd(item.id)}
            className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-amber-700 dark:text-amber-400"
          >
            <StopCircle className="h-4 w-4 shrink-0" />
            <span>পরীক্ষা সমাপ্ত করুন</span>
          </DropdownMenuItem>
        )}

        <DropdownMenuItem
          variant="destructive"
          disabled={isMutating}
          onClick={() => onDelete(item.id)}
          className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 focus:text-rose-600"
        >
          <Trash className="h-4 w-4 shrink-0" />
          <span>ডিলিট করুন</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
