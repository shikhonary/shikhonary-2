"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";
import { toBengaliDigits } from "@/modules/subscription-plan/utils";

function getPaginationPages(
  currentPage: number,
  totalPages: number
): (number | "...")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  if (currentPage <= 4) {
    return [1, 2, 3, 4, 5, "...", totalPages];
  }
  if (currentPage >= totalPages - 3) {
    return [
      1,
      "...",
      totalPages - 4,
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }
  return [
    1,
    "...",
    currentPage - 1,
    currentPage,
    currentPage + 1,
    "...",
    totalPages,
  ];
}

interface QuestionPaperPaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  limit: number;
  onPageChange: (page: number) => void;
  onLimitChange?: (limit: number) => void;
}

export const QuestionPaperPagination: React.FC<
  QuestionPaperPaginationProps
> = ({
  currentPage,
  totalPages,
  totalItems,
  limit,
  onPageChange,
  onLimitChange,
}) => {
  if (totalItems === 0) return null;

  const startItem = (currentPage - 1) * limit + 1;
  const endItem = Math.min(currentPage * limit, totalItems);

  return (
    <div className="w-full">
      {/* ── Mobile View: Compact Never-Breaking 2-Row Bar ── */}
      <div className="sm:hidden rounded-2xl border border-border/70 bg-card p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
            className="h-10 px-3 rounded-xl border-border/70 bg-background text-xs font-bold font-solaiman tracking-normal disabled:opacity-40 cursor-pointer shrink-0"
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            <span>পূর্ববর্তী</span>
          </Button>

          <span className="text-xs font-bold text-foreground font-solaiman tabular-nums tracking-normal text-center">
            পৃষ্ঠা {toBengaliDigits(currentPage)} / {toBengaliDigits(totalPages)}
          </span>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(currentPage + 1)}
            className="h-10 px-3 rounded-xl border-border/70 bg-background text-xs font-bold font-solaiman tracking-normal disabled:opacity-40 cursor-pointer shrink-0"
          >
            <span>পরবর্তী</span>
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>

        <div className="pt-2 border-t border-border/50 flex items-center justify-between gap-2 text-xs text-muted-foreground font-solaiman tracking-normal">
          <span>
            {toBengaliDigits(startItem)}–{toBengaliDigits(endItem)} / মোট{" "}
            <strong className="text-foreground">
              {toBengaliDigits(totalItems)}
            </strong>
            টি
          </span>

          {onLimitChange && (
            <div className="flex items-center gap-1.5 shrink-0">
              <span>প্রতি পৃষ্ঠায়:</span>
              <Select
                value={String(limit)}
                onValueChange={(val) => onLimitChange(Number(val) || 10)}
              >
                <SelectTrigger className="h-8 rounded-lg border-border/70 bg-background px-2 text-xs w-auto gap-1 font-solaiman">
                  <SelectValue placeholder="১০" />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border rounded-xl min-w-[72px] font-solaiman">
                  <SelectItem value="5">৫</SelectItem>
                  <SelectItem value="10">১০</SelectItem>
                  <SelectItem value="15">১৫</SelectItem>
                  <SelectItem value="20">২০</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
      </div>

      {/* ── Desktop & Tablet View: Single Horizontal Bar ── */}
      <div className="hidden sm:flex items-center justify-between gap-4 w-full">
        <div className="flex items-center gap-3.5 flex-wrap">
          <div className="text-xs text-muted-foreground font-solaiman tracking-normal">
            মোট{" "}
            <span className="font-bold text-foreground tabular-nums">
              {toBengaliDigits(totalItems)}
            </span>
            টির মধ্যে{" "}
            <span className="font-bold text-foreground tabular-nums">
              {toBengaliDigits(startItem)}
            </span>
            –
            <span className="font-bold text-foreground tabular-nums">
              {toBengaliDigits(endItem)}
            </span>
            টি দেখানো হচ্ছে
          </div>

          {onLimitChange && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground font-solaiman tracking-normal">
                প্রতি পৃষ্ঠায়:
              </span>
              <Select
                value={String(limit)}
                onValueChange={(val) => onLimitChange(Number(val) || 10)}
              >
                <SelectTrigger className="h-8 rounded-lg border-border/70 bg-background px-2.5 text-xs w-auto gap-1 font-solaiman">
                  <SelectValue placeholder="১০" />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border rounded-xl min-w-[80px] font-solaiman">
                  <SelectItem value="5">৫</SelectItem>
                  <SelectItem value="10">১০</SelectItem>
                  <SelectItem value="15">১৫</SelectItem>
                  <SelectItem value="20">২০</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
            className="h-8 px-2.5 text-xs rounded-lg border-border/70 bg-background hover:bg-muted/60 disabled:opacity-40 cursor-pointer font-solaiman tracking-normal"
          >
            <ChevronLeft className="h-3.5 w-3.5 mr-1" />
            <span>পূর্ববর্তী</span>
          </Button>

          <div className="flex items-center gap-1 px-1">
            {getPaginationPages(currentPage, totalPages).map((p, idx) =>
              p === "..." ? (
                <span
                  key={`dots-${idx}`}
                  className="px-2 text-xs text-muted-foreground"
                >
                  ...
                </span>
              ) : (
                <button
                  key={`page-${p}`}
                  type="button"
                  onClick={() => onPageChange(p as number)}
                  className={`h-8 w-8 rounded-lg text-xs font-bold font-solaiman tabular-nums transition-colors cursor-pointer ${
                    currentPage === p
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  }`}
                >
                  {toBengaliDigits(p)}
                </button>
              )
            )}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(currentPage + 1)}
            className="h-8 px-2.5 text-xs rounded-lg border-border/70 bg-background hover:bg-muted/60 disabled:opacity-40 cursor-pointer font-solaiman tracking-normal"
          >
            <span>পরবর্তী</span>
            <ChevronRight className="h-3.5 w-3.5 ml-1" />
          </Button>
        </div>
      </div>
    </div>
  );
};
