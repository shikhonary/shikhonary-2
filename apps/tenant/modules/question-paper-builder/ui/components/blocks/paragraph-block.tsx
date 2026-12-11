import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { RenderMath } from "@workspace/ui/components/render-math";
import { useBuilderStore } from "../../../store/use-builder-store";
import { AlignLeft, AlignCenter, AlignRight, AlignJustify, Bold, Trash2, Loader2, ArrowLeftRight } from "lucide-react";
import { useRemoveQuestion, useQuestionPaperDistributionStatuses } from "@/modules/question-paper/services/use-question-paper";
import { AlternativeQuestionRenderer } from "./alternative-question-renderer";
import { EditableSectionLabel } from "./editable-section-label";
import { isResourceEnglish } from "@workspace/utils";
import { BlockBreakButton, BlockBreakIndicator } from "./block-break-control";
import { QuestionPositionControl } from "./question-position-control";

const toBengaliDigits = (num?: number | string | null): string => {
  if (num === null || num === undefined || num === "") return "";
  const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return num
    .toString()
    .split("")
    .map((digit) => (/\d/.test(digit) ? bengaliDigits[parseInt(digit)] : digit))
    .join("");
};

const ParagraphEditableText = ({ 
  text, 
  itemKey, 
  defaultStyle,
  className = ""
}: { 
  text: string, 
  itemKey: string, 
  defaultStyle: any,
  className?: string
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
        <RenderMath text={text} />
      </div>
    </div>
  );
};

