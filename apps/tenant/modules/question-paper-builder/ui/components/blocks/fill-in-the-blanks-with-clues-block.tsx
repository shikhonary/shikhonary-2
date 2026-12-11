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

/**
 * 5-column table grid layout with black borders for clues box
 */
export function RenderCluesTable({
  clues,
  className = "",
  style,
  compact = false,
}: {
  clues?: string[];
  className?: string;
  style?: React.CSSProperties;
  compact?: boolean;
}) {
  if (!clues || clues.length === 0) return null;

  if (compact) {
    return (
      <div
        className={cn(
          "w-full min-w-0 rounded-xl border border-border/70 bg-muted/25 dark:bg-white/[0.03] p-1.5 grid grid-cols-2 sm:grid-cols-3 gap-1",
          className
        )}
      >
        {clues.map((clue, idx) => (
          <div
            key={idx}
            className="min-w-0 px-2 py-1 rounded-lg bg-card border border-border/60 text-[11px] font-medium text-foreground text-center break-words leading-snug flex items-center justify-center"
          >
            <RenderMath text={clue} />
          </div>
        ))}
      </div>
    );
  }

  const columnsCount = 5;
  const rows: string[][] = [];

  for (let i = 0; i < clues.length; i += columnsCount) {
    rows.push(clues.slice(i, i + columnsCount));
  }

  return (
    <div className={cn("w-full max-w-2xl overflow-x-auto my-1", className)}>
      <table
        className="w-full border-collapse border border-black text-center bg-white"
        style={style ? { ...style, textAlign: "center" } : { textAlign: "center" }}
      >
        <tbody>
          {rows.map((row, rIdx) => (
            <tr key={rIdx}>
              {Array.from({ length: columnsCount }).map((_, cIdx) => {
                const clue = row[cIdx];
                return (
                  <td
                    key={cIdx}
                    className={cn(
                      "border border-black px-2 py-0.5 font-medium text-black leading-tight text-center",
                      !clue && "text-transparent select-none"
                    )}
                    style={
                      style
                        ? { fontSize: style.fontSize, fontFamily: style.fontFamily, textAlign: "center" }
                        : { textAlign: "center" }
                    }
                  >
                    {clue ? <RenderMath text={clue} /> : ""}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Highlights sequential blank indicators e.g. (a) _________, (b) ..., with RenderMath support
 */
export function RenderFillInTheBlanksContent({ text, className = "", isMath = false }: { text?: string; className?: string; isMath?: boolean }) {
  if (!text) return null;

  // Split by gap patterns like (a) ________ or (a) _______
  const parts = text.split(/(\([a-z]\)\s*_{2,})/gi);

  return (
    <span className={className}>
      {parts.map((part, index) => {
        if (/^\([a-z]\)\s*_{2,}/i.test(part)) {
          return (
            <span
              key={index}
              className="font-bold inline-block mx-0.5 tracking-tight"
            >
              <RenderMath text={part} isMath={isMath} />
            </span>
          );
        }
        return <RenderMath key={index} text={part} isMath={isMath} />;
      })}
    </span>
  );
}

const FillInTheBlanksEditableText = ({ 
  text, 
  itemKey, 
  defaultStyle,
  className = "",
  isMath = false,
}: { 
  text: string, 
  itemKey: string, 
  defaultStyle: any,
  className?: string,
  isMath?: boolean,
}) => {
  const [isActive, setIsActive] = useState(false);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const setItemStyle = useBuilderStore(state => state.setItemStyle);
  const itemStyles = useBuilderStore(state => state.settings.itemStyles);
  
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
    const currentSize = typeof mergedStyle.fontSize === "number" ? mergedStyle.fontSize : (parseFloat(String(mergedStyle.fontSize || 12)) || 12);
    setItemStyle(itemKey, { fontSize: currentSize + delta });
  };
  
  const changeAlign = (align: "left" | "center" | "right" | "justify") => {
    setItemStyle(itemKey, { textAlign: align });
  };

  return (
    <div className="relative group flex-1">
      {isActive && (
        <div ref={toolbarRef} className="absolute -top-10 left-0 bg-white border border-border shadow-md rounded-md flex items-center p-1 gap-1 z-50 print:hidden text-xs text-foreground">
          <button onClick={() => changeAlign("left")} className={`p-1 rounded hover:bg-muted ${mergedStyle.textAlign === "left" ? "bg-primary/10 text-primary" : ""}`} title="Align Left"><AlignLeft size={14} /></button>
          <button onClick={() => changeAlign("center")} className={`p-1 rounded hover:bg-muted ${mergedStyle.textAlign === "center" ? "bg-primary/10 text-primary" : ""}`} title="Align Center"><AlignCenter size={14} /></button>
          <button onClick={() => changeAlign("right")} className={`p-1 rounded hover:bg-muted ${mergedStyle.textAlign === "right" ? "bg-primary/10 text-primary" : ""}`} title="Align Right"><AlignRight size={14} /></button>
          <button onClick={() => changeAlign("justify")} className={`p-1 rounded hover:bg-muted ${mergedStyle.textAlign === "justify" ? "bg-primary/10 text-primary" : ""}`} title="Justify"><AlignJustify size={14} /></button>
          
          <div className="w-px h-4 bg-border mx-1"></div>
          
          <button onClick={toggleBold} className={`p-1 rounded hover:bg-muted ${mergedStyle.fontWeight === "bold" || mergedStyle.fontWeight === 700 ? "bg-primary/10 text-primary" : ""}`} title="Toggle Bold"><Bold size={14} /></button>
          
          <div className="w-px h-4 bg-border mx-1"></div>
          
          <button onClick={() => changeSize(-1)} className="p-1 px-2 rounded hover:bg-muted font-mono leading-none" title="Decrease Font Size">-</button>
          <span className="text-[10px] w-4 text-center font-medium">{parseFloat(String(mergedStyle.fontSize || 12)) || 12}</span>
          <button onClick={() => changeSize(1)} className="p-1 px-2 rounded hover:bg-muted font-mono leading-none" title="Increase Font Size">+</button>
        </div>
      )}
      
      <div 
        ref={textRef}
        onClick={() => setIsActive(true)}
        className={`cursor-pointer transition-colors ${isActive ? "bg-primary/5 ring-1 ring-primary/20 rounded-sm" : "hover:bg-muted/30 rounded-sm"} ${className}`}
        style={{
          fontSize: typeof mergedStyle.fontSize === "number" ? `${mergedStyle.fontSize}pt` : mergedStyle.fontSize,
          fontFamily: mergedStyle.fontFamily,
          lineHeight: mergedStyle.lineHeight,
          textAlign: mergedStyle.textAlign,
          fontWeight: mergedStyle.fontWeight,
        }}
      >
        <RenderFillInTheBlanksContent text={text} isMath={isMath} />
      </div>
    </div>
  );
};

export const FillInTheBlanksWithCluesBlock = ({
  item,
  isContinuation = false,
  contentOverride,
  optionsSlice,
  hideAlternatives = false,
}: {
  item: any;
  isContinuation?: boolean;
  contentOverride?: string;
  optionsSlice?: { start: number; end: number };
  hideAlternatives?: boolean;
}) => {
  const router = useRouter();
  const paperId = useBuilderStore((state) => state.paperId);
  const settings = useBuilderStore((state) => state.settings);
  const data = item.data || {};

  const { mutate: removeQuestion, isPending: isRemoving } = useRemoveQuestion();
  const { data: statuses } = useQuestionPaperDistributionStatuses(paperId || "");
  const distStatus = statuses?.find((s: any) => s.distributionId === (item.distributionId || data.distributionId || item.distribution?.id));
  const rawMarkDist = distStatus?.markDistribution || item.distribution?.markDistribution || item.markDistribution;
  let markDist = rawMarkDist;
  if (typeof rawMarkDist === "string") {
    try {
      markDist = JSON.parse(rawMarkDist);
    } catch (e) {
      markDist = rawMarkDist;
    }
  }

  const marksPerQuestion = Number(
    item.assignedMarks ??
    item.marksPerQuestion ??
    distStatus?.marksPerQuestion ??
    item.distribution?.marksPerQuestion ??
    0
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
    const distId = item.distributionId || data.distributionId || item.distribution?.id || distStatus?.distributionId || "default";
    const params = new URLSearchParams();
    params.set("mode", "exchange");
    params.set("questionPaperQuestionId", item.id);
    if (data.id) params.set("currentQuestionId", data.id);
    params.set("category", "FILL_IN_THE_BLANKS_WITH_CLUES");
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
      questionType: "FILL_IN_THE_BLANKS_WITH_CLUES",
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
      fontWeight: settings.fontWeight || "normal"
    };
  };

  const questionStyle = getQuestionStyle();

  const subLabels = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l", "m", "n", "o", "p", "q", "r", "s", "t", "u", "v", "w", "x", "y", "z"];
  const label = subLabels[item.orderIndex] || "";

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

  const [showAddAlternative, setShowAddAlternative] = useState(false);

  // Content or Options check: either passage content and/or discrete sentence options
  const resolvedPassage = contentOverride !== undefined ? contentOverride : data.content;
  const allOptionsList: string[] = Array.isArray(data.options) ? data.options : [];
  const optionsStart = optionsSlice ? optionsSlice.start : 0;
  const optionsList: string[] = optionsSlice
    ? allOptionsList.slice(optionsSlice.start, optionsSlice.end)
    : allOptionsList;
  const hasPassageContent =
    !(isContinuation && optionsSlice) &&
    Boolean(resolvedPassage && typeof resolvedPassage === "string" && resolvedPassage.trim());
  const hasOptionsList = optionsList.length > 0;

  return (
    <div className={`group relative -mx-4 px-4 hover:bg-muted/10 rounded-lg transition-colors flex flex-col break-inside-avoid ${breakClass} ${!isContinuation && item.isFirstFillInTheBlanksWithClues ? "pt-0.5 pb-0" : "py-0 my-0"}`}>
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
          className={`px-2 py-1 text-xs hover:bg-destructive/10 transition-colors text-destructive flex items-center gap-1 cursor-pointer ${isRemoving ? "opacity-50" : ""}`}
          title="প্রশ্নটি ডিলিট করুন"
        >
          {isRemoving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
          ডিলিট
        </button>
      </div>
      )}

      {!isContinuation && <BlockBreakIndicator id={item.id} />}

      {!isContinuation && item.isFirstFillInTheBlanksWithClues && (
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
              {item.masterNumber || 1}.
            </span>
            <EditableSectionLabel
              distributionId={item.distributionId || data.distributionId || item.distribution?.id}
              initialLabel={distStatus?.questionTypeLabel || item.distribution?.questionTypeLabel || item.questionTypeLabel}
              fallbackLabel="Fill in the blanks with the words from the box. You may need to change the forms of some words. You may use one word more than once:"
              questionType="FILL_IN_THE_BLANKS_WITH_CLUES"
              questionCount={distStatus?.questionCount ?? item.distribution?.questionCount ?? distStatus?.targetCount ?? item.totalQuestions}
              questionsToAttempt={(distStatus as any)?.questionsToAttempt ?? item.distribution?.questionsToAttempt ?? item.attemptCount}
              readOnly
              className="flex-1 block text-justify"
              style={{
                fontSize: questionStyle.fontSize,
                fontFamily: questionStyle.fontFamily,
                textAlign: "justify",
              }}
            />
          </div>
          <div className="font-bold whitespace-nowrap text-right shrink-0 ml-2" style={{
            fontSize: questionStyle.fontSize,
            fontFamily: questionStyle.fontFamily,
          }}>
            {marksPerQuestion * (attemptCount || 1)}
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
              {item.masterNumber || 1}.
            </span>
            {!isContinuation && item.totalQuestions > 1 && renderSubQuestionLabel(label)}
            
            <div className="flex-1 w-full min-w-0 flex flex-col items-center">
              {/* Clues Box Table */}
              {!isContinuation && (
                <RenderCluesTable clues={data.clues} style={{ ...questionStyle, textAlign: "center" }} />
              )}

              {/* Passage with blanks OR discrete options */}
              <div data-split-body={item.id} className="w-full">
                {hasPassageContent && (
                  <FillInTheBlanksEditableText 
                    text={resolvedPassage || ""}
                    itemKey={`${item.id}-question`}
                    defaultStyle={questionStyle}
                    className="m-0 w-full whitespace-pre-wrap leading-relaxed text-justify"
                  />
                )}

                {hasOptionsList && (
                  <div className={`space-y-1 ${hasPassageContent ? "mt-2" : ""}`}>
                    {optionsList.map((opt: string, optIdx: number) => {
                      const realOptIdx = optionsStart + optIdx;
                      const match = opt.match(/^\s*\(?([a-zA-Z0-9]+)\)[\s.:-]*(.*)$/);
                      const optLabel: string = match?.[1] || subLabels[realOptIdx] || String(realOptIdx + 1);
                      const optText: string = (match?.[2] !== undefined ? match[2] : opt) || "";

                      return (
                        <div key={realOptIdx} className="flex gap-2 items-start w-full">
                          {renderSubQuestionLabel(optLabel)}
                          <div className="flex-1 min-w-0">
                            <FillInTheBlanksEditableText 
                              text={optText}
                              itemKey={`${item.id}-option-${realOptIdx}`}
                              defaultStyle={questionStyle}
                              className="m-0 w-full leading-relaxed text-justify"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Attached Alternatives */}
          {!hideAlternatives && item.alternatives && item.alternatives.length > 0 && (
            <AlternativeQuestionRenderer
              paperId={paperId || ""}
              parentQuestionId={item.id}
              alternatives={item.alternatives}
              settings={settings}
              masterNumber={item.masterNumber || (item.orderIndex + 1)}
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
        primaryQuestionType="FILL_IN_THE_BLANKS_WITH_CLUES"
        subjectId={item.subjectId || distStatus?.subjectId || ""}
        primaryMarks={item.assignedMarks ?? item.distribution?.marksPerQuestion ?? marksPerQuestion}
        masterNumber={item.masterNumber || (item.orderIndex + 1)}
        distributionId={item.distributionId || data.distributionId || distStatus?.distributionId}
      />

      {!hideAlternatives && <BlockBreakIndicator id={item.id} position="after" />}
    </div>
  );
};
