"use client";

import React from "react";
import { isResourceEnglish } from "@workspace/utils";
import { RenderSubstitutionTable } from "../blocks/substitution-table-block";
import { PickerCardWrapper } from "./picker-card-wrapper";

interface SubstitutionTablePickerCardProps {
  question: any;
  index?: number;
  isSelected: boolean;
  onToggle: (id: string) => void;
}

export const SubstitutionTablePickerCard: React.FC<SubstitutionTablePickerCardProps> = ({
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
    content: [...(q.columnA || []), ...(q.columnB || []), ...(q.columnC || [])].join(" "),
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
    ? q.questionType?.nameEn || q.questionType?.nameBn || "Substitution Table"
    : q.questionType?.nameBn || q.questionType?.nameEn || "Substitution Table";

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
      isMath={q.isMath}
      marks={q.marks || 5}
      language={isEnglish ? "en" : "bn"}
      referenceTags={referenceTags}
      source={q.source}
      session={q.session}
    >
      <div className="flex flex-col gap-2 font-body min-w-0">
        <div className="w-full min-w-0">
          <RenderSubstitutionTable
            columnA={q.columnA || []}
            columnB={q.columnB || []}
            columnC={q.columnC || []}
            compact
          />
        </div>
      </div>
    </PickerCardWrapper>
  );
};
