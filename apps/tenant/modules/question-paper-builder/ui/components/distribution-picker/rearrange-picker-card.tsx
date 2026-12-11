"use client";

import React from "react";
import { getRearrangeIndicator } from "../blocks/rearrange-block";
import { PickerCardWrapper, usePickerContext } from "./picker-card-wrapper";
import { isResourceEnglish } from "@workspace/utils";
import { RenderMath } from "@workspace/ui/components/render-math";

interface RearrangePickerCardProps {
  question: any;
  index?: number;
  isSelected: boolean;
  onToggle: (id: string) => void;
}

export const RearrangePickerCard: React.FC<RearrangePickerCardProps> = ({
  question: q,
  index,
  isSelected,
  onToggle,
}) => {
  const { isBankMode } = usePickerContext();

  const parseOptions = (opts: any): string[] => {
    if (Array.isArray(opts)) return opts;
    if (typeof opts === "string") {
      try {
        const parsed = JSON.parse(opts);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        return [opts];
      }
    }
    return [];
  };

  const options: string[] = parseOptions(q.options);
  const combinedContent = options.join(" ");

  const isEnglish = isResourceEnglish({
    subjectName:
      q.academicSubject?.nameEn ||
      q.subject?.nameEn ||
      q.academicSubject?.nameBn ||
      q.subject?.nameBn,
    questionTypeLabel: q.questionType?.nameEn || q.questionType?.nameBn,
    content: combinedContent,
  });

  const chapterName = isEnglish
    ? q.academicChapter?.nameEn ||
      q.chapter?.nameEn ||
      q.academicChapter?.nameBn ||
      q.chapter?.nameBn
    : q.academicChapter?.nameBn ||
      q.academicChapter?.nameEn ||
      q.chapter?.nameBn ||
      q.chapter?.nameEn;

  const questionTypeName = isEnglish
    ? q.questionType?.nameEn || q.questionType?.nameBn || "Rearrange"
    : q.questionType?.nameBn || q.questionType?.nameEn || "পুনর্বিন্যাস";

  const referenceTags = Array.isArray(q.reference)
    ? q.reference
    : q.reference
      ? [q.reference]
      : [];

  return (
    <PickerCardWrapper
      index={index}
      id={q.id}
      question={q}
      isAssigned={q.isAssigned}
      isSelected={isSelected}
      onToggle={onToggle}
      chapterName={chapterName}
      typeLabel={questionTypeName}
      extraBadges={
        questionTypeName ? (
          <span
            className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-white/[0.08] font-headline truncate max-w-[160px] sm:max-w-[220px]"
            title={questionTypeName}
          >
            {questionTypeName}
          </span>
        ) : undefined
      }
      difficulty={q.difficulty}
      marks={q.marks || 8}
      language={isEnglish ? "en" : "bn"}
      referenceTags={referenceTags}
      source={q.source}
      session={q.session}
    >
      <div className="flex flex-col gap-2 font-body min-w-0">
        {options.length > 0 && (
          <div className="space-y-1 text-xs sm:text-sm font-medium text-foreground leading-relaxed min-w-0">
            {options.map((option, idx) => {
              const indicator = getRearrangeIndicator(idx, isEnglish);
              const cleanOption = String(option || "")
                .replace(/^\s*\(?[a-zA-Z0-9\u0980-\u09FF]{1,3}\)[\s.:-]*/, "")
                .trim();
              return (
                <div key={idx} className="flex gap-2 items-start min-w-0">
                  <span className="font-bold text-muted-foreground shrink-0 min-w-[1.8em]">
                    {indicator}
                  </span>
                  <div className="flex-1 min-w-0 break-words">
                    <RenderMath text={cleanOption || option} />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {!isBankMode && q.answerKey && (
          <div className="text-[11px] text-muted-foreground bg-surface-container-low px-2 py-1 rounded border border-outline-variant/30 flex items-center gap-1.5 font-mono">
            <span className="font-semibold text-primary font-body">
              {isEnglish ? "Answer Order:" : "উত্তর ক্রম:"}
            </span>
            <span>{q.answerKey}</span>
          </div>
        )}
      </div>
    </PickerCardWrapper>
  );
};
