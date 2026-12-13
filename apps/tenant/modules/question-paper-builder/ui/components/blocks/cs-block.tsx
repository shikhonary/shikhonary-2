import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { RenderMath } from "@workspace/ui/components/render-math";
import { useBuilderStore } from "../../../store/use-builder-store";
import { AlignLeft, AlignCenter, AlignRight, AlignJustify, Bold, Trash2, Loader2, ArrowLeftRight } from "lucide-react";
import { useRemoveQuestion, useQuestionPaperDistributionStatuses } from "@/modules/question-paper/services/use-question-paper";
import { BlockBreakButton, BlockBreakIndicator } from "./block-break-control";
import { QuestionPositionControl } from "./question-position-control";
import { InlineEditableText } from "./inline-editable-text";

const toBengaliDigits = (num?: number | string | null): string => {
  if (num === null || num === undefined || num === "") return "";
  const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return num
    .toString()
    .split("")
    .map((digit) => (/\d/.test(digit) ? bengaliDigits[parseInt(digit)] : digit))
    .join("");
};

const CSEditableText = ({ 
  text, 
  itemKey, 
  defaultStyle,
  className = ""
}: { 
  text: string, 
  itemKey: string, 
  defaultStyle: any,
  className?: string
}) => (
  <InlineEditableText
    text={text}
    itemKey={itemKey}
    defaultStyle={defaultStyle}
    className={className}
  />
);

export const CSBlock = ({ 
  item,
  isContinuation = false,
  subQuestionsToRender,
  hideStimulus = false,
}: { 
  item: any;
  isContinuation?: boolean;
  subQuestionsToRender?: string[];
  hideStimulus?: boolean;
}) => {
  const router = useRouter();
  const paperId = useBuilderStore((state) => state.paperId);
  const settings = useBuilderStore((state) => state.settings);
  const data = item.data || {};

  const { mutate: removeQuestion, isPending: isRemoving } = useRemoveQuestion();
  const { data: statuses } = useQuestionPaperDistributionStatuses(paperId || "");
  const distStatus = statuses?.find((s: any) => s.distributionId === (item.distributionId || data.distributionId));

  const handleExchange = () => {
    if (!paperId) return;
    const distId = item.distributionId || data.distributionId || distStatus?.distributionId || "default";
    const params = new URLSearchParams();
    params.set("mode", "exchange");
    params.set("questionPaperQuestionId", item.id);
    if (data.id) params.set("currentQuestionId", data.id);
    params.set("category", "CS");
    const mNum = item.masterNumber || (item.orderIndex !== undefined ? item.orderIndex + 1 : 1);
    if (mNum) params.set("masterNumber", String(mNum));
    if (item.sectionId) params.set("sectionId", item.sectionId);
    if (item.subSectionId) params.set("subSectionId", item.subSectionId);

    router.push(`/question-papers/${paperId}/distributions/${distId}/pick?${params.toString()}`);
  };
  const rawMarkDist = item.markDistribution || item.distribution?.markDistribution || distStatus?.markDistribution;
  let markDist = rawMarkDist;
  if (typeof rawMarkDist === "string") {
    try {
      markDist = JSON.parse(rawMarkDist);
    } catch (e) {
      markDist = rawMarkDist;
    }
  }

  const handleRemove = () => {
    if (!paperId) return;
    removeQuestion({
      questionPaperId: paperId,
      questionId: data.id || item.id,
      questionType: "CS",
    });
  };

  const getQuestionStyle = () => {
    return {
      fontSize: settings.fontSize ? `${settings.fontSize}pt` : undefined,
      fontFamily: settings.fontFamily,
      textAlign: "left" as const,
      lineHeight: settings.lineHeight,
      fontWeight: settings.fontWeight || "normal"
    };
  };

  const questionStyle = getQuestionStyle();

  const getSubQuestionMark = (id: string, index: number, defaultMark: number) => {
    if (id === "A" && (data.markA ?? data.marksA) !== undefined) return data.markA ?? data.marksA;
    if (id === "B" && (data.markB ?? data.marksB) !== undefined) return data.markB ?? data.marksB;

    if (!markDist) return defaultMark;

    if (Array.isArray(markDist)) {
      if (markDist[index] !== undefined && !isNaN(Number(markDist[index]))) {
        return Number(markDist[index]);
      }
    } else if (typeof markDist === "object") {
      const keysToTry = [id, id.toLowerCase(), String(index + 1), index === 0 ? "ক" : "খ", `mark${id}`];
      for (const k of keysToTry) {
        if (markDist[k] !== undefined && !isNaN(Number(markDist[k]))) {
          return Number(markDist[k]);
        }
      }
    }

    return defaultMark;
  };

  const allSubQuestions = [
    { id: "A", label: "ক", text: data.questionA, marks: getSubQuestionMark("A", 0, 1) },
    { id: "B", label: "খ", text: data.questionB, marks: getSubQuestionMark("B", 1, 2) },
  ].filter((sq) => sq.text);

  const subQuestions = subQuestionsToRender
    ? allSubQuestions.filter((sq) => subQuestionsToRender.includes(sq.id))
    : allSubQuestions;

  const renderSubQuestionLabel = (label: string) => {
    const cleanLabel = (label || "").replace(/^\(+|\)+$/g, "").trim();
    return (
      <span
        className="font-bold shrink-0 min-w-[1.6em]"
        style={{
          fontSize: questionStyle.fontSize,
          fontFamily: questionStyle.fontFamily,
        }}
      >
        ({cleanLabel})
      </span>
    );
  };

  return (
    <div className="group relative -mx-4 px-4 hover:bg-muted/10 rounded-lg transition-colors flex flex-col break-inside-avoid">
      {/* Hover Controls */}
      {!isContinuation && (
        <div className="absolute top-0 right-4 opacity-0 group-hover:opacity-100 transition-opacity bg-white border shadow-sm rounded-md hidden xl:flex overflow-hidden z-10 print:hidden">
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
            onClick={handleRemove}
            disabled={isRemoving}
            className={`px-2 py-1 text-xs hover:bg-destructive/10 transition-colors text-destructive flex items-center gap-1 cursor-pointer ${isRemoving ? "opacity-50" : ""}`}
            title="প্রশ্নটি ডিলিট করুন"
          >
            {isRemoving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
            ডিলিট
          </button>
        </div>
      )}

      {!isContinuation && <BlockBreakIndicator id={item.id} />}

      <div className="flex justify-between items-start gap-2">
        <div className="flex gap-2 flex-1 relative">
          <span
            className={`font-bold shrink-0 min-w-[1.8em] ${isContinuation ? "invisible select-none pointer-events-none" : ""}`}
            style={{
              fontSize: questionStyle.fontSize,
              fontFamily: questionStyle.fontFamily,
            }}
          >
            {toBengaliDigits(item.masterNumber || (item.orderIndex + 1))}।
          </span>
          <div className="flex-1 w-full min-w-0">
            {subQuestions.length > 0 && (
              <div className="mt-0 space-y-0">
                {subQuestions.map((sq, idx) => (
                  <div key={idx} className="flex gap-2 items-start w-full py-0">
                    {renderSubQuestionLabel(sq.label)}
                    
                    <CSEditableText 
                      text={sq.text}
                      itemKey={`${item.id}-q${sq.id}`}
                      defaultStyle={questionStyle}
                      className="m-0 w-full"
                    />
                    
                    <span
                      className="font-bold ml-2 shrink-0"
                      style={{
                        fontSize: questionStyle.fontSize,
                        fontFamily: questionStyle.fontFamily,
                      }}
                    >
                      {toBengaliDigits(sq.marks)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