export const ParagraphBlock = ({ item }: { item: any }) => {
  const router = useRouter();
  const paperId = useBuilderStore((state) => state.paperId);
  const settings = useBuilderStore((state) => state.settings);
  const data = item.data || {};

  const { mutate: removeQuestion, isPending: isRemoving } = useRemoveQuestion();
  const { data: statuses } = useQuestionPaperDistributionStatuses(paperId || "");
  const distStatus = statuses?.find((s: any) => s.distributionId === (item.distributionId || data.distributionId || item.distribution?.id));

  const handleExchange = () => {
    if (!paperId) return;
    const distId = item.distributionId || data.distributionId || distStatus?.distributionId || "default";
    const params = new URLSearchParams();
    params.set("mode", "exchange");
    params.set("questionPaperQuestionId", item.id);
    if (data.id) params.set("currentQuestionId", data.id);
    params.set("category", "PARAGRAPH");
    const mNum = item.masterNumber || (item.orderIndex !== undefined ? item.orderIndex + 1 : 1);
    if (mNum) params.set("masterNumber", String(mNum));
    if (item.sectionId) params.set("sectionId", item.sectionId);
    if (item.subSectionId) params.set("subSectionId", item.subSectionId);

    router.push(`/question-papers/${paperId}/distributions/${distId}/pick?${params.toString()}`);
  };
  const rawMarkDist = distStatus?.markDistribution || item.distribution?.markDistribution || item.markDistribution;
  let markDist = rawMarkDist;
  if (typeof rawMarkDist === "string") {
    try {
      markDist = JSON.parse(rawMarkDist);
    } catch (e) {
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
    if ((data.mark ?? data.marks) !== undefined && (data.mark ?? data.marks) !== null) return Number(data.mark ?? data.marks);
    return defaultMark;
  };

  const defaultMark = Number(
    distStatus?.marksPerQuestion ??
    item.distribution?.marksPerQuestion ??
    item.marksPerQuestion ??
    item.assignedMarks ??
    data.mark ??
    data.marks ??
    10
  );

  const marksPerQuestion = getQuestionMark(item.orderIndex, defaultMark);
  const attemptCount = Number(
    (distStatus as any)?.questionsToAttempt ??
    item.distribution?.questionsToAttempt ??
    item.attemptCount ??
    distStatus?.targetCount ??
    item.totalQuestions ??
    1
  );

  const handleRemove = () => {
    if (!paperId) return;
    removeQuestion({
      questionPaperId: paperId,
      questionId: data.id || item.id,
      questionType: "PARAGRAPH",
    });
  };

  const rawLabel = 
    distStatus?.questionTypeLabel ||
    item.distribution?.questionTypeLabel ||
    item.questionTypeLabel ||
    distStatus?.questionTypeName ||
    item.distribution?.questionTypeName;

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

  const renderMethod = Number(
    item.renderMethod ??
    item.distribution?.renderMethod ??
    distStatus?.renderMethod ??
    1
  );

  const rawTitle = data.name || data.title || data.question || "";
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

  const formatDirectParagraphPrompt = (title: string, english: boolean) => {
    if (!title || !title.trim()) return "";
    const cleanTitle = title.trim();
    if (english) {
      if (/write\s+(a\s+)?paragraph/i.test(cleanTitle)) {
        return cleanTitle;
      }
      const unquoted = cleanTitle.replace(/^['"‘’“]+|['"‘’”]+$/g, "").trim();
      return `Write a paragraph on '${unquoted}'.`;
    } else {
      if (cleanTitle.includes("অনুচ্ছেদ রচনা") || cleanTitle.includes("অনুচ্ছেদ লেখ")) {
        return cleanTitle;
      }
      const unquoted = cleanTitle.replace(/^['"‘’“]+|['"‘’”]+$/g, "").trim();
      return `’${unquoted}’ বিষয়ে একটি অনুচ্ছেদ রচনা করো।`;
    }
  };

  const guidingQuestions: string[] = Array.isArray(data.questions)
    ? data.questions.map((q: any) => String(q || "").trim()).filter(Boolean)
    : [];

  const formatTitleBasedParagraphPrompt = (
    title: string,
    word: number | string | null | undefined,
    hasQuestions: boolean,
    english: boolean
  ) => {
    if (!title || !title.trim()) return "";
    const trimmed = title.trim();
    const cleanTitle = trimmed.replace(/^['"‘’“”]+|['"‘’“”]+$/g, "").trim();
    const wordStr = word !== null && word !== undefined && String(word).trim() !== "" ? String(word).trim() : "";

    if (english) {
      if (/write\s+(a\s+)?paragraph/i.test(trimmed)) {
        return trimmed;
      }
      const wordPart = wordStr ? ` in about ${wordStr} words` : "";
      const suffix = hasQuestions ? " answering the following questions:" : ".";
      return `Write a paragraph on "${cleanTitle}"${wordPart}${suffix}`;
    } else {
      if (trimmed.includes("অনুচ্ছেদ রচনা") || trimmed.includes("অনুচ্ছেদ লেখ")) {
        return trimmed;
      }
      const wordPart = wordStr ? ` প্রায় ${toBengaliDigits(wordStr)} শব্দে` : "";
      const suffix = hasQuestions ? " নিচের প্রশ্নগুলোর উত্তরসহ:" : "।";
      return `‘${cleanTitle}’ বিষয়ে${wordPart} একটি অনুচ্ছেদ রচনা করো${suffix}`;
    }
  };

  const directPromptText = formatDirectParagraphPrompt(rawTitle, isEnglish);
  const titleBasedPromptText = formatTitleBasedParagraphPrompt(
    rawTitle,
    data.word,
    guidingQuestions.length > 0,
    isEnglish
  );

  const renderInlineGuidingQuestions = () => {
    if (guidingQuestions.length === 0) return null;
    return (
      <div
        className="mt-1 w-full text-justify leading-relaxed text-foreground"
        style={{
          fontSize: questionStyle.fontSize,
          fontFamily: questionStyle.fontFamily,
          lineHeight: questionStyle.lineHeight,
          fontWeight: questionStyle.fontWeight,
          textAlign: "justify",
        }}
      >
        {guidingQuestions.map((qText, idx) => {
          const match = qText.match(/^\s*\(?([a-zA-Z0-9]+)\)[\s.:-]*(.*)$/);
          const qLabel = match?.[1] || subLabels[idx] || String(idx + 1);
          const cleanText = (match?.[2] !== undefined ? match[2] : qText).trim();
          return (
            <React.Fragment key={idx}>
              {idx > 0 && " "}
              <span className="font-bold">({qLabel})</span>{" "}
              <RenderMath text={cleanText} />
            </React.Fragment>
          );
        })}
      </div>
    );
  };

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

  return (
    <div className={`flex flex-col break-inside-avoid ${item.isFirstParagraph ? "pt-0.5 pb-0" : "py-0 my-0"}`}>
      <BlockBreakIndicator id={item.id} />
      {renderMethod === 1 ? (
        <div className="group/question relative -mx-4 px-4 hover:bg-muted/10 rounded-lg transition-colors flex flex-col">
          {/* Hover Controls */}
          <div className="absolute top-0 right-4 opacity-0 group-hover/question:opacity-100 transition-opacity bg-white border shadow-sm rounded-md hidden xl:flex overflow-hidden z-10 print:hidden">
            <BlockBreakButton id={item.id} className="border-r" />
            <QuestionPositionControl
              paperId={paperId}
              questionPaperQuestionId={item.id}
              canMoveUp={item.canMoveUp}
              canMoveDown={item.canMoveDown}
              siblingQuestions={item.siblingQuestions}
              alternatives={item.alternatives}
              isSubQuestion={false}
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

          <div className="flex flex-col w-full">
            <div className="flex justify-between items-end w-full">
              <div
                className="font-bold flex items-start gap-2 flex-1 min-w-0"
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
                  {isEnglish ? `${item.masterNumber || 1}.` : `${toBengaliDigits(item.masterNumber || 1)}।`}
                </span>
                {totalQuestions > 1 && renderSubQuestionLabel(label)}
                <div className="flex-1 w-full min-w-0">
                  <ParagraphEditableText
                    text={titleBasedPromptText || directPromptText}
                    itemKey={`${item.id}-question`}
                    defaultStyle={{ ...questionStyle, fontWeight: "bold", textAlign: "justify" }}
                    className="m-0 w-full whitespace-pre-wrap font-bold text-foreground text-justify"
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

            {guidingQuestions.length > 0 && (
              <div className="flex gap-2 items-start w-full">
                <span
                  className="font-bold shrink-0 min-w-[1.8em] invisible select-none pointer-events-none"
                  style={{
                    fontSize: questionStyle.fontSize,
                    fontFamily: questionStyle.fontFamily,
                  }}
                  aria-hidden="true"
                >
                  {isEnglish ? `${item.masterNumber || 1}.` : `${toBengaliDigits(item.masterNumber || 1)}।`}
                </span>
                {totalQuestions > 1 && (
                  <span className="font-bold shrink-0 min-w-[1.6em] invisible select-none pointer-events-none" aria-hidden="true">
                    ({label})
                  </span>
                )}
                <div className="flex-1 min-w-0">
                  {renderInlineGuidingQuestions()}
                </div>
              </div>
            )}

            {/* Attached Alternatives */}
            {item.alternatives && item.alternatives.length > 0 && (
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
      ) : (
        <>
          {totalQuestions > 1 && item.isFirstParagraph && (
            <div className="relative -mx-4 px-4 rounded-lg flex justify-between items-end mb-1">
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
                  {isEnglish ? `${item.masterNumber || 1}.` : `${toBengaliDigits(item.masterNumber || 1)}।`}
                </span>
                <EditableSectionLabel
                  readOnly
                  initialLabel={rawLabel}
                  fallbackLabel={isEnglish ? "Write a paragraph on any one of the following:" : "যেকোনো একটি বিষয়ে অনুচ্ছেদ রচনা করো:"}
                  questionType="PARAGRAPH"
                  questionCount={distStatus?.questionCount ?? item.distribution?.questionCount ?? distStatus?.targetCount ?? item.totalQuestions}
                  questionsToAttempt={(distStatus as any)?.questionsToAttempt ?? item.distribution?.questionsToAttempt ?? item.attemptCount}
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
                  : toBengaliDigits(marksPerQuestion * (attemptCount || 1))}
              </div>
            </div>
          )}

          <div className="group/question relative -mx-4 px-4 hover:bg-muted/10 rounded-lg transition-colors flex flex-col">
            {/* Question Hover Controls */}
            <div className="absolute top-0 right-4 opacity-0 group-hover/question:opacity-100 transition-opacity bg-white border shadow-sm rounded-md hidden xl:flex overflow-hidden z-10 print:hidden">
              <BlockBreakButton id={item.id} className="border-r" />
              <QuestionPositionControl
                paperId={paperId}
                questionPaperQuestionId={item.id}
                canMoveUp={item.canMoveUp}
                canMoveDown={item.canMoveDown}
                siblingQuestions={item.siblingQuestions}
                alternatives={item.alternatives}
                isSubQuestion={totalQuestions > 1}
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

            {totalQuestions === 1 ? (
              <div className="flex flex-col w-full">
                <div className="flex justify-between items-end w-full">
                  <div
                    className="font-bold flex items-start gap-2 flex-1 min-w-0"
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
                      {isEnglish ? `${item.masterNumber || 1}.` : `${toBengaliDigits(item.masterNumber || 1)}।`}
                    </span>
                    <div className="flex-1 min-w-0">
                      <ParagraphEditableText
                        text={titleBasedPromptText}
                        itemKey={`${item.id}-question`}
                        defaultStyle={{ ...questionStyle, fontWeight: "bold", textAlign: "justify" }}
                        className="m-0 w-full whitespace-pre-wrap font-bold text-foreground text-justify"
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

                {guidingQuestions.length > 0 && (
                  <div className="flex gap-2 items-start w-full">
                    <span
                      className="font-bold shrink-0 min-w-[1.8em] invisible select-none pointer-events-none"
                      style={{
                        fontSize: questionStyle.fontSize,
                        fontFamily: questionStyle.fontFamily,
                      }}
                      aria-hidden="true"
                    >
                      {isEnglish ? `${item.masterNumber || 1}.` : `${toBengaliDigits(item.masterNumber || 1)}।`}
                    </span>
                    <div className="flex-1 min-w-0">
                      {renderInlineGuidingQuestions()}
                    </div>
                  </div>
                )}

                {/* Attached Alternatives */}
                {item.alternatives && item.alternatives.length > 0 && (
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
            ) : (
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
                    {isEnglish ? `${item.masterNumber || 1}.` : `${toBengaliDigits(item.masterNumber || 1)}।`}
                  </span>
                  {renderSubQuestionLabel(label)}
                  <div className="flex-1 w-full min-w-0">
                    <ParagraphEditableText
                      text={titleBasedPromptText}
                      itemKey={`${item.id}-question`}
                      defaultStyle={{ ...questionStyle, textAlign: "justify" }}
                      className="m-0 w-full whitespace-pre-wrap font-semibold text-foreground text-justify"
                    />
                    {renderInlineGuidingQuestions()}
                  </div>
                </div>

                {/* Attached Alternatives */}
                {item.alternatives && item.alternatives.length > 0 && (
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
            )}
          </div>
        </>
      )}

    </div>
  );
};
