"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { RenderMath } from "@workspace/ui/components/render-math";
import { useBuilderStore } from "../../../store/use-builder-store";
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Bold,
  Trash2,
  Loader2,
  Split,
  ArrowLeftRight,
} from "lucide-react";
import {
  useRemoveQuestion,
  useQuestionPaperDistributionStatuses,
} from "@/modules/question-paper/services/use-question-paper";
import { AlternativeQuestionRenderer } from "./alternative-question-renderer";
import { AddAlternativeModal } from "../modals/add-alternative-modal";
import { EditableSectionLabel } from "./editable-section-label";
import { BlockBreakButton, BlockBreakIndicator } from "./block-break-control";
import { QuestionPositionControl } from "./question-position-control";
import { isResourceEnglish } from "@workspace/utils";

const toBengaliDigits = (num?: number | string | null): string => {
  if (num === null || num === undefined || num === "") return "";
  const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return num
    .toString()
    .split("")
    .map((digit) => (/\d/.test(digit) ? bengaliDigits[parseInt(digit, 10)] : digit))
    .join("");
};

export function RenderDialogueContent({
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

const DialogueEditableText = ({
  text,
  itemKey,
  defaultStyle,
  className = "",
}: {
  text: string;
  itemKey: string;
  defaultStyle: any;
  className?: string;
}) => {
  const [isActive, setIsActive] = useState(false);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const setItemStyle = useBuilderStore((state) => state.setItemStyle);
  const itemStyles = useBuilderStore((state) => state.settings.itemStyles);

  const customStyle = itemStyles?.[itemKey] || {};
  const mergedStyle = { ...defaultStyle, ...customStyle };

  useEffect(() => {
    if (!isActive) return;
    const handleClick = (e: MouseEvent) => {
      if (toolbarRef.current?.contains(e.target as Node)) return;
      if (textRef.current?.contains(e.target as Node)) return;
      setIsActive(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [isActive]);

  const toggleBold = () => {
    const isBold = mergedStyle.fontWeight === "bold" || mergedStyle.fontWeight === 700 || mergedStyle.fontWeight === 600;
    setItemStyle(itemKey, { fontWeight: isBold ? "normal" : "bold" });
  };

  const changeSize = (delta: number) => {
    const currentSize =
      typeof mergedStyle.fontSize === "number"
        ? mergedStyle.fontSize
        : parseFloat(String(mergedStyle.fontSize || 12)) || 12;
    setItemStyle(itemKey, { fontSize: currentSize + delta });
  };

  const changeAlign = (align: "left" | "center" | "right" | "justify") => {
    setItemStyle(itemKey, { textAlign: align });
  };

  return (
    <div className="relative group/text inline-block w-full">
      {isActive && (
        <div
          ref={toolbarRef}
          className="absolute -top-10 left-0 bg-white border border-border shadow-md rounded-md flex items-center p-1 gap-1 z-50 print:hidden text-xs text-foreground"
        >
          <button
            type="button"
            onClick={() => changeAlign("left")}
            className={`p-1 rounded hover:bg-muted ${mergedStyle.textAlign === "left" ? "bg-primary/10 text-primary" : ""}`}
            title="Align Left"
          >
            <AlignLeft size={14} />
          </button>
          <button
            type="button"
            onClick={() => changeAlign("center")}
            className={`p-1 rounded hover:bg-muted ${mergedStyle.textAlign === "center" ? "bg-primary/10 text-primary" : ""}`}
            title="Align Center"
          >
            <AlignCenter size={14} />
          </button>
          <button
            type="button"
            onClick={() => changeAlign("right")}
            className={`p-1 rounded hover:bg-muted ${mergedStyle.textAlign === "right" ? "bg-primary/10 text-primary" : ""}`}
            title="Align Right"
          >
            <AlignRight size={14} />
          </button>
          <button
            type="button"
            onClick={() => changeAlign("justify")}
            className={`p-1 rounded hover:bg-muted ${mergedStyle.textAlign === "justify" ? "bg-primary/10 text-primary" : ""}`}
            title="Justify"
          >
            <AlignJustify size={14} />
          </button>

          <div className="w-px h-4 bg-border mx-1" />

          <button
            type="button"
            onClick={toggleBold}
            className={`p-1 rounded hover:bg-muted ${
              mergedStyle.fontWeight === "bold" || mergedStyle.fontWeight === 700 ? "bg-primary/10 text-primary" : ""
            }`}
            title="Toggle Bold"
          >
            <Bold size={14} />
          </button>

          <div className="w-px h-4 bg-border mx-1" />

          <button
            type="button"
            onClick={() => changeSize(-1)}
            className="p-1 px-2 rounded hover:bg-muted font-mono leading-none"
            title="Decrease Font Size"
          >
            -
          </button>
          <span className="text-[10px] w-4 text-center font-medium">
            {parseFloat(String(mergedStyle.fontSize || 12)) || 12}
          </span>
          <button
            type="button"
            onClick={() => changeSize(1)}
            className="p-1 px-2 rounded hover:bg-muted font-mono leading-none"
            title="Increase Font Size"
          >
            +
          </button>
        </div>
      )}

      <div
        ref={textRef}
        onClick={() => setIsActive(true)}
        className={`cursor-pointer transition-colors ${
          isActive ? "bg-primary/5 ring-1 ring-primary/20 rounded-sm" : "hover:bg-muted/30 rounded-sm"
        } ${className}`}
        style={{
          fontSize: typeof mergedStyle.fontSize === "number" ? `${mergedStyle.fontSize}pt` : mergedStyle.fontSize,
          fontFamily: mergedStyle.fontFamily,
          lineHeight: mergedStyle.lineHeight,
          textAlign: mergedStyle.textAlign,
          fontWeight: mergedStyle.fontWeight,
        }}
      >
        <RenderDialogueContent text={text} />
      </div>
    </div>
  );
};

export const DialogueBlock = ({ item }: { item: any }) => {
  const router = useRouter();
  const paperId = useBuilderStore((state) => state.paperId);
  const settings = useBuilderStore((state) => state.settings);
  const data = item.data || {};

  const { mutate: removeQuestion, isPending: isRemoving } = useRemoveQuestion();
  const { data: statuses } = useQuestionPaperDistributionStatuses(paperId || "");
  const distStatus = statuses?.find(
    (s: any) => s.distributionId === (item.distributionId || data.distributionId || item.distribution?.id)
  );

  const rawLabel =
    distStatus?.questionTypeLabel ||
    item.distribution?.questionTypeLabel ||
    item.questionTypeLabel ||
    distStatus?.questionTypeName ||
    item.distribution?.questionTypeName ||
    distStatus?.questionType?.nameBn ||
    item.distribution?.questionType?.nameBn ||
    distStatus?.questionType?.nameEn ||
    item.distribution?.questionType?.nameEn;

  const mark = Number(
    item.assignedMarks ??
      item.marksPerQuestion ??
      distStatus?.marksPerQuestion ??
      item.distribution?.marksPerQuestion ??
      data.mark ??
      data.marks ??
      10
  );

  const marksPerQuestion = mark;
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
    params.set("category", "DIALOGUE");
    const mNum = masterNum || item.masterNumber || (item.orderIndex !== undefined ? item.orderIndex + 1 : 1);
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
      questionType: "DIALOGUE",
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

  const renderMethod = Number(
    item.renderMethod ?? item.distribution?.renderMethod ?? distStatus?.renderMethod ?? 1
  );

  const rawTitle = data.title || data.name || data.question || "";
  const isEnglish = isResourceEnglish({
    subjectName: distStatus?.subjectName || item.distribution?.subjectName || item.subjectName,
    questionTypeLabel: rawLabel,
    content: rawTitle,
  });

  const bnSubLabels = ["ক", "খ", "গ", "ঘ", "ঙ", "চ", "ছ", "জ", "ঝ", "ঞ", "ট", "ঠ", "ড", "ঢ", "ণ", "ত", "থ", "দ", "ধ", "ন"];
  const enSubLabels = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l", "m", "n", "o", "p", "q", "r", "s", "t"];
  const subLabels = isEnglish ? enSubLabels : bnSubLabels;
  const label = subLabels[item.orderIndex] || "";
  const totalQuestions = item.totalQuestions || 1;

  const formatDirectDialoguePrompt = (title: string, english: boolean) => {
    if (!title || !title.trim()) return "";
    const cleanTitle = title.trim();
    if (english) {
      if (/write\s+(a\s+)?dialogue/i.test(cleanTitle) || /^suppose\b/i.test(cleanTitle) || /^imagine\b/i.test(cleanTitle)) {
        return cleanTitle;
      }
      const unquoted = cleanTitle.replace(/^['"‘’“”]+|['"‘’“”]+$/g, "").trim();
      return `Write a dialogue between you and your friend about "${unquoted}".`;
    } else {
      if (cleanTitle.includes("সংলাপ") || cleanTitle.includes("কথোপকথন")) {
        return cleanTitle;
      }
      const unquoted = cleanTitle.replace(/^['"‘’“”]+|['"‘’“”]+$/g, "").trim();
      return `’${unquoted}’ বিষয়ে দুই বন্ধুর মধ্যে একটি সংলাপ রচনা করো।`;
    }
  };

  const directPromptText = formatDirectDialoguePrompt(rawTitle, isEnglish);

  const renderSubQuestionLabel = (labelStr: string) => {
    const cleanLabel = (labelStr || "").replace(/^\(+|\)+$/g, "").trim();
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

  const isFirst = item.isFirstDialogue !== undefined ? item.isFirstDialogue : item.orderIndex === 0;
  const masterNum = item.masterNumber || item.orderIndex + 1;

  const [showAddAlternative, setShowAddAlternative] = useState(false);

  return (
    <div
      className={`group relative -mx-4 px-4 hover:bg-muted/10 rounded-lg transition-colors flex flex-col break-inside-avoid ${breakClass} ${
        isFirst ? "pt-0.5 pb-0" : "py-0 my-0"
      }`}
    >
      {/* Hover Controls (Letter / Email parity) */}
      <div className="absolute top-0 right-4 opacity-0 group-hover:opacity-100 transition-opacity bg-white border shadow-sm rounded-md hidden xl:flex overflow-hidden z-10 print:hidden items-center whitespace-nowrap">
        <BlockBreakButton id={item.id} className="border-r" />
        <QuestionPositionControl
          paperId={paperId}
          questionPaperQuestionId={item.id}
          canMoveUp={item.canMoveUp}
          canMoveDown={item.canMoveDown}
          siblingQuestions={item.siblingQuestions}
          alternatives={item.alternatives}
          isSubQuestion={renderMethod !== 1 && totalQuestions > 1}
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

      <BlockBreakIndicator id={item.id} />

      {renderMethod === 1 ? (
        <div className="flex flex-col w-full">
          <div className="flex justify-between items-end gap-2 w-full">
            <div className="flex gap-2 items-start flex-1 min-w-0">
              {isFirst ? (
                <span
                  className="font-bold shrink-0 min-w-[1.8em]"
                  style={{
                    fontSize: questionStyle.fontSize,
                    fontFamily: questionStyle.fontFamily,
                  }}
                >
                  {isEnglish ? `${masterNum}.` : `${toBengaliDigits(masterNum)}।`}
                </span>
              ) : (
                <span
                  className="font-bold shrink-0 min-w-[1.8em] invisible select-none pointer-events-none"
                  style={{
                    fontSize: questionStyle.fontSize,
                    fontFamily: questionStyle.fontFamily,
                  }}
                  aria-hidden="true"
                >
                  {isEnglish ? `${masterNum}.` : `${toBengaliDigits(masterNum)}।`}
                </span>
              )}
              {totalQuestions > 1 && renderSubQuestionLabel(label)}
              <div className="flex-1 w-full min-w-0">
                <DialogueEditableText
                  text={directPromptText}
                  itemKey={`${item.id}-question`}
                  defaultStyle={{ ...questionStyle, fontWeight: "bold", textAlign: "justify" }}
                  className="m-0 w-full whitespace-pre-wrap leading-relaxed font-bold text-foreground text-justify"
                />
              </div>
            </div>

            <div
              className="font-bold whitespace-nowrap text-right shrink-0 ml-2"
              style={{
                fontSize: questionStyle.fontSize,
                fontFamily: questionStyle.fontFamily,
              }}
            >
              {isEnglish ? marksPerQuestion : toBengaliDigits(marksPerQuestion)}
            </div>
          </div>

          {item.alternatives && item.alternatives.length > 0 && (
            <AlternativeQuestionRenderer
              paperId={paperId || ""}
              parentQuestionId={item.id}
              alternatives={item.alternatives}
              settings={settings}
              masterNumber={masterNum}
              primaryMarks={item.assignedMarks ?? item.distribution?.marksPerQuestion ?? mark}
            />
          )}
        </div>
      ) : (
        <>
          {isFirst && (
            <div className="flex justify-between items-end w-full mb-1">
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
                  {isEnglish ? `${masterNum}.` : `${toBengaliDigits(masterNum)}।`}
                </span>
                <EditableSectionLabel
                  distributionId={item.distributionId || data.distributionId || item.distribution?.id}
                  initialLabel={rawLabel}
                  fallbackLabel={
                    isEnglish
                      ? "Write a dialogue on any one of the following:"
                      : "যেকোনো একটি বিষয়ে সংলাপ রচনা করো:"
                  }
                  questionType="DIALOGUE"
                  questionCount={
                    distStatus?.questionCount ??
                    item.distribution?.questionCount ??
                    distStatus?.targetCount ??
                    item.totalQuestions
                  }
                  questionsToAttempt={
                    (distStatus as any)?.questionsToAttempt ??
                    item.distribution?.questionsToAttempt ??
                    attemptCount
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
                {isEnglish
                  ? marksPerQuestion * (attemptCount || 1)
                  : attemptCount > 1
                    ? `${toBengaliDigits(marksPerQuestion)} × ${toBengaliDigits(attemptCount)} = ${toBengaliDigits(marksPerQuestion * attemptCount)}`
                    : toBengaliDigits(marksPerQuestion * (attemptCount || 1))}
              </div>
            </div>
          )}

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
                  {isEnglish ? `${masterNum}.` : `${toBengaliDigits(masterNum)}।`}
                </span>
                {renderSubQuestionLabel(label)}
                <div className="flex-1 w-full min-w-0">
                  <DialogueEditableText
                    text={rawTitle}
                    itemKey={`${item.id}-question`}
                    defaultStyle={{ ...questionStyle, fontWeight: "bold", textAlign: "justify" }}
                    className="m-0 w-full whitespace-pre-wrap leading-relaxed font-bold text-foreground text-justify"
                  />
                </div>
              </div>

              {item.alternatives && item.alternatives.length > 0 && (
                <AlternativeQuestionRenderer
                  paperId={paperId || ""}
                  parentQuestionId={item.id}
                  alternatives={item.alternatives}
                  settings={settings}
                  masterNumber={masterNum}
                  primaryMarks={item.assignedMarks ?? item.distribution?.marksPerQuestion ?? mark}
                />
              )}
            </div>
          </div>
        </>
      )}

      <AddAlternativeModal
        open={showAddAlternative}
        onOpenChange={setShowAddAlternative}
        paperId={paperId || ""}
        primaryQuestionId={item.id}
        primaryQuestionContentId={data.id}
        primaryQuestionType="DIALOGUE"
        subjectId={item.subjectId || distStatus?.subjectId || ""}
        primaryMarks={item.assignedMarks ?? item.distribution?.marksPerQuestion ?? mark}
        masterNumber={masterNum}
        distributionId={item.distributionId || data.distributionId || distStatus?.distributionId}
      />

      <BlockBreakIndicator id={item.id} position="after" />
    </div>
  );
};
