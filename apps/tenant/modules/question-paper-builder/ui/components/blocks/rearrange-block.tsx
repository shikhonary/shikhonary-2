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
import { isResourceEnglish } from "@workspace/utils";
import { cn } from "@workspace/ui/lib/utils";

const toBengaliDigits = (num?: number | string | null): string => {
  if (num === null || num === undefined || num === "") return "";
  const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return num
    .toString()
    .split("")
    .map((digit) => (/\d/.test(digit) ? bengaliDigits[parseInt(digit)] : digit))
    .join("");
};

const EN_INDICATORS = ["(a)", "(b)", "(c)", "(d)", "(e)", "(f)", "(g)", "(h)", "(i)", "(j)", "(k)", "(l)", "(m)", "(n)", "(o)"];
const BN_INDICATORS = ["(ক)", "(খ)", "(গ)", "(ঘ)", "(ঙ)", "(চ)", "(ছ)", "(জ)", "(ঝ)", "(ঞ)", "(ট)", "(ঠ)", "(ড)", "(ঢ)", "(ণ)"];

export function getRearrangeIndicator(index: number, isEnglish: boolean): string {
  if (isEnglish) {
    return EN_INDICATORS[index] || `(${String.fromCharCode(97 + index)})`;
  }
  return BN_INDICATORS[index] || `(${toBengaliDigits(index + 1)})`;
}

/**
 * Clean options renderer for Rearrange questions (used by picker card, alternative renderer, etc.)
 */
