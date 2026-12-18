"use client";

import React from "react";
import Link from "next/link";
import {
  MoreVertical,
  Sparkles,
  Download,
  Pen,
  Coins,
  Pencil,
  Globe,
  BookmarkPlus,
  CheckCircle2,
  Trash,
  Loader2,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu";
import type { PaperActionCallbacks, QuestionPaperItem } from "./paper-helpers";

interface PaperActionMenuProps extends PaperActionCallbacks {
  item: QuestionPaperItem;
}

export const PaperActionMenu: React.FC<PaperActionMenuProps> = ({
  item,
  onRename,
  onPublish,
  onSaveAsTemplate,
  onGenerateAnswer,
  generatingAnswerId,
  onDownload,
  downloadingId,
  onDelete,
}) => {
  const isDownloading = downloadingId === item.id;
  const isAnyDownloading =
    downloadingId !== null && downloadingId !== undefined;
  const isGeneratingAnswer = generatingAnswerId === item.id;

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
          <Link href={`/question-papers/${item.id}/builder`}>
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>বিল্ডার ওপেন করুন</span>
          </Link>
        </DropdownMenuItem>

        {onDownload && (
          <DropdownMenuItem
            disabled={isAnyDownloading}
            onClick={() => onDownload(item.id, item.title)}
            className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-foreground"
          >
            {isDownloading ? (
              <Loader2 className="h-4 w-4 animate-spin shrink-0" />
            ) : (
              <Download className="h-4 w-4 text-indigo-500 shrink-0" />
            )}
            <span>PDF ডাউনলোড করুন</span>
          </DropdownMenuItem>
        )}

        <DropdownMenuSeparator className="my-1" />

        <DropdownMenuItem
          asChild
          className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-foreground"
        >
          <Link href={`/question-papers/${item.id}/edit`}>
            <Pen className="h-4 w-4 text-muted-foreground shrink-0" />
            <span>সেটিংস এডিট করুন</span>
          </Link>
        </DropdownMenuItem>

        {onRename && (
          <DropdownMenuItem
            onClick={() => onRename(item.id, item.title)}
            className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-foreground"
          >
            <Pencil className="h-4 w-4 text-muted-foreground shrink-0" />
            <span>নাম পরিবর্তন করুন</span>
          </DropdownMenuItem>
        )}

        {item.status !== "Published" && onPublish && (
          <DropdownMenuItem
            onClick={() => onPublish(item.id, item.title)}
            className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400"
          >
            <Globe className="h-4 w-4 shrink-0" />
            <span>প্রকাশ করুন</span>
          </DropdownMenuItem>
        )}

        {onSaveAsTemplate && (
          <DropdownMenuItem
            onClick={() => onSaveAsTemplate(item.id, item.title)}
            className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-foreground"
          >
            <BookmarkPlus className="h-4 w-4 text-indigo-500 shrink-0" />
            <span>টেমপ্লেট সংরক্ষণ</span>
          </DropdownMenuItem>
        )}

        {onGenerateAnswer && (
          <DropdownMenuItem
            disabled={isGeneratingAnswer}
            onClick={() => onGenerateAnswer(item.id, item.title)}
            className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-400"
          >
            {isGeneratingAnswer ? (
              <Loader2 className="h-4 w-4 animate-spin shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>উত্তরপত্র তৈরি করুন</span>
          </DropdownMenuItem>
        )}

        <DropdownMenuItem
          asChild
          className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-foreground"
        >
          <Link href={`/question-papers/${item.id}/cost`}>
            <Coins className="h-4 w-4 text-amber-500 shrink-0" />
            <span>ক্রেডিট খরচের হিসাব</span>
          </Link>
        </DropdownMenuItem>

        <DropdownMenuSeparator className="my-1" />

        <DropdownMenuItem
          variant="destructive"
          onClick={() => onDelete(item.id, item.title)}
          className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 focus:text-rose-600"
        >
          <Trash className="h-4 w-4 shrink-0" />
          <span>ডিলিট করুন</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
