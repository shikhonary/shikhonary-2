"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { RenderMath } from "@workspace/ui/components/render-math";
import { useBuilderStore } from "../../../store/use-builder-store";
import { Trash2, Loader2, Split, ArrowLeftRight } from "lucide-react";
import { useRemoveQuestion, useQuestionPaperDistributionStatuses } from "@/modules/question-paper/services/use-question-paper";
import { AlternativeQuestionRenderer } from "./alternative-question-renderer";
import { AddAlternativeModal } from "../modals/add-alternative-modal";
import { EditableSectionLabel } from "./editable-section-label";
import { BlockBreakButton, BlockBreakIndicator } from "./block-break-control";
import { QuestionPositionControl } from "./question-position-control";
import { InlineEditableText } from "./inline-editable-text";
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

const ROMAN_NUMERALS = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"];

function stripLeadingPrefix(text: string): string {
  return text.replace(/^\s*(?:\([a-zA-Z0-9]+\)|[a-zA-Z0-9]+[.)])\s*/, "").trim();
}

/**
 * 3-column table grid layout for Substitution Table
 * - renderMethod === 1: Standard Substitution Table (no headers, no row labels)
 * - renderMethod === 2: Matching Columns (Column A / Column B / Column C headers + (a)-(e) / (i)-(v) labels)
 */
