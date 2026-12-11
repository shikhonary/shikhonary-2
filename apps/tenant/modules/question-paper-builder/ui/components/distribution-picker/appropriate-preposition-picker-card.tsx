"use client";

import React from "react";
import { isResourceEnglish } from "@workspace/utils";
import { RenderAppropriatePrepositionContent } from "../blocks/appropriate-preposition-block";
import { PickerCardWrapper } from "./picker-card-wrapper";

interface AppropriatePrepositionPickerCardProps {
  question: any;
  index?: number;
  isSelected: boolean;
  onToggle: (id: string) => void;
}

export const AppropriatePrepositionPickerCard: React.FC<AppropriatePrepositionPickerCardProps> = ({
  question: q,
  index,
  isSelected,
  onToggle,
}) => {
  const isEnglish = isResourceEnglish({
    subjectName:
      q.academicSubject?.nameEn ||
      q.subject?.nameEn ||
      q.academicSubject?.nameBn ||
      q.subject?.nameBn,
    questionTypeLabel: q.questionType?.nameEn || q.questionType?.nameBn,
    content: q.content || (Array.isArray(q.options) ? q.options.join(" ") : ""),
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
    ? q.questionType?.nameEn || q.questionType?.nameBn || "Appropriate Preposition"
    : q.questionType?.nameBn || q.questionType?.nameEn || "Appropriate Preposition";

  const referenceTags = Array.isArray(q.reference)
    ? q.reference
    : q.reference
      ? [q.reference]
      : [];

  const hasPassageContent = Boolean(q.content && typeof q.content === "string" && q.content.trim());
  const optionsList: string[] = Array.isArray(q.options) ? q.options : [];
  const hasOptionsList = optionsList.length > 0;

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
      isMath={q.isMath}
      marks={q.marks || 5}
      language={isEnglish ? "en" : "bn"}
      referenceTags={referenceTags}
      source={q.source}
      session={q.session}
    >
      <div className="flex flex-col gap-2 font-body min-w-0">
        {hasPassageContent ? (
          <div className="text-xs sm:text-sm font-medium text-foreground leading-relaxed whitespace-pre-wrap break-words min-w-0">
            <RenderAppropriatePrepositionContent text={q.content || ""} />
          </div>
        ) : hasOptionsList ? (
          <div className="space-y-1 text-xs sm:text-sm font-medium text-foreground leading-relaxed min-w-0">
            {optionsList.map((opt: string, idx: number) => {
              const match = opt.match(/^\s*\(?([a-zA-Z0-9]+)\)[\s.:-]*(.*)$/);
              const optLabel = match ? match[1] : ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"][idx] || String(idx + 1);
              const optText = match ? match[2] : opt;

              return (
                <div key={idx} className="flex gap-2 items-start min-w-0">
                  <span className="font-bold text-muted-foreground shrink-0 min-w-[1.6em]">
                    ({optLabel})
                  </span>
                  <div className="flex-1 min-w-0 break-words">
                    <RenderAppropriatePrepositionContent text={optText} />
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
    </PickerCardWrapper>
  );
};
