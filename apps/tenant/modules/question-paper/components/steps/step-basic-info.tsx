"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";
import {
  GraduationCap,
  BookOpen,
  Loader2,
  AlertTriangle,
  Clock,
} from "lucide-react";
import { formatDurationBn } from "./step-review";
import type { StepProps, AcademicClassRef } from "../../types/create-wizard";

interface StepBasicInfoProps extends StepProps {
  classes: AcademicClassRef[];
  isClassesLoading: boolean;
}

const QUICK_EXAM_NAMES = [
  "ক্লাস টেস্ট",
  "সাপ্তাহিক পরীক্ষা",
  "মাসিক পরীক্ষা",
  "অর্ধ বার্ষিক পরীক্ষা",
  "বার্ষিক পরীক্ষা",
  "প্রাক-নির্বাচনী পরীক্ষা",
  "নির্বাচনী পরীক্ষা",
  "মডেল টেস্ট",
];

const DURATION_PRESETS = [
  { label: "৩০ মিনিট", mins: 30 },
  { label: "৪৫ মিনিট", mins: 45 },
  { label: "১ ঘণ্টা", mins: 60 },
  { label: "১.৫ ঘণ্টা", mins: 90 },
  { label: "২ ঘণ্টা", mins: 120 },
  { label: "২.৫ ঘণ্টা", mins: 150 },
  { label: "৩ ঘণ্টা", mins: 180 },
];

