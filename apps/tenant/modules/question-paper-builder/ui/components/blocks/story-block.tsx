"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { RenderMath } from "@workspace/ui/components/render-math";
import { useBuilderStore } from "../../../store/use-builder-store";
import { AlignLeft, AlignCenter, AlignRight, AlignJustify, Bold, Trash2, Loader2, Split, ArrowLeftRight } from "lucide-react";
import { useRemoveQuestion, useQuestionPaperDistributionStatuses } from "@/modules/question-paper/services/use-question-paper";
import { AlternativeQuestionRenderer } from "./alternative-question-renderer";
import { AddAlternativeModal } from "../modals/add-alternative-modal";
import { EditableSectionLabel } from "./editable-section-label";
import { BlockBreakButton, BlockBreakIndicator } from "./block-break-control";
import { QuestionPositionControl } from "./question-position-control";
import { InlineEditableText } from "./inline-editable-text";

export function RenderStoryPreview({
  text,
  className = "",
}: {
  text?: string;
  className?: string;
}) {
  if (!text) return null;
  const parts = text.split(/(<u>.*?<\/u>)/gi);
  return (
    <span className={className}>
      {parts.map((part, index) => {
        if (/^<u>(.*?)<\/u>$/i.test(part)) {
          const match = part.match(/^<u>(.*?)<\/u>$/i);
          const word = match ? match[1] : part;
          return (
            <u key={index} className="underline underline-offset-4 decoration-1 font-semibold">
              <RenderMath text={word} />
            </u>
          );
        }
        return <RenderMath key={index} text={part} />;
      })}
    </span>
  );
}

const StoryEditableText = ({
  text,
  itemKey,
  defaultStyle,
  className = "",
}: {
  text: string;
  itemKey: string;
  defaultStyle: any;
  className?: string;
}) => (
  <InlineEditableText
    text={text}
    itemKey={itemKey}
    defaultStyle={defaultStyle}
    className={className}
    wrapperClassName="relative group/text inline-block w-full"
    renderContent={(val) => <RenderStoryPreview text={val} />}
  />
);

