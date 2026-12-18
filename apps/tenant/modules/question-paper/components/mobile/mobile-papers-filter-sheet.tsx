"use client";

import React from "react";
import {
  SlidersHorizontal,
  RotateCcw,
  Check,
  GraduationCap,
  ArrowUpDown,
} from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui/components/sheet";
import { toBengaliDigits } from "@/modules/subscription-plan/utils";
import type { AcademicClassOption } from "../shared/paper-helpers";

interface MobilePapersFilterSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedClassId: string;
  onClassChange: (value: string) => void;
  selectedSort: string;
  onSortChange: (value: string) => void;
  classes: AcademicClassOption[];
}

const SORT_OPTIONS = [
  { key: "All", label: "স্বাভাবিক" },
  { key: "newest", label: "নতুন আগে" },
  { key: "oldest", label: "পুরাতন আগে" },
  { key: "title_asc", label: "নাম (A–Z)" },
  { key: "title_desc", label: "নাম (Z–A)" },
];

export const MobilePapersFilterSheet: React.FC<
  MobilePapersFilterSheetProps
> = ({
  open,
  onOpenChange,
  selectedClassId,
  onClassChange,
  selectedSort,
  onSortChange,
  classes,
}) => {
  const activeCount =
    (selectedClassId !== "All" ? 1 : 0) + (selectedSort !== "All" ? 1 : 0);

  const handleReset = () => {
    onClassChange("All");
    onSortChange("All");
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        <button
          type="button"
          className={`h-10 px-3 rounded-xl border inline-flex items-center gap-1.5 text-xs font-bold font-solaiman tracking-normal transition-colors shrink-0 cursor-pointer ${
            activeCount > 0
              ? "bg-primary text-primary-foreground border-primary"
              : "bg-card border-border/70 text-foreground"
          }`}
        >
          <SlidersHorizontal className="h-4 w-4 shrink-0" />
          <span>ফিল্টার</span>
          {activeCount > 0 && (
            <span className="h-4.5 min-w-[18px] px-1 rounded-full bg-primary-foreground/20 text-xs font-bold inline-flex items-center justify-center">
              {toBengaliDigits(activeCount)}
            </span>
          )}
        </button>
      </SheetTrigger>

      <SheetContent
        side="bottom"
        className="rounded-t-2xl max-h-[70vh] flex flex-col p-0 border-t border-border bg-card text-foreground overflow-hidden"
      >
        <div className="w-9 h-1 rounded-full bg-muted-foreground/30 mx-auto mt-2 shrink-0" />

        <SheetHeader className="px-3.5 py-2.5 border-b border-border/60 text-left shrink-0">
          <SheetTitle className="text-sm font-bold font-solaiman tracking-normal flex items-center justify-between">
            <span>ফিল্টার ও ক্রমবিন্যাস</span>
            {activeCount > 0 && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                রিসেট
              </button>
            )}
          </SheetTitle>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3.5 font-solaiman">
          {/* Class Selection */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground inline-flex items-center gap-1.5 tracking-normal">
              <GraduationCap className="h-3.5 w-3.5 text-primary" />
              শ্রেণি
            </label>
            <Select
              value={selectedClassId}
              onValueChange={(val) => onClassChange(val ?? "All")}
            >
              <SelectTrigger className="w-full h-9.5 rounded-xl bg-background border-border text-xs font-medium font-solaiman">
                <SelectValue placeholder="সব শ্রেণি" />
              </SelectTrigger>
              <SelectContent className="max-h-56 rounded-xl border-border bg-popover font-solaiman">
                <SelectItem value="All">সব শ্রেণি</SelectItem>
                {classes.map((cls) => (
                  <SelectItem key={cls.id} value={cls.id}>
                    {cls.nameBn || cls.nameEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Sort Selection (Compact Wrap Chips) */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground inline-flex items-center gap-1.5 tracking-normal">
              <ArrowUpDown className="h-3.5 w-3.5 text-primary" />
              ক্রমবিন্যাস
            </label>
            <div className="flex flex-wrap gap-1.5">
              {SORT_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => onSortChange(opt.key)}
                  className={`h-9 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    selectedSort === opt.key
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background text-foreground border-border/70"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="px-3.5 py-2.5 border-t border-border/60 bg-background/95 flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={handleReset}
            disabled={activeCount === 0}
            className="h-9.5 px-3.5 rounded-xl text-xs font-bold font-solaiman cursor-pointer"
          >
            রিসেট
          </Button>
          <Button
            type="button"
            onClick={() => onOpenChange(false)}
            className="flex-1 h-9.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold font-solaiman inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Check className="h-3.5 w-3.5" />
            ফলাফল দেখুন
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
};