export function RenderSubstitutionTable({
  columnA = [],
  columnB = [],
  columnC = [],
  renderMethod = 1,
  className = "",
  style,
  compact = false,
  itemKeyPrefix,
}: {
  columnA?: string[];
  columnB?: string[];
  columnC?: string[];
  renderMethod?: number;
  className?: string;
  style?: React.CSSProperties;
  compact?: boolean;
  itemKeyPrefix?: string;
}) {
  const maxRows = Math.max(columnA?.length || 0, columnB?.length || 0, columnC?.length || 0);
  if (maxRows === 0) return null;

  const isMatchingColumns = renderMethod === 2;
  const renderCellText = (text: string, cellKey: string) => {
    if (itemKeyPrefix) {
      return (
        <InlineEditableText
          text={text}
          itemKey={`${itemKeyPrefix}-${cellKey}`}
          defaultStyle={style || {}}
          wrapperClassName="relative group w-full"
          singleLine
          disableStyleToolbar
        />
      );
    }
    return <RenderMath text={text} />;
  };

  return (
    <div
      className={cn(
        compact ? "w-full min-w-0 my-1" : "w-full max-w-3xl overflow-x-auto my-1.5",
        className
      )}
    >
      <table
        className={cn(
          "w-full table-auto border-collapse border border-black text-left bg-white",
          !style?.fontSize && (compact ? "text-xs sm:text-[13px]" : "text-sm")
        )}
        style={style}
      >
        {isMatchingColumns && (
          <thead>
            <tr>
              {["Column A", "Column B", "Column C"].map((colTitle) => (
                <th
                  key={colTitle}
                  className="border border-black px-1.5 py-0.5 text-center font-bold text-black align-middle"
                  style={style ? { fontSize: style.fontSize, fontFamily: style.fontFamily } : undefined}
                >
                  {colTitle}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {Array.from({ length: maxRows }).map((_, rIdx) => {
            const valA = columnA?.[rIdx] || "";
            const valB = columnB?.[rIdx] || "";
            const valC = columnC?.[rIdx] || "";
            const cellClass = isMatchingColumns
              ? "border border-black px-1.5 py-0.5 text-black align-top font-normal break-words [overflow-wrap:anywhere]"
              : "border border-black px-1.5 py-1 text-black align-top font-medium break-words [overflow-wrap:anywhere]";

            const alphaLabel = String.fromCharCode(97 + rIdx);
            const romanLabel = ROMAN_NUMERALS[rIdx] || String(rIdx + 1);

            return (
              <tr key={rIdx}>
                <td
                  className={cellClass}
                  style={style ? { fontSize: style.fontSize, fontFamily: style.fontFamily } : undefined}
                >
                  {valA ? (
                    isMatchingColumns ? (
                      <div className="flex items-start gap-1.5">
                        <span className="shrink-0 min-w-[1.45em]">({alphaLabel})</span>
                        <span className="flex-1 min-w-0">
                          {renderCellText(stripLeadingPrefix(valA), `a-${rIdx}`)}
                        </span>
                      </div>
                    ) : (
                      renderCellText(valA, `a-${rIdx}`)
                    )
                  ) : (
                    ""
                  )}
                </td>
                <td
                  className={cellClass}
                  style={style ? { fontSize: style.fontSize, fontFamily: style.fontFamily } : undefined}
                >
                  {valB ? (
                    isMatchingColumns ? (
                      <div className="flex items-start gap-1.5">
                        <span className="shrink-0 min-w-[1.6em]">({romanLabel})</span>
                        <span className="flex-1 min-w-0">
                          {renderCellText(stripLeadingPrefix(valB), `b-${rIdx}`)}
                        </span>
                      </div>
                    ) : (
                      renderCellText(valB, `b-${rIdx}`)
                    )
                  ) : (
                    ""
                  )}
                </td>
                <td
                  className={cellClass}
                  style={style ? { fontSize: style.fontSize, fontFamily: style.fontFamily } : undefined}
                >
                  {valC ? (
                    isMatchingColumns ? (
                      <div className="flex items-start gap-1.5">
                        <span className="shrink-0 min-w-[1.6em]">({romanLabel})</span>
                        <span className="flex-1 min-w-0">
                          {renderCellText(stripLeadingPrefix(valC), `c-${rIdx}`)}
                        </span>
                      </div>
                    ) : (
                      renderCellText(valC, `c-${rIdx}`)
                    )
                  ) : (
                    ""
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export const SubstitutionTableBlock = ({ item }: { item: any }) => {
  const router = useRouter();
  const paperId = useBuilderStore((state) => state.paperId);
  const settings = useBuilderStore((state) => state.settings);
  const data = item.data || {};

  const { mutate: removeQuestion, isPending: isRemoving } = useRemoveQuestion();
  const { data: statuses } = useQuestionPaperDistributionStatuses(paperId || "");
  const distStatus = statuses?.find((s: any) => s.distributionId === (item.distributionId || data.distributionId || item.distribution?.id));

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
    params.set("category", "SUBSTITUTION_TABLE");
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
      questionType: "SUBSTITUTION_TABLE",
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
          lineHeight: questionStyle.lineHeight,
        }}
      >
        ({cleanLabel})
      </span>
    );
  };

  const isFirstItem = item.isFirstSubstitutionTable ?? item.orderIndex === 0;
  const [showAddAlternative, setShowAddAlternative] = useState(false);

  const renderMethod = Number(
    item.renderMethod ??
    item.distribution?.renderMethod ??
    distStatus?.renderMethod ??
    1
  ) === 2 ? 2 : 1;

  const totalTableMarks = marksPerQuestion * (attemptCount || 1);
  const matchingRowCount = Math.max(
    data.columnA?.length || 0,
    data.columnB?.length || 0,
    data.columnC?.length || 0
  );
  const matchingMarkPerRow =
    matchingRowCount > 1 && totalTableMarks > 0
      ? Math.round((totalTableMarks / matchingRowCount) * 100) / 100
      : 0;
  const markDisplay =
    renderMethod === 2 && matchingRowCount > 1 && totalTableMarks > 0 && Number.isInteger(matchingMarkPerRow * 2)
      ? `${matchingMarkPerRow} × ${matchingRowCount} = ${totalTableMarks}`
      : `${totalTableMarks}`;

  return (
    <div className={`group relative -mx-4 px-4 hover:bg-muted/10 rounded-lg transition-colors flex flex-col break-inside-avoid ${breakClass} ${isFirstItem ? "pt-0.5 pb-0" : "py-0 my-0"}`}>
      {/* Hover Controls */}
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

      <BlockBreakIndicator id={item.id} />

      {isFirstItem && (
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
              fallbackLabel={
                renderMethod === 2
                  ? "Match the parts of sentences given in columns 'A', 'B' and 'C' to write five complete sentences."
                  : "Make meaningful sentences using parts of sentences given in the following substitution table:"
              }
              questionType="SUBSTITUTION_TABLE"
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
            {markDisplay}
          </div>
        </div>
      )}

      {/* QUESTION CONTENT */}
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
            {item.totalQuestions > 1 && renderSubQuestionLabel(label)}
            
            <div className="flex-1 w-full min-w-0 flex flex-col items-center">
              {/* 3-column table */}
              <RenderSubstitutionTable
                columnA={data.columnA || []}
                columnB={data.columnB || []}
                columnC={data.columnC || []}
                renderMethod={renderMethod}
                itemKeyPrefix={item.id}
                style={{
                  fontSize: questionStyle.fontSize,
                  fontFamily: questionStyle.fontFamily,
                  lineHeight: questionStyle.lineHeight,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ALTERNATIVE QUESTIONS (OR Questions) */}
      {item.alternatives && item.alternatives.length > 0 && (
        <div className="w-full mt-1">
          <AlternativeQuestionRenderer
            paperId={paperId || ""}
            parentQuestionId={item.id}
            alternatives={item.alternatives}
            settings={settings}
            masterNumber={item.masterNumber}
            primaryMarks={marksPerQuestion}
          />
        </div>
      )}

      {/* ADD ALTERNATIVE MODAL */}
      <AddAlternativeModal
        open={showAddAlternative}
        onOpenChange={setShowAddAlternative}
        paperId={paperId || ""}
        distributionId={item.distributionId || data.distributionId || distStatus?.distributionId}
        primaryQuestionId={item.id}
        primaryQuestionContentId={data.id}
        primaryQuestionType="SUBSTITUTION_TABLE"
        subjectId={item.subjectId || distStatus?.subjectId || ""}
        primaryMarks={item.assignedMarks ?? item.distribution?.marksPerQuestion ?? marksPerQuestion}
        masterNumber={item.masterNumber || (item.orderIndex + 1)}
      />

      <BlockBreakIndicator id={item.id} position="after" />
    </div>
  );
};