export const StoryBlock = ({
  item,
  isContinuation = false,
  contentOverride,
  hideAlternatives = false,
}: {
  item: any;
  isContinuation?: boolean;
  contentOverride?: string;
  hideAlternatives?: boolean;
}) => {
  const router = useRouter();
  const paperId = useBuilderStore((state) => state.paperId);
  const settings = useBuilderStore((state) => state.settings);
  const data = item.data || {};

  const { mutate: removeQuestion, isPending: isRemoving } = useRemoveQuestion();
  const { data: statuses } = useQuestionPaperDistributionStatuses(paperId || "");
  const distStatus = statuses?.find(
    (s: any) => s.distributionId === (item.distributionId || data.distributionId || item.distribution?.id)
  );

  const marksPerQuestion = Number(
    item.assignedMarks ??
      item.marksPerQuestion ??
      distStatus?.marksPerQuestion ??
      item.distribution?.marksPerQuestion ??
      10
  );

  const attemptCount = Number(
    (distStatus as any)?.questionsToAttempt ??
      item.distribution?.questionsToAttempt ??
      item.attemptCount ??
      distStatus?.targetCount ??
      item.totalQuestions ??
      1
  );

  const handleExchange = () => {
    if (!paperId) return;
    const distId =
      item.distributionId || data.distributionId || item.distribution?.id || distStatus?.distributionId || "default";
    const params = new URLSearchParams();
    params.set("mode", "exchange");
    params.set("questionPaperQuestionId", item.id);
    if (data.id) params.set("currentQuestionId", data.id);
    params.set("category", "STORY");
    const mNum = item.masterNumber || (item.orderIndex !== undefined ? item.orderIndex + 1 : 1);
    if (mNum) params.set("masterNumber", String(mNum));
    const secId = item.sectionId || distStatus?.sectionId || item.distribution?.sectionId;
    const subId = item.subSectionId || distStatus?.subSectionId || item.distribution?.subSectionId;
    if (secId) params.set("sectionId", secId);
    if (subId) params.set("subSectionId", subId);

    router.push(`/question-papers/${paperId}/distributions/${distId}/pick?${params.toString()}`);
  };

  const handleRemove = () => {
    if (!paperId) return;
    removeQuestion({
      questionPaperId: paperId,
      questionId: data.id || item.id,
      questionType: "STORY",
    });
  };

  const blockBreak = settings.blockBreaks?.[item.id] || "none";
  const breakClass =
    blockBreak === "page"
      ? "break-before-page"
      : blockBreak === "column"
      ? "break-before-column"
      : blockBreak === "page-after"
      ? "break-after-page"
      : blockBreak === "column-after"
      ? "break-after-column"
      : "";

  const questionStyle = {
    fontSize: settings.fontSize ? `${settings.fontSize}pt` : undefined,
    fontFamily: settings.fontFamily,
    textAlign: "justify" as const,
    lineHeight: settings.lineHeight,
    fontWeight: settings.fontWeight || "normal",
  };

  const [showAddAlternative, setShowAddAlternative] = useState(false);

  const resolvedPreview = contentOverride !== undefined ? contentOverride : data.preview || "";
  const isFirst = item.isFirstStory ?? item.orderIndex === 0;

  return (
    <div
      className={`group relative -mx-4 px-4 hover:bg-muted/10 rounded-lg transition-colors flex flex-col break-inside-avoid ${breakClass} ${
        !isContinuation && isFirst ? "pt-0.5 pb-0" : "py-0 my-0"
      }`}
    >
      {/* Hover Controls */}
      {!isContinuation && (
        <div className="absolute top-0 right-4 opacity-0 group-hover:opacity-100 transition-opacity bg-white border shadow-sm rounded-md hidden xl:flex overflow-hidden z-10 print:hidden items-center whitespace-nowrap">
          <BlockBreakButton id={item.id} className="border-r" />
          <QuestionPositionControl
            paperId={paperId}
            questionPaperQuestionId={item.id}
            canMoveUp={item.canMoveUp}
            canMoveDown={item.canMoveDown}
            siblingQuestions={item.siblingQuestions}
            alternatives={item.alternatives}
            className="border-r"
          />
          <button
            type="button"
            onClick={handleExchange}
            className="px-2 py-1 text-xs hover:bg-primary/10 transition-colors text-primary flex items-center gap-1 border-r cursor-pointer"
            title="প্রশ্ন পরিবর্তন (এক্সচেঞ্জ) করুন"
          >
            <ArrowLeftRight className="w-3 h-3" />
            পরিবর্তন
          </button>
          <button
            type="button"
            onClick={() => setShowAddAlternative(true)}
            className="px-2 py-1 text-xs hover:bg-primary/10 transition-colors text-primary flex items-center gap-1 border-r cursor-pointer"
            title="বিকল্প (অথবা) প্রশ্ন যুক্ত করুন"
          >
            <Split className="w-3 h-3" />
            অথবা
          </button>
          <button
            type="button"
            onClick={handleRemove}
            disabled={isRemoving}
            className={`px-2 py-1 text-xs hover:bg-destructive/10 transition-colors text-destructive flex items-center gap-1 cursor-pointer ${
              isRemoving ? "opacity-50" : ""
            }`}
            title="প্রশ্নটি ডিলিট করুন"
          >
            {isRemoving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
            ডিলিট
          </button>
        </div>
      )}

      {!isContinuation && <BlockBreakIndicator id={item.id} />}

      {!isContinuation && isFirst && (
        <div className="flex justify-between items-end w-full mb-0.5">
          <div
            className="font-bold ml-[0px] flex items-start gap-2 flex-1"
            style={{
              fontSize: questionStyle.fontSize,
              fontFamily: questionStyle.fontFamily,
            }}
          >
            <span
              className="font-bold shrink-0 min-w-[1.8em]"
              style={{
                fontSize: questionStyle.fontSize,
                fontFamily: questionStyle.fontFamily,
              }}
            >
              {item.masterNumber || 1}.
            </span>
            <EditableSectionLabel
              distributionId={item.distributionId || data.distributionId || item.distribution?.id}
              initialLabel={distStatus?.questionTypeLabel || item.distribution?.questionTypeLabel || item.questionTypeLabel}
              fallbackLabel="Read the beginning of a story. Add at least ten new sentences to complete the story:"
              questionType="STORY"
              questionCount={
                distStatus?.questionCount ??
                item.distribution?.questionCount ??
                distStatus?.targetCount ??
                item.totalQuestions
              }
              questionsToAttempt={
                (distStatus as any)?.questionsToAttempt ?? item.distribution?.questionsToAttempt ?? item.attemptCount
              }
              readOnly
              className="flex-1 block text-justify"
              style={{
                fontSize: questionStyle.fontSize,
                fontFamily: questionStyle.fontFamily,
                textAlign: "justify",
              }}
            />
          </div>
          <div
            className="font-bold whitespace-nowrap text-right shrink-0 ml-2"
            style={{
              fontSize: questionStyle.fontSize,
              fontFamily: questionStyle.fontFamily,
            }}
          >
            {marksPerQuestion * (attemptCount || 1)}
          </div>
        </div>
      )}

      {/* Direct preview content without sub-question indicator */}
      <div className="flex justify-between items-start gap-2 w-full">
        <div className="flex gap-1 flex-1 relative flex-col">
          <div className="flex gap-2 items-start w-full">
            <span
              className="font-bold shrink-0 min-w-[1.8em] invisible select-none pointer-events-none"
              style={{
                fontSize: questionStyle.fontSize,
                fontFamily: questionStyle.fontFamily,
              }}
              aria-hidden="true"
            >
              {item.masterNumber || 1}.
            </span>

            <div data-split-body={item.id} className="flex-1 w-full min-w-0">
              <StoryEditableText
                text={resolvedPreview}
                itemKey={`${item.id}-story-preview`}
                defaultStyle={questionStyle}
                className="m-0 w-full whitespace-pre-wrap text-justify"
              />
            </div>
          </div>

          {!hideAlternatives && item.alternatives && item.alternatives.length > 0 && (
            <AlternativeQuestionRenderer
              paperId={paperId || ""}
              parentQuestionId={item.id}
              alternatives={item.alternatives}
              settings={settings}
              masterNumber={item.masterNumber || item.orderIndex + 1}
              primaryMarks={item.assignedMarks ?? item.distribution?.marksPerQuestion ?? marksPerQuestion}
            />
          )}
        </div>
      </div>

      <AddAlternativeModal
        open={showAddAlternative}
        onOpenChange={setShowAddAlternative}
        paperId={paperId || ""}
        primaryQuestionId={item.id}
        primaryQuestionContentId={data.id}
        primaryQuestionType="STORY"
        subjectId={item.subjectId || distStatus?.subjectId || ""}
        primaryMarks={item.assignedMarks ?? item.distribution?.marksPerQuestion ?? marksPerQuestion}
        masterNumber={item.masterNumber || item.orderIndex + 1}
        distributionId={item.distributionId || data.distributionId || distStatus?.distributionId}
      />

      {!hideAlternatives && <BlockBreakIndicator id={item.id} position="after" />}
    </div>
  );
};