export function RenderRearrangeOptions({
  options = [],
  isEnglish = false,
  className = "",
  style,
}: {
  options?: string[];
  isEnglish?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  if (!options || options.length === 0) return null;

  return (
    <div className={cn("w-full space-y-1 my-1", className)} style={style}>
      {options.map((option, idx) => {
        const indicator = getRearrangeIndicator(idx, isEnglish);
        return (
          <div key={idx} className="flex items-baseline gap-2 text-foreground">
            <span className="font-bold shrink-0 select-none text-foreground min-w-[2em]" style={style}>
              {indicator}
            </span>
            <div className="flex-1 leading-normal text-justify" style={style}>
              <RenderMath text={option} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

const RearrangeEditableOption = ({
  text,
  indicator,
  itemKey,
  defaultStyle,
  className = "",
}: {
  text: string;
  indicator: string;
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
    const isBold =
      mergedStyle.fontWeight === "bold" || mergedStyle.fontWeight === 700 || mergedStyle.fontWeight === 600;
    setItemStyle(itemKey, { fontWeight: isBold ? "normal" : "bold" });
  };

  const changeSize = (delta: number) => {
    const currentSize = typeof mergedStyle.fontSize === "number" ? mergedStyle.fontSize : (parseFloat(String(mergedStyle.fontSize || 12)) || 12);
    setItemStyle(itemKey, { fontSize: currentSize + delta });
  };

  const changeAlign = (align: "left" | "center" | "right" | "justify") => {
    setItemStyle(itemKey, { textAlign: align });
  };

  return (
    <div className="relative group flex items-baseline gap-2 w-full">
      {isActive && (
        <div
          ref={toolbarRef}
          className="absolute -top-10 left-0 bg-white border border-border shadow-md rounded-md flex items-center p-1 gap-1 z-50 print:hidden text-xs text-foreground"
        >
          <button
            onClick={() => changeAlign("left")}
            className={`p-1 rounded hover:bg-muted ${mergedStyle.textAlign === "left" ? "bg-primary/10 text-primary" : ""}`}
            title="Align Left"
          >
            <AlignLeft size={14} />
          </button>
          <button
            onClick={() => changeAlign("center")}
            className={`p-1 rounded hover:bg-muted ${mergedStyle.textAlign === "center" ? "bg-primary/10 text-primary" : ""}`}
            title="Align Center"
          >
            <AlignCenter size={14} />
          </button>
          <button
            onClick={() => changeAlign("right")}
            className={`p-1 rounded hover:bg-muted ${mergedStyle.textAlign === "right" ? "bg-primary/10 text-primary" : ""}`}
            title="Align Right"
          >
            <AlignRight size={14} />
          </button>
          <button
            onClick={() => changeAlign("justify")}
            className={`p-1 rounded hover:bg-muted ${mergedStyle.textAlign === "justify" ? "bg-primary/10 text-primary" : ""}`}
            title="Justify"
          >
            <AlignJustify size={14} />
          </button>

          <div className="w-px h-4 bg-border mx-1" />

          <button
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
            onClick={() => changeSize(-1)}
            className="p-1 px-2 rounded hover:bg-muted font-mono leading-none"
            title="Decrease Font Size"
          >
            -
          </button>
          <span className="text-[10px] w-4 text-center font-medium">{parseFloat(String(mergedStyle.fontSize || 12)) || 12}</span>
          <button
            onClick={() => changeSize(1)}
            className="p-1 px-2 rounded hover:bg-muted font-mono leading-none"
            title="Increase Font Size"
          >
            +
          </button>
        </div>
      )}

      <span
        className="font-bold shrink-0 select-none text-foreground min-w-[2em]"
        style={{
          fontSize: typeof mergedStyle.fontSize === "number" ? `${mergedStyle.fontSize}pt` : mergedStyle.fontSize,
          fontFamily: mergedStyle.fontFamily,
          lineHeight: mergedStyle.lineHeight,
        }}
      >
        {indicator}
      </span>
      <div
        ref={textRef}
        onClick={() => setIsActive(true)}
        className={`cursor-pointer transition-colors flex-1 ${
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
        <RenderMath text={text} />
      </div>
    </div>
  );
};

export const RearrangeBlock = ({
  item,
  isContinuation = false,
  optionsSlice,
  hideAlternatives = false,
}: {
  item: any;
  isContinuation?: boolean;
  optionsSlice?: { start: number; end: number };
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

  const rawMarkDist = distStatus?.markDistribution || item.distribution?.markDistribution || item.markDistribution;
  let markDist = rawMarkDist;
  if (typeof rawMarkDist === "string") {
    try {
      markDist = JSON.parse(rawMarkDist);
    } catch {
      markDist = rawMarkDist;
    }
  }

  const getQuestionMark = (index: number, defaultMark: number) => {
    if (markDist) {
      if (Array.isArray(markDist)) {
        if (markDist[index] !== undefined && !isNaN(Number(markDist[index]))) {
          return Number(markDist[index]);
        }
      } else if (typeof markDist === "object" && markDist !== null) {
        const alphaKeys = ["a", "b", "c", "d", "e", "f", "g", "h"];
        const upperAlphaKeys = ["A", "B", "C", "D", "E", "F", "G", "H"];
        const bengaliKeys = ["ক", "খ", "গ", "ঘ", "ঙ", "চ", "ছ", "জ"];

        const keysToTry = [
          alphaKeys[index],
          upperAlphaKeys[index],
          bengaliKeys[index],
          String(index + 1),
          String(index),
          `q${index + 1}`,
          `mark${index + 1}`,
          `q${alphaKeys[index]}`,
        ].filter(Boolean) as string[];

        for (const k of keysToTry) {
          if (markDist[k] !== undefined && markDist[k] !== null && !isNaN(Number(markDist[k]))) {
            return Number(markDist[k]);
          }
        }

        const values = Object.values(markDist).filter((v: any) => v !== undefined && v !== null && !isNaN(Number(v)));
        if (values.length > 0) {
          if (values[index] !== undefined) {
            return Number(values[index]);
          }
          return Number(values[0]);
        }
      }
    }

    if (item.assignedMarks !== undefined && item.assignedMarks !== null) return Number(item.assignedMarks);
    if ((data.mark ?? data.marks ?? data.totalMarks) !== undefined && (data.mark ?? data.marks ?? data.totalMarks) !== null) {
      return Number(data.mark ?? data.marks ?? data.totalMarks);
    }
    return defaultMark;
  };

  const defaultMark = Number(
    distStatus?.marksPerQuestion ??
    item.distribution?.marksPerQuestion ??
    item.marksPerQuestion ??
    item.assignedMarks ??
    data.mark ??
    data.marks ??
    data.totalMarks ??
    10
  );

  const marksPerQuestion = getQuestionMark(item.orderIndex || 0, defaultMark);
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
    const distId = item.distributionId || data.distributionId || item.distribution?.id || distStatus?.distributionId || "default";
    const params = new URLSearchParams();
    params.set("mode", "exchange");
    params.set("questionPaperQuestionId", item.id);
    if (data.id) params.set("currentQuestionId", data.id);
    params.set("category", "REARRANGE");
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
      questionType: "REARRANGE",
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

  const getQuestionStyle = () => {
    return {
      fontSize: settings.fontSize ? `${settings.fontSize}pt` : undefined,
      fontFamily: settings.fontFamily,
      textAlign: "justify" as const,
      lineHeight: settings.lineHeight,
      fontWeight: settings.fontWeight || "normal",
    };
  };

  const questionStyle = getQuestionStyle();
  const isFirstItem = item.isFirstRearrange !== undefined ? item.isFirstRearrange : (item.orderIndex === 0);
  const masterNum = item.masterNumber || (item.orderIndex !== undefined ? item.orderIndex + 1 : 1);
  const [showAddAlternative, setShowAddAlternative] = useState(false);

  const defaultBnLabel = "নিচের বাক্যগুলো সঠিকভাবে সাজিয়ে লেখো:";
  const defaultEnLabel = "Rearrange the following sentences in correct order:";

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

  const allOptions: string[] = Array.isArray(data.options) ? data.options : [];
  const optionsStart = optionsSlice ? optionsSlice.start : 0;
  const options: string[] = optionsSlice
    ? allOptions.slice(optionsSlice.start, optionsSlice.end)
    : allOptions;
  const combinedContent = allOptions.join(" ");

  const isEnglish = isResourceEnglish({
    subjectName: distStatus?.subjectName || item.distribution?.subjectName || item.subjectName,
    questionTypeLabel: rawLabel,
    content: combinedContent,
  });

  const initialLabel =
    isEnglish && (!rawLabel || rawLabel === defaultBnLabel)
      ? defaultEnLabel
      : !isEnglish && (!rawLabel || rawLabel === defaultEnLabel)
        ? defaultBnLabel
        : rawLabel;

  // Mark distribution: total mark divided by number of question = total (e.g. 1 × 8 = 8)
  const total = marksPerQuestion;
  const numQuestions = allOptions.length;
  const rawPerQuestionMark = numQuestions > 0 ? total / numQuestions : total;
  const perQuestionMark = Math.round(rawPerQuestionMark * 100) / 100;

  return (
    <div
      className={`group relative -mx-4 px-4 hover:bg-muted/10 rounded-lg transition-colors flex flex-col break-inside-avoid ${breakClass} ${
        !isContinuation && isFirstItem ? "pt-0.5 pb-0" : "py-0 my-0"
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

      {/* HEADER ROW WITH NUMBER, SECTION LABEL AND MARKS */}
      {!isContinuation && isFirstItem && (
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
              initialLabel={initialLabel}
              fallbackLabel={isEnglish ? defaultEnLabel : defaultBnLabel}
              questionType="REARRANGE"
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
            {numQuestions > 1
              ? isEnglish
                ? `${perQuestionMark} × ${numQuestions} = ${total}`
                : `${toBengaliDigits(perQuestionMark)} × ${toBengaliDigits(numQuestions)} = ${toBengaliDigits(total)}`
              : attemptCount > 1
                ? isEnglish
                  ? `${marksPerQuestion} × ${attemptCount} = ${marksPerQuestion * attemptCount}`
                  : `${toBengaliDigits(marksPerQuestion)} × ${toBengaliDigits(attemptCount)} = ${toBengaliDigits(marksPerQuestion * attemptCount)}`
                : isEnglish
                  ? total
                  : toBengaliDigits(total)}
          </div>
        </div>
      )}

      {/* QUESTION CONTENT: REARRANGE OPTIONS */}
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

            <div data-split-body={item.id} className="flex-1 w-full min-w-0 flex flex-col space-y-1">
              {options.map((option, idx) => {
                const realIdx = optionsStart + idx;
                const indicator = getRearrangeIndicator(realIdx, isEnglish);
                const cleanOption = String(option || "").replace(/^\s*\(?[a-zA-Z0-9\u0980-\u09FF]{1,3}\)[\s.:-]*/, "").trim();
                return (
                  <RearrangeEditableOption
                    key={realIdx}
                    text={cleanOption || option}
                    indicator={indicator}
                    itemKey={`${item.id}-rearrange-opt-${realIdx}`}
                    defaultStyle={questionStyle}
                    className="w-full text-justify"
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ALTERNATIVE QUESTIONS (OR Questions) */}
      {!hideAlternatives && item.alternatives && item.alternatives.length > 0 && (
        <div className="w-full mt-1">
          <AlternativeQuestionRenderer
            paperId={paperId || ""}
            parentQuestionId={item.id}
            alternatives={item.alternatives}
            settings={settings}
            masterNumber={masterNum}
            primaryMarks={item.assignedMarks ?? item.distribution?.marksPerQuestion ?? marksPerQuestion}
          />
        </div>
      )}

      <AddAlternativeModal
        open={showAddAlternative}
        onOpenChange={setShowAddAlternative}
        paperId={paperId || ""}
        primaryQuestionId={item.id}
        primaryQuestionContentId={data.id}
        primaryQuestionType="REARRANGE"
        subjectId={item.subjectId || distStatus?.subjectId || ""}
        primaryMarks={item.assignedMarks ?? item.distribution?.marksPerQuestion ?? marksPerQuestion}
        masterNumber={masterNum}
        distributionId={item.distributionId || data.distributionId || distStatus?.distributionId}
      />

      {!hideAlternatives && <BlockBreakIndicator id={item.id} position="after" />}
    </div>
  );
};
