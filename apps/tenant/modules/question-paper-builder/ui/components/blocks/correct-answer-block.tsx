import React, { useState, useRef, useEffect } from "react";
import { RenderMath } from "@workspace/ui/components/render-math";
import { QuestionAttachments } from "@workspace/ui/components/question-attachments";
import { useBuilderStore } from "../../../store/use-builder-store";
import { AlignLeft, AlignCenter, AlignRight, AlignJustify, Bold, Trash2, Loader2 } from "lucide-react";
import { useRemoveQuestion, useQuestionPaperDistributionStatuses } from "@/modules/question-paper/services/use-question-paper";
import { EditableSectionLabel } from "./editable-section-label";
import { McqOptionLabel, isCorrectMcqOption, getIndicatorFontSize, getMcqOptionGridClass, useBuilderRenderMode } from "./mcq-option-label";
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

const EditableItem = ({ 
  content, 
  itemKey, 
  defaultStyle,
  className = ""
}: { 
  content: React.ReactNode; 
  itemKey: string; 
  defaultStyle: any;
  className?: string;
}) => {
  const rawText =
    typeof content === "string"
      ? content
      : React.isValidElement(content) && typeof (content.props as any)?.text === "string"
      ? ((content.props as any).text as string)
      : null;

  if (rawText !== null) {
    const isMath =
      React.isValidElement(content) && (content.props as any)?.isMath !== undefined
        ? Boolean((content.props as any).isMath)
        : undefined;
    return (
      <InlineEditableText
        text={rawText}
        itemKey={itemKey}
        defaultStyle={defaultStyle}
        className={className}
        wrapperClassName="relative group inline-block w-full"
        isMath={isMath}
      />
    );
  }

  return (
    <div
      className={className}
      style={{
        fontSize: typeof defaultStyle?.fontSize === "number" ? `${defaultStyle.fontSize}pt` : defaultStyle?.fontSize,
        fontFamily: defaultStyle?.fontFamily,
        lineHeight: defaultStyle?.lineHeight,
        textAlign: defaultStyle?.textAlign,
        fontWeight: defaultStyle?.fontWeight,
      }}
    >
      {content}
    </div>
  );
};

