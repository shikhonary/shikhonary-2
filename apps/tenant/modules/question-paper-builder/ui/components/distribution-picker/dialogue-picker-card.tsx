"use client";

import React from "react";
import { RenderMath } from "@workspace/ui/components/render-math";
import { PickerCardWrapper } from "./picker-card-wrapper";
import { isResourceEnglish } from "@workspace/utils";
import { translateTag } from "./number-in-words-picker-card";

interface DialoguePickerCardProps {
  question: any;
  index?: number;
  isSelected: boolean;
  onToggle: (id: string) => void;
}

export const DialoguePickerCard: React.FC<DialoguePickerCardProps> = ({
  question: q,
  index,
  isSelected,
  onToggle,
}) => {
  const titleText = q.title || q.name || q.question || "";

  const isEnglish = isResourceEnglish({
    subjectName:
      q.academicSubject?.nameEn ||
      q.subject?.nameEn ||
      q.academicSubject?.nameBn ||
      q.subject?.nameBn,
    questionTypeLabel: q.questionType?.nameEn || q.questionType?.nameBn,
    content: titleText,
  });

  const rawChapterName = isEnglish
    ? q.academicChapter?.nameEn ||
      q.chapter?.nameEn ||
      q.academicChapter?.nameBn ||
      q.chapter?.nameBn
    : q.academicChapter?.nameBn ||
      q.academicChapter?.nameEn ||
      q.chapter?.nameBn ||
      q.chapter?.nameEn;

  const chapterName = rawChapterName && isEnglish ? translateTag(rawChapterName) : rawChapterName;

  const questionTypeName = isEnglish
    ? q.questionType?.nameEn || q.questionType?.nameBn || "Dialogue"
    : q.questionType?.nameBn || q.questionType?.nameEn || "সংলাপ";

  const referenceTags = Array.isArray(q.reference)
    ? q.reference
    : q.reference
      ? [q.reference]
      : [];

  return (
    <PickerCardWrapper
      id={q.id}
      index={index}
      question={q}
      isAssigned={q.isAssigned}
      isSelected={isSelected}
      onToggle={onToggle}
      chapterName={chapterName}
      difficulty={q.difficulty}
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
      language={isEnglish ? "en" : "bn"}
      referenceTags={referenceTags}
      source={q.source}
      session={q.session}
      marks={q.marks || 10}
    >
      <div className="flex flex-col gap-3 font-body min-w-0">
        <div className="text-xs sm:text-sm font-medium text-foreground leading-relaxed whitespace-pre-wrap break-words min-w-0">
          <RenderMath text={titleText} />
        </div>
      </div>
    </PickerCardWrapper>
  );
};
