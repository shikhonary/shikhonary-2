"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  FileText,
  BookOpen,
  Pencil,
  ChevronDown,
  ChevronUp,
  Bookmark,
} from "lucide-react";
import {
  isResourceEnglish,
  getQuestionTypeDisplayName,
} from "@workspace/utils";
import type { WizardData, WizardSubject } from "../../types/create-wizard";

export function formatDurationBn(minutes: number): string {
  if (!minutes) return "০ মিনিট";
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  if (hours > 0 && mins > 0) {
    return `${toBengaliNumber(hours)} ঘণ্টা ${toBengaliNumber(mins)} মিনিট`;
  }
  if (hours > 0) {
    return `${toBengaliNumber(hours)} ঘণ্টা`;
  }
  return `${toBengaliNumber(mins)} মিনিট`;
}

export const toBengaliNumber = (num: number | string) => {
  const bnDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return String(num)
    .split("")
    .map((d) => bnDigits[parseInt(d, 10)] || d)
    .join("");
};

interface StepReviewProps {
  data: WizardData;
  onGoToStep: (step: number) => void;
  onChange?: (updates: Partial<WizardData>) => void;
}

export function StepReview({ data, onGoToStep, onChange }: StepReviewProps) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    data.subjects.forEach((s, idx) => {
      initial[s.tempId] = data.subjects.length <= 2 || idx === 0;
    });
    return initial;
  });

  const getSubjectTotal = (s: WizardSubject) =>
    s.distributions.reduce(
      (sum, d) =>
        sum + d.marksPerQuestion * (d.questionsToAttempt ?? d.questionCount),
      0
    );

  const getSubjectQuestionCount = (s: WizardSubject) =>
    s.distributions.reduce((sum, d) => sum + d.questionCount, 0);

  const grandTotal = data.subjects.reduce(
    (sum, s) => sum + getSubjectTotal(s),
    0
  );
  const grandQuestionCount = data.subjects.reduce(
    (sum, s) => sum + getSubjectQuestionCount(s),
    0
  );

  const allExpanded =
    data.subjects.length > 0 &&
    data.subjects.every((s) => Boolean(expandedIds[s.tempId]));

  const toggleAllSubjects = () => {
    const nextState = !allExpanded;
    const next: Record<string, boolean> = {};
    data.subjects.forEach((s) => {
      next[s.tempId] = nextState;
    });
    setExpandedIds(next);
  };

  const toggleSubject = (tempId: string) => {
    setExpandedIds((prev) => ({ ...prev, [tempId]: !prev[tempId] }));
  };

  return (
    <section className="rounded-2xl border border-border/70 bg-card overflow-hidden font-solaiman">
      {/* Header */}
      <div className="px-4 py-3.5 md:px-6 md:py-4 border-b border-border/60 bg-muted/20 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-9 w-9 md:h-10 md:w-10 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm md:text-base font-bold text-foreground tracking-normal">
              চূড়ান্ত পর্যালোচনা
            </h2>
            <p className="text-xs text-muted-foreground font-body tracking-normal">
              তথ্য ও নম্বর বণ্টন যাচাই করে প্রশ্নপত্র তৈরি সম্পন্ন করুন
            </p>
          </div>
        </div>

        {grandTotal > 0 && (
          <span className="rounded-xl bg-primary/12 border border-primary/25 text-primary px-3 py-1.5 text-xs md:text-sm font-bold tabular-nums shrink-0">
            মোট {toBengaliNumber(grandTotal)} নম্বর
          </span>
        )}
      </div>

      {/* Flat Hairline-Divided Sections (No card-inside-card nesting) */}
      <div className="divide-y divide-border/60">
        {/* 1. Basic Info Section */}
        <div className="p-4 md:p-6 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs md:text-sm font-bold text-foreground tracking-normal">
              <FileText className="h-4 w-4 text-primary shrink-0" />
              প্রাথমিক তথ্য
            </span>
            <button
              type="button"
              onClick={() => onGoToStep(0)}
              className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline cursor-pointer shrink-0"
            >
              <Pencil className="h-3 w-3" />
              <span>পরিবর্তন</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <ReviewField label="পরীক্ষার নাম" value={data.examName} />
            <ReviewField label="শ্রেণি" value={data.className} />
            <ReviewField
              label="পরীক্ষার সময়"
              value={formatDurationBn(data.timeInMinutes)}
            />
          </div>
        </div>

        {/* 2. Subjects & Distribution Section */}
        <div className="p-4 md:p-6 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs md:text-sm font-bold text-foreground tracking-normal truncate">
              <BookOpen className="h-4 w-4 text-primary shrink-0" />
              বিষয় ও মানবণ্টন ({toBengaliNumber(data.subjects.length)}টি বিষয়)
            </span>

            <div className="flex items-center gap-3 shrink-0">
              {data.subjects.length > 2 && (
                <button
                  type="button"
                  onClick={toggleAllSubjects}
                  className="text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  {allExpanded ? "সব সংকুচিত" : "সব দেখুন"}
                </button>
              )}
              <button
                type="button"
                onClick={() => onGoToStep(1)}
                className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline cursor-pointer"
              >
                <Pencil className="h-3 w-3" />
                <span>পরিবর্তন</span>
              </button>
            </div>
          </div>

          <div className="divide-y divide-border/50 border-t border-border/50">
            {data.subjects.map((subject, sIdx) => {
              const subTotal = getSubjectTotal(subject);
              const subQuestions = getSubjectQuestionCount(subject);
              const isOpen = Boolean(expandedIds[subject.tempId]);
              const isSubEng = isResourceEnglish({
                subjectName: subject.subjectName,
              });

              return (
                <div key={subject.tempId}>
                  {/* Flat Collapsible Subject Row */}
                  <button
                    type="button"
                    onClick={() => toggleSubject(subject.tempId)}
                    className="w-full py-3 flex items-center justify-between gap-2 hover:bg-muted/20 transition-colors cursor-pointer text-left"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="h-6 w-6 rounded-md bg-primary/10 text-primary text-xs font-bold inline-flex items-center justify-center shrink-0">
                        {toBengaliNumber(sIdx + 1)}
                      </span>
                      <div className="min-w-0">
                        <span className="text-sm font-bold text-foreground tracking-normal truncate block">
                          {subject.subjectName}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {toBengaliNumber(subject.distributions.length)} ধরন ·{" "}
                          {toBengaliNumber(subQuestions)}টি প্রশ্ন
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-bold text-primary tabular-nums">
                        {isSubEng
                          ? `${subTotal} marks`
                          : `${toBengaliNumber(subTotal)} নম্বর`}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                  </button>

                  {isOpen && subject.distributions.length > 0 && (
                    <div className="pb-3.5 pl-0 sm:pl-8">
                      {/* Mobile Flat Distribution List */}
                      <div className="divide-y divide-border/40 border-t border-border/40 sm:hidden">
                        {subject.distributions.map((d) => {
                          const displayTypeName = getQuestionTypeDisplayName(
                            {
                              nameBn:
                                d.questionTypeNameBn ||
                                (/[\u0980-\u09FF]/.test(
                                  d.questionTypeName || ""
                                )
                                  ? d.questionTypeName
                                  : null),
                              nameEn: !/[\u0980-\u09FF]/.test(
                                d.questionTypeName || ""
                              )
                                ? d.questionTypeName
                                : null,
                              label: d.questionTypeLabel,
                            },
                            isSubEng
                          );
                          const rowTotal =
                            d.marksPerQuestion *
                            (d.questionsToAttempt ?? d.questionCount);

                          return (
                            <div key={d.tempId} className="py-2.5 space-y-1">
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-xs font-bold text-foreground">
                                  {displayTypeName}
                                </p>
                                <span className="text-xs font-bold text-primary tabular-nums shrink-0">
                                  {isSubEng
                                    ? `${rowTotal} marks`
                                    : `${toBengaliNumber(rowTotal)} নম্বর`}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                                <span>
                                  {isSubEng ? "Marks/Q:" : "মান:"}{" "}
                                  <strong className="text-foreground">
                                    {isSubEng
                                      ? d.marksPerQuestion
                                      : toBengaliNumber(d.marksPerQuestion)}
                                  </strong>
                                </span>
                                <span>
                                  {isSubEng ? "Q:" : "প্রশ্ন:"}{" "}
                                  <strong className="text-foreground">
                                    {isSubEng
                                      ? d.questionCount
                                      : toBengaliNumber(d.questionCount)}
                                  </strong>
                                </span>
                                <span>
                                  {isSubEng ? "Attempt:" : "উত্তর:"}{" "}
                                  <strong className="text-foreground">
                                    {d.questionsToAttempt != null
                                      ? isSubEng
                                        ? d.questionsToAttempt
                                        : toBengaliNumber(d.questionsToAttempt)
                                      : isSubEng
                                      ? "All"
                                      : "সকল"}
                                  </strong>
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Desktop Flat Distribution Table */}
                      <div className="hidden sm:block overflow-x-auto border-t border-border/50">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="border-b border-border/50 bg-muted/20 text-muted-foreground">
                              <th className="text-left py-2 px-3 font-bold">
                                {isSubEng ? "Type" : "প্রশ্নের ধরন"}
                              </th>
                              <th className="text-center py-2 px-3 font-bold">
                                {isSubEng ? "Marks/Q" : "প্রতি মান"}
                              </th>
                              <th className="text-center py-2 px-3 font-bold">
                                {isSubEng ? "Total Q" : "মোট প্রশ্ন"}
                              </th>
                              <th className="text-center py-2 px-3 font-bold">
                                {isSubEng ? "To Answer" : "উত্তর আবশ্যক"}
                              </th>
                              <th className="text-right py-2 px-3 font-bold">
                                {isSubEng ? "Total" : "মোট নম্বর"}
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border/40">
                            {subject.distributions.map((d) => {
                              const displayTypeName =
                                getQuestionTypeDisplayName(
                                  {
                                    nameBn:
                                      d.questionTypeNameBn ||
                                      (/[\u0980-\u09FF]/.test(
                                        d.questionTypeName || ""
                                      )
                                        ? d.questionTypeName
                                        : null),
                                    nameEn: !/[\u0980-\u09FF]/.test(
                                      d.questionTypeName || ""
                                    )
                                      ? d.questionTypeName
                                      : null,
                                    label: d.questionTypeLabel,
                                  },
                                  isSubEng
                                );
                              const rowTotal =
                                d.marksPerQuestion *
                                (d.questionsToAttempt ?? d.questionCount);

                              return (
                                <tr
                                  key={d.tempId}
                                  className="hover:bg-muted/15 transition-colors"
                                >
                                  <td className="py-2 px-3 font-semibold text-foreground">
                                    {displayTypeName}
                                  </td>
                                  <td className="py-2 px-3 text-center text-muted-foreground tabular-nums">
                                    {isSubEng
                                      ? d.marksPerQuestion
                                      : toBengaliNumber(d.marksPerQuestion)}
                                  </td>
                                  <td className="py-2 px-3 text-center text-muted-foreground tabular-nums">
                                    {isSubEng
                                      ? d.questionCount
                                      : toBengaliNumber(d.questionCount)}
                                  </td>
                                  <td className="py-2 px-3 text-center text-muted-foreground tabular-nums">
                                    {d.questionsToAttempt != null
                                      ? isSubEng
                                        ? d.questionsToAttempt
                                        : toBengaliNumber(d.questionsToAttempt)
                                      : isSubEng
                                      ? "All"
                                      : "সকল"}
                                  </td>
                                  <td className="py-2 px-3 text-right font-bold text-primary tabular-nums">
                                    {isSubEng
                                      ? rowTotal
                                      : toBengaliNumber(rowTotal)}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. Optional Save as Blueprint Template Row (Flat) */}
        {onChange && (
          <button
            type="button"
            onClick={() => onChange({ isTemplate: !data.isTemplate })}
            className="w-full px-4 py-3.5 md:px-6 flex items-center justify-between gap-3 text-left hover:bg-muted/20 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Bookmark
                className={`h-4 w-4 shrink-0 ${
                  data.isTemplate ? "text-primary" : "text-muted-foreground"
                }`}
              />
              <div className="min-w-0">
                <p className="text-xs md:text-sm font-bold text-foreground tracking-normal">
                  ব্লুপ্রিন্ট টেমপ্লেট হিসেবে সংরক্ষণ করুন
                </p>
                <p className="text-xs text-muted-foreground font-body tracking-normal">
                  ভবিষ্যতের পরীক্ষায় এই কাঠামো এক ক্লিকে পুনরায় ব্যবহার করা যাবে
                </p>
              </div>
            </div>

            <span
              className={`h-6 w-11 rounded-full p-0.5 transition-colors shrink-0 inline-flex items-center ${
                data.isTemplate ? "bg-primary justify-end" : "bg-muted justify-start"
              }`}
            >
              <span className="h-5 w-5 rounded-full bg-card shadow-xs block" />
            </span>
          </button>
        )}

        {/* 4. Grand Total Footer Band */}
        <div className="px-4 py-4 md:px-6 bg-primary/6 flex items-center justify-between gap-3">
          <div>
            <span className="text-sm md:text-base font-bold text-foreground tracking-normal block">
              সর্বমোট পূর্ণমান
            </span>
            <span className="text-xs text-muted-foreground">
              {toBengaliNumber(data.subjects.length)}টি বিষয় · মোট{" "}
              {toBengaliNumber(grandQuestionCount)}টি প্রশ্ন
            </span>
          </div>
          <span className="text-xl md:text-2xl font-bold text-primary tabular-nums shrink-0">
            {toBengaliNumber(grandTotal)} নম্বর
          </span>
        </div>
      </div>
    </section>
  );
}

function ReviewField({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-0.5">
      <p className="text-xs text-muted-foreground font-medium tracking-normal">
        {label}
      </p>
      <p className="text-sm font-bold text-foreground tracking-normal">
        {value || "—"}
      </p>
    </div>
  );
}