export const CorrectAnswerBlock = ({ item, hideContext = false, contextInstruction = "" }: { item: any, hideContext?: boolean, contextInstruction?: string }) => {
  const data = item.data || {};
  const paperId = useBuilderStore((state) => state.paperId);
  const settings = useBuilderStore((state) => state.settings);
  const setMcqOptionLayout = useBuilderStore((state) => state.setMcqOptionLayout);
  const setMcqStatementLayout = useBuilderStore((state) => state.setMcqStatementLayout);
  
  const { mutate: removeQuestion, isPending: isRemoving } = useRemoveQuestion();
  const { data: statuses } = useQuestionPaperDistributionStatuses(paperId || "");
  const distStatus = statuses?.find((s: any) => s.distributionId === (item.distributionId || data.distributionId || item.distribution?.id));

  const handleRemove = () => {
    if (!paperId) return;
    removeQuestion({
      questionPaperId: paperId,
      questionId: data.id || item.id,
      questionType: "MCQ",
    });
  };

  const defaultMark = Number(
    distStatus?.marksPerQuestion ??
    item.distribution?.marksPerQuestion ??
    item.marksPerQuestion ??
    item.assignedMarks ??
    data.mark ??
    data.marks ??
    1
  );

  const marksPerQuestion = defaultMark;
  const attemptCount = Number(
    (distStatus as any)?.questionsToAttempt ??
    item.distribution?.questionsToAttempt ??
    item.attemptCount ??
    distStatus?.targetCount ??
    item.totalQuestions ??
    1
  );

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

  const isFlowMode = useBuilderRenderMode() === "flow";
  const displayOptions = item.overrides?.shuffledOptions || data.options || item.contentSnapshot?.options || [];
  const columns = settings.mcqOptionLayouts?.[item.id] || settings.mcqOptionColumns || 2;
  const gridClass = getMcqOptionGridClass(columns, displayOptions, isFlowMode);

  const hasStatements = Boolean(data.statements && data.statements.length > 0);
  const stmtColumns = settings.mcqStatementLayouts?.[item.id] || settings.mcqStatementColumns || 1;
  const stmtCount = data.statements?.length || 0;
  const stmtGridClass = stmtColumns === 1
    ? "grid-cols-1"
    : stmtColumns === 2
    ? "grid-cols-2"
    : stmtCount === 3
    ? "grid-cols-3"
    : stmtCount === 2
    ? "grid-cols-2"
    : "grid-cols-4";

  const getQuestionStyle = () => ({
    fontSize: settings.fontSize ? `${settings.fontSize}pt` : undefined,
    fontFamily: settings.fontFamily,
    textAlign: "left" as const,
    lineHeight: settings.lineHeight,
    fontWeight: settings.fontWeight || "normal"
  });

  const getContextStyle = () => ({
    fontSize: settings.fontSize ? `${settings.fontSize}pt` : undefined,
    fontFamily: settings.fontFamily,
    textAlign: "left" as const,
    lineHeight: settings.lineHeight,
    fontWeight: "medium" as const
  });

  const questionStyle = getQuestionStyle();
  const contextStyle = getContextStyle();
  const isCombined = (data.type || "").toUpperCase() === "COMBINED";
  const hasStimulusBanner = isCombined || Boolean(contextInstruction);
  const effectiveAttachments = (Array.isArray(data.attachments) && data.attachments.length > 0)
    ? data.attachments
    : (data.questionUrl ? [{ type: "image", url: data.questionUrl }] : []);
  const isAnswerMode = Boolean(settings.isAnswerMode);
  
  return (
    <div className={`group relative -mx-4 px-4 hover:bg-muted/10 rounded-lg transition-colors flex flex-col ${breakClass} ${item.isFirstCorrectAnswer ? "pt-0.5 pb-0" : "py-0 my-0"}`}
         style={{ fontSize: `${settings.fontSize || 13}pt`, fontFamily: settings.fontFamily }}>
         
      {/* Hover Controls */}
      <div className="absolute top-0 right-4 opacity-0 group-hover:opacity-100 transition-opacity bg-white border shadow-sm rounded-md hidden xl:flex overflow-hidden z-10 print:hidden items-center whitespace-nowrap">
        {hasStatements && (
          <div className="flex items-center border-r bg-muted/20">
            <span className="px-1.5 py-1 text-[10px] text-muted-foreground font-semibold select-none" title="বিবৃতি/উক্তি লেআউট">
              বিবৃতি:
            </span>
            <button 
              type="button"
              onClick={() => setMcqStatementLayout(item.id, 1)}
              className={`px-2 py-1 text-xs hover:bg-muted transition-colors ${stmtColumns === 1 ? "bg-muted font-bold text-primary" : "text-muted-foreground"}`}
              title="প্রতি লাইনে ১টি বিবৃতি"
            >
              1
            </button>
            <button 
              type="button"
              onClick={() => setMcqStatementLayout(item.id, 2)}
              className={`px-2 py-1 text-xs hover:bg-muted border-l transition-colors ${stmtColumns === 2 ? "bg-muted font-bold text-primary" : "text-muted-foreground"}`}
              title="প্রতি লাইনে ২টি বিবৃতি"
            >
              2
            </button>
            <button 
              type="button"
              onClick={() => setMcqStatementLayout(item.id, 4)}
              className={`px-2 py-1 text-xs hover:bg-muted border-l transition-colors ${stmtColumns === 4 ? "bg-muted font-bold text-primary" : "text-muted-foreground"}`}
              title="সবগুলো এক লাইনে / প্রতি লাইনে ৪টি বিবৃতি"
            >
              4
            </button>
          </div>
        )}

        <div className="flex items-center">
          {hasStatements && (
            <span className="px-1.5 py-1 text-[10px] text-muted-foreground font-semibold select-none border-r bg-muted/20" title="অপশন লেআউট">
              অপশন:
            </span>
          )}
          <button 
            type="button"
            onClick={() => setMcqOptionLayout(item.id, 1)}
            className={`px-2 py-1 text-xs hover:bg-muted transition-colors ${columns === 1 ? "bg-muted font-bold text-primary" : "text-muted-foreground"}`}
            title="প্রতি লাইনে ১টি অপশন"
          >
            1
          </button>
          <button 
            type="button"
            onClick={() => setMcqOptionLayout(item.id, 2)}
            className={`px-2 py-1 text-xs hover:bg-muted border-l transition-colors ${columns === 2 ? "bg-muted font-bold text-primary" : "text-muted-foreground"}`}
            title="প্রতি লাইনে ২টি অপশন"
          >
            2
          </button>
          <button 
            type="button"
            onClick={() => setMcqOptionLayout(item.id, 4)}
            className={`px-2 py-1 text-xs hover:bg-muted border-l transition-colors ${columns === 4 ? "bg-muted font-bold text-primary" : "text-muted-foreground"}`}
            title="প্রতি লাইনে ৪টি অপশন"
          >
            4
          </button>
        </div>
        <button 
          onClick={handleRemove}
          disabled={isRemoving}
          className={`px-2 py-1 text-xs hover:bg-destructive/10 border-l transition-colors text-destructive flex items-center gap-1 ${isRemoving ? "opacity-50" : ""}`}
          title="প্রশ্নটি ডিলিট করুন"
        >
          {isRemoving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
          ডিলিট
        </button>
      </div>

      {/* Section Header: rendered on the first question of the distribution */}
      {item.isFirstCorrectAnswer && item.type !== "MCQ" && (
        <div className="flex justify-between items-start w-full mb-0.5">
          <div 
            className="font-bold ml-[0px] flex items-baseline gap-2" 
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
              {toBengaliDigits(item.masterNumber || 1)}।
            </span>
            <EditableSectionLabel
              distributionId={item.distributionId || data.distributionId || item.distribution?.id}
              initialLabel={distStatus?.questionTypeLabel || item.distribution?.questionTypeLabel || item.questionTypeLabel}
              fallbackLabel="সঠিক উত্তরটি উত্তরপত্রে লেখো:"
              questionType="CORRECT_ANSWER"
              questionCount={distStatus?.questionCount ?? item.distribution?.questionCount ?? distStatus?.targetCount ?? item.totalQuestions}
              questionsToAttempt={(distStatus as any)?.questionsToAttempt ?? item.distribution?.questionsToAttempt ?? item.attemptCount}
              style={{
                fontSize: questionStyle.fontSize,
                fontFamily: questionStyle.fontFamily,
              }}
            />
          </div>
          <div className="font-bold whitespace-nowrap text-right shrink-0" style={{
            fontSize: questionStyle.fontSize,
            fontFamily: questionStyle.fontFamily,
          }}>
            {attemptCount > 1
              ? `${toBengaliDigits(marksPerQuestion)} × ${toBengaliDigits(attemptCount)} = ${toBengaliDigits(marksPerQuestion * attemptCount)}`
              : toBengaliDigits(marksPerQuestion * (attemptCount || 1))}
          </div>
        </div>
      )}

      {/* Top Banner & Stimulus: for COMBINED or questions with shared stimulus instruction */}
      {hasStimulusBanner && !hideContext && (
        <div className="flex items-start gap-2 w-full pt-1.5 mb-0.5 ml-[1.8em] pl-2">
          <span
            className="font-bold shrink-0 min-w-[1.8em] invisible select-none pointer-events-none"
            style={{
              fontSize: questionStyle.fontSize,
              fontFamily: questionStyle.fontFamily,
            }}
            aria-hidden="true"
          >
            {toBengaliDigits(item.orderIndex + 1)}।
          </span>
          <div className="flex-1 w-full min-w-0">
            {contextInstruction && (
              <div className="font-bold mb-0.5">
                {contextInstruction}
              </div>
            )}
            {(data.questionContext?.text || data.context) && (
              <div className="italic opacity-80 whitespace-pre-wrap w-full mb-0.5">
                <EditableItem 
                  content={<RenderMath text={data.questionContext?.text || data.context} />}
                  itemKey={`${item.id}-context`}
                  defaultStyle={contextStyle}
                />
              </div>
            )}
            {/* Shared Attachments for COMBINED / shared stimulus questions */}
            <QuestionAttachments attachments={effectiveAttachments} isMath={data.isMath ?? true} itemKeyPrefix={item.id} />
          </div>
        </div>
      )}

      <div className="flex items-start gap-2 ml-[1.8em] pl-2">
        {(() => {
          const qItemKey = `${item.id}-q`;
          const qCustomStyle = settings.itemStyles?.[qItemKey];
          const qFontSize = qCustomStyle?.fontSize
            ? (typeof qCustomStyle.fontSize === "number" ? `${qCustomStyle.fontSize}pt` : qCustomStyle.fontSize)
            : questionStyle.fontSize;
          const qFontFamily = qCustomStyle?.fontFamily || questionStyle.fontFamily;

          return (
            <span
              className="font-bold shrink-0 min-w-[1.8em]"
              style={{
                fontSize: qFontSize,
                fontFamily: qFontFamily,
              }}
            >
              {toBengaliDigits(item.orderIndex + 1)}।
            </span>
          );
        })()}
        <div className="flex-1 w-full min-w-0">
          <div className="font-bold w-full">
            <EditableItem 
              content={<RenderMath text={data.question} />}
              itemKey={`${item.id}-q`}
              defaultStyle={{ ...questionStyle, fontWeight: "bold" }}
            />
          </div>

          {/* Attachments for standalone questions rendered directly below question (hidden if question has a top stimulus banner or is a child question) */}
          {!hasStimulusBanner && !hideContext && effectiveAttachments.length > 0 && (
            <QuestionAttachments attachments={effectiveAttachments} isMath={data.isMath ?? true} itemKeyPrefix={item.id} />
          )}
              
          {hasStatements && (
            <>
              <div className={`grid gap-x-2 gap-y-0.5 ${stmtGridClass}`}>
                {data.statements.map((stmt: string, i: number) => {
                  const stmtKey = `${item.id}-stmt-${i}`;
                  const stmtCustomStyle = settings.itemStyles?.[stmtKey];
                  const stmtFontSize = stmtCustomStyle?.fontSize
                    ? (typeof stmtCustomStyle.fontSize === "number" ? `${stmtCustomStyle.fontSize}pt` : stmtCustomStyle.fontSize)
                    : questionStyle.fontSize;
                  const stmtFontFamily = stmtCustomStyle?.fontFamily || questionStyle.fontFamily;

                  return (
                    <div key={i} className="flex gap-2 w-full min-w-0 items-start">
                      <span 
                        className="opacity-70 shrink-0"
                        style={{
                          fontSize: stmtFontSize,
                          fontFamily: stmtFontFamily,
                        }}
                      >
                        {["i", "ii", "iii", "iv"][i] || (i + 1)}.
                      </span>
                      <span className="w-full min-w-0">
                        <EditableItem 
                          content={<RenderMath text={stmt} />}
                          itemKey={stmtKey}
                          defaultStyle={questionStyle}
                        />
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="font-bold">নিচের কোনটি সঠিক?</div>
            </>
          )}
          
          <div className={`grid gap-x-2 gap-y-0 ${gridClass}`}>
            {(() => {
              const displayOptions = item.overrides?.shuffledOptions || data.options || item.contentSnapshot?.options || [];
              const mcqPayload = {
                answer: item.overrides?.answer ?? data.answer ?? item.contentSnapshot?.answer ?? item.answer,
                options: data.options ?? item.contentSnapshot?.options ?? [],
                shuffledOptions: item.overrides?.shuffledOptions,
                overrides: item.overrides,
                contentSnapshot: item.contentSnapshot,
              };

              return displayOptions.map((opt: string, i: number) => {
                const label = ["ক", "খ", "গ", "ঘ"][i] || "";
                const isFilledAnswer = isAnswerMode && isCorrectMcqOption(mcqPayload, opt, i);
                const optItemKey = `${item.id}-opt-${i}`;
                const optCustomStyle = settings.itemStyles?.[optItemKey];
                const baseFontSize = optCustomStyle?.fontSize ?? settings.fontSize ?? 13;
                const indicatorFontSize = getIndicatorFontSize(baseFontSize);
                const effectiveFontFamily = optCustomStyle?.fontFamily || settings.fontFamily;
                
                return (
                  <div key={i} className="flex gap-1.5 items-start w-full min-w-0">
                    <McqOptionLabel
                      label={label}
                      optionStyle={settings.optionStyle}
                      isFilledAnswer={isFilledAnswer}
                      fontSize={indicatorFontSize}
                      fontFamily={effectiveFontFamily}
                    />
                    <span className="w-full min-w-0">
                      <EditableItem 
                        content={<RenderMath text={opt} />}
                        itemKey={optItemKey}
                        defaultStyle={questionStyle}
                      />
                    </span>
                  </div>
                );
              });
            })()}
          </div>
        </div>
      </div>
    </div>
  );
};