export function StepBasicInfo({
  data,
  onChange,
  errors,
  classes,
  isClassesLoading,
}: StepBasicInfoProps) {
  const handleClassChange = (classId: string) => {
    const matched = classes.find((c) => c.id === classId);
    onChange({
      classId,
      className: matched ? matched.nameBn || matched.nameEn : "",
    });
  };

  return (
    <section className="rounded-2xl border border-border/70 bg-card overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3.5 md:px-6 md:py-4 border-b border-border/60 bg-muted/20 flex items-center gap-3">
        <div className="h-9 w-9 md:h-10 md:w-10 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
          <GraduationCap className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <h2 className="text-sm md:text-base font-bold text-foreground font-solaiman tracking-normal">
            প্রাথমিক তথ্য
          </h2>
          <p className="text-xs text-muted-foreground font-body tracking-normal">
            পরীক্ষার নাম, শ্রেণি এবং সময় নির্ধারণ করুন
          </p>
        </div>
      </div>

      {/* Form Body */}
      <div className="p-4 md:p-6 space-y-5 md:space-y-6 font-solaiman">
        {/* 1. Exam Name + 1-Tap Quick Chips */}
        <div className="space-y-2.5 min-w-0">
          <Label className="block text-xs md:text-sm font-bold text-foreground tracking-normal">
            পরীক্ষার নাম *
          </Label>

          <div className="relative">
            <GraduationCap className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              value={data.examName}
              onChange={(e) => onChange({ examName: e.target.value })}
              placeholder="উদা: অর্ধ বার্ষিক পরীক্ষা ২০২৬"
              className="h-10 md:h-11 w-full rounded-xl border-border/70 bg-background pl-10 pr-3.5 text-sm text-foreground font-solaiman tracking-normal focus-visible:border-primary/50"
            />
          </div>

          {/* 1-Tap Quick Exam Name Chips (Single-row scroll + fade indicator on mobile, wrap on desktop) */}
          <ScrollableChipStrip>
            {QUICK_EXAM_NAMES.map((name) => {
              const isSelected = data.examName.trim() === name;
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => onChange({ examName: name })}
                  className={`h-8 px-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer tracking-normal whitespace-nowrap shrink-0 ${
                    isSelected
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-muted/40 text-muted-foreground border-border/60 hover:text-foreground hover:bg-muted/70"
                  }`}
                >
                  {name}
                </button>
              );
            })}
          </ScrollableChipStrip>

          {errors.examName && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {errors.examName}
            </p>
          )}
        </div>

        {/* 2. Class & Time (2-col on desktop) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Academic Class */}
          <div className="space-y-2">
            <Label className="block text-xs md:text-sm font-bold text-foreground tracking-normal">
              শ্রেণি নির্বাচন *
            </Label>

            <div className="relative">
              <BookOpen className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10" />
              {isClassesLoading ? (
                <div className="h-10 md:h-11 rounded-xl border border-border/70 bg-muted/30 flex items-center pl-10 text-xs text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin text-primary mr-2" />
                  শ্রেণি তালিকা লোড হচ্ছে...
                </div>
              ) : (
                <Select value={data.classId} onValueChange={handleClassChange}>
                  <SelectTrigger className="h-10 md:h-11 w-full rounded-xl border-border/70 bg-background pl-10 pr-3.5 text-sm font-solaiman">
                    <SelectValue placeholder="শ্রেণি নির্বাচন করুন" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-border bg-popover font-solaiman">
                    {classes.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.nameBn || c.nameEn}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            {errors.classId && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {errors.classId}
              </p>
            )}

            {data.subjects && data.subjects.length > 0 && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 p-2.5 text-xs text-amber-700 dark:text-amber-400 leading-relaxed">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  শ্রেণি পরিবর্তন করলে পরবর্তী ধাপে বিষয় ও মানবণ্টন পুনরায় যাচাই করুন।
                </span>
              </div>
            )}
          </div>

          {/* Time In Minutes + 1-Tap Duration Chips */}
          <div className="space-y-2 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <Label className="block text-xs md:text-sm font-bold text-foreground tracking-normal">
                পরীক্ষার সময় (মিনিট) *
              </Label>
              {data.timeInMinutes > 0 && (
                <span className="text-xs font-bold text-primary">
                  {formatDurationBn(data.timeInMinutes)}
                </span>
              )}
            </div>

            <div className="relative">
              <Clock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="number"
                inputMode="numeric"
                min="0"
                value={data.timeInMinutes || ""}
                onChange={(e) =>
                  onChange({
                    timeInMinutes: parseInt(e.target.value, 10) || 0,
                  })
                }
                placeholder="উদা: ১৫০"
                className="h-10 md:h-11 w-full rounded-xl border-border/70 bg-background pl-10 pr-16 text-sm text-foreground font-solaiman tabular-nums focus-visible:border-primary/50"
              />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">
                মিনিট
              </span>
            </div>

            {/* 1-Tap Duration Preset Chips (Single-row scroll + fade indicator on mobile, wrap on desktop) */}
            <ScrollableChipStrip>
              {DURATION_PRESETS.map((preset) => {
                const isSelected = data.timeInMinutes === preset.mins;
                return (
                  <button
                    key={preset.mins}
                    type="button"
                    onClick={() => onChange({ timeInMinutes: preset.mins })}
                    className={`h-8 px-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer tracking-normal whitespace-nowrap shrink-0 ${
                      isSelected
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-muted/40 text-muted-foreground border-border/60 hover:text-foreground hover:bg-muted/70"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </ScrollableChipStrip>

            {errors.timeInMinutes && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {errors.timeInMinutes}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function ScrollableChipStrip({ children }: { children: React.ReactNode }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollEdges = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollEdges();
    window.addEventListener("resize", updateScrollEdges);
    return () => window.removeEventListener("resize", updateScrollEdges);
  }, [updateScrollEdges]);

  return (
    <div className="relative -mx-4 sm:mx-0">
      <div
        ref={scrollRef}
        onScroll={updateScrollEdges}
        className="px-4 sm:px-0 overflow-x-auto no-scrollbar touch-pan-x"
      >
        <div className="flex flex-nowrap sm:flex-wrap gap-1.5 pt-0.5 w-max sm:w-auto">
          {children}
        </div>
      </div>

      {/* Mobile-only subtle left/right scroll fade indicators */}
      {canScrollLeft && (
        <div
          aria-hidden="true"
          className="pointer-events-none sm:hidden absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-card via-card/75 to-transparent"
        />
      )}
      {canScrollRight && (
        <div
          aria-hidden="true"
          className="pointer-events-none sm:hidden absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-card via-card/75 to-transparent"
        />
      )}
    </div>
  );
}
