"use client";

import React from "react";
import {
  FileText,
  GraduationCap,
  Clock,
  CheckCircle2,
  Circle,
  Bookmark,
  BookOpen,
  ArrowRight,
} from "lucide-react";
import { buildQuestionPaperTitle } from "@workspace/utils";
import type { WizardData } from "../../types/create-wizard";
import { formatDurationBn, toBengaliNumber } from "../steps/step-review";

interface LiveBlueprintPreviewProps {
  data: WizardData;
  grandTotalMarks: number;
  onOpenTemplateModal: () => void;
}

export const LiveBlueprintPreview: React.FC<LiveBlueprintPreviewProps> = ({
  data,
  grandTotalMarks,
  onOpenTemplateModal,
}) => {
  const hasBasicInfo =
    Boolean(data.examName.trim()) &&
    Boolean(data.classId) &&
    data.timeInMinutes > 0;
  const hasValidSubjects =
    data.subjects.length > 0 &&
    data.subjects.every((s) => s.distributions.length > 0);
  const isReady = hasBasicInfo && hasValidSubjects;

  const previewTitle =
    data.examName.trim() || data.className
      ? buildQuestionPaperTitle({
          className: data.className || "শ্রেণি",
          examName: data.examName || "পরীক্ষা",
          subjects: data.subjects,
        })
      : "নতুন প্রশ্নপত্রের শিরোনাম";

  const checklist = [
    { label: "প্রাথমিক তথ্য ও সময়", done: hasBasicInfo },
    { label: "বিষয় ও নম্বর বণ্টন", done: hasValidSubjects },
    { label: "বিল্ডারে যাওয়ার জন্য প্রস্তুত", done: isReady },
  ];

  return (
    <aside className="sticky top-20 font-solaiman">
      <div className="rounded-2xl border border-border/70 bg-card overflow-hidden divide-y divide-border/60">
        {/* Band 1: Preview Header */}
        <div className="px-4 py-3.5 bg-muted/20 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-xs font-bold text-foreground tracking-normal">
            <FileText className="h-4 w-4 text-primary shrink-0" />
            লাইভ ব্লুপ্রিন্ট প্রিভিউ
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums border ${
              grandTotalMarks > 0
                ? "bg-primary/10 text-primary border-primary/25"
                : "bg-muted text-muted-foreground border-border"
            }`}
          >
            {toBengaliNumber(grandTotalMarks)} নম্বর
          </span>
        </div>

        {/* Band 2: Dynamic Title + Class & Duration (Flat, no inner box) */}
        <div className="p-4 space-y-2.5">
          <p className="text-xs font-medium text-muted-foreground">
            স্বয়ংক্রিয় শিরোনাম
          </p>
          <h3
            className={`text-sm font-bold leading-snug tracking-normal ${
              data.examName.trim() || data.className
                ? "text-foreground"
                : "text-muted-foreground/70"
            }`}
          >
            {previewTitle}
          </h3>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 font-medium text-foreground/90">
              <GraduationCap className="h-3.5 w-3.5 text-primary shrink-0" />
              {data.className || "শ্রেণি নির্বাচন হয়নি"}
            </span>
            <span className="text-border">•</span>
            <span className="inline-flex items-center gap-1.5 font-medium text-foreground/90">
              <Clock className="h-3.5 w-3.5 text-primary shrink-0" />
              {data.timeInMinutes > 0
                ? formatDurationBn(data.timeInMinutes)
                : "সময় নির্ধারিত নয়"}
            </span>
          </div>
        </div>

        {/* Band 3: Subjects Breakdown (Flat hairline rows) */}
        <div className="p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5" />
              সংযুক্ত বিষয়সমূহ
            </span>
            <span className="tabular-nums">
              {toBengaliNumber(data.subjects.length)}টি
            </span>
          </div>

          {data.subjects.length === 0 ? (
            <p className="py-2 text-xs text-muted-foreground leading-relaxed">
              ধাপ ২-এ বিষয় ও নম্বর বণ্টন যোগ করলে এখানে তাৎক্ষণিক সারাংশ দেখা যাবে।
            </p>
          ) : (
            <ul className="divide-y divide-border/40">
              {data.subjects.map((subject) => {
                const subTotal = subject.distributions.reduce(
                  (sum, d) =>
                    sum +
                    d.marksPerQuestion *
                      (d.questionsToAttempt ?? d.questionCount),
                  0
                );
                return (
                  <li
                    key={subject.tempId}
                    className="py-2 first:pt-0.5 last:pb-0 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="font-semibold text-foreground truncate">
                      {subject.subjectName}
                    </span>
                    <span className="font-bold text-primary tabular-nums shrink-0">
                      {toBengaliNumber(subTotal)} নম্বর
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Band 4: Readiness Checklist */}
        <div className="p-4 space-y-2">
          {checklist.map((item) => (
            <div
              key={item.label}
              className="flex items-center gap-2 text-xs tracking-normal"
            >
              {item.done ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
              ) : (
                <Circle className="h-4 w-4 text-muted-foreground/40 shrink-0" />
              )}
              <span
                className={
                  item.done
                    ? "font-semibold text-foreground"
                    : "text-muted-foreground"
                }
              >
                {item.label}
              </span>
            </div>
          ))}
        </div>

        {/* Band 5: Integrated Template Action Footer */}
        <button
          type="button"
          onClick={onOpenTemplateModal}
          className="w-full px-4 py-3 bg-muted/15 hover:bg-muted/35 flex items-center justify-between gap-2 text-xs font-bold text-foreground transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <Bookmark className="h-4 w-4 text-amber-500 shrink-0" />
            <span>টেমপ্লেট থেকে শুরু করুন</span>
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-primary shrink-0" />
        </button>
      </div>
    </aside>
  );
};
