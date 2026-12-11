import React, { useState, useRef, useEffect, useMemo } from "react";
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
  ListFilter,
  CheckSquare,
  Square,
  Eye,
  EyeOff,
  Layers,
  ArrowLeftRight,
} from "lucide-react";
import {
  useRemoveQuestion,
  useQuestionPaperDistributionStatuses,
  useUpdateQuestionPaperQuestion,
} from "@/modules/question-paper/services/use-question-paper";
import { AlternativeQuestionRenderer } from "./alternative-question-renderer";
import { EditableSectionLabel } from "./editable-section-label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@workspace/ui/components/dialog";
import { Button } from "@workspace/ui/components/button";
import { getIndicatorFontSize, getMcqOptionGridClass, useBuilderRenderMode } from "./mcq-option-label";
import { Badge } from "@workspace/ui/components/badge";
import { cn } from "@workspace/ui/lib/utils";
import {
  countFillInTheGapBlanks,
  isContentBasedFillInTheGap,
  normalizeComprehensionItemType,
  parseSeenComprehensionMarkDistribution,
} from "@workspace/utils";
import { toast } from "sonner";
import { BlockBreakButton, BlockBreakIndicator } from "./block-break-control";

const toBengaliDigits = (num?: number | string | null): string => {
  if (num === null || num === undefined || num === "") return "";
  const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return num
    .toString()
    .split("")
    .map((digit) => (/\d/.test(digit) ? bengaliDigits[parseInt(digit, 10)] : digit))
    .join("");
};

function parseInfoTransferTable(raw: any): { headers: string[]; rows: string[][] } | null {
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const headers = Array.isArray(parsed.headers) ? parsed.headers.map((h: any) => String(h ?? "")) : [];
    const rows = Array.isArray(parsed.rows)
      ? parsed.rows.map((r: any) => (Array.isArray(r) ? r.map((c: any) => String(c ?? "")) : []))
      : [];
    if (headers.length === 0 && rows.length === 0) return null;
    return { headers, rows };
  } catch {
    return null;
  }
}

function countTableBlanks(table: { headers: string[]; rows: string[][] } | null): number {
  if (!table) return 0;
  let count = 0;
  for (const row of table.rows) {
    for (const cell of row) {
      const matches = cell.match(/\([ivxIVXa-zA-Z0-9]+\)\s*(?:\.{2,}|_{2,}|—+)|\([ivxIVX]+\)/g);
      if (matches) count += matches.length;
    }
  }
  return count;
}

const parseGroupMarks = (raw: any): number[] => {
  if (raw === null || raw === undefined) return [];
  if (typeof raw === "number") return isNaN(raw) ? [] : [raw];
  if (Array.isArray(raw)) return raw.map(Number).filter((n) => !isNaN(n));
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    try {
      const parsed = JSON.parse(trimmed);
      return parseGroupMarks(parsed);
    } catch {
      return trimmed
        .split(/[,+\/\s]+/)
        .map((p) => parseFloat(p))
        .filter((n) => !isNaN(n));
    }
  }
  if (typeof raw === "object" && raw !== null) {
    return Object.values(raw)
      .map(Number)
      .filter((n) => !isNaN(n));
  }
  return [];
};

function autoBalanceGroupMarks(
  groups: Array<{ gNum: number; count: number; baseWeight: number }>,
  targetTotal: number
): Record<number, { totalGroupMarks: number; marksPerItem: number }> {
  if (groups.length === 0 || targetTotal <= 0) return {};

  const totalBaseWeight = groups.reduce((sum, g) => sum + g.baseWeight, 0);
  if (Math.abs(totalBaseWeight - targetTotal) < 0.001) {
    const result: Record<number, { totalGroupMarks: number; marksPerItem: number }> = {};
    for (const g of groups) {
      const marksPerItem = g.count > 0 ? Math.round((g.baseWeight / g.count) * 100) / 100 : g.baseWeight;
      result[g.gNum] = { totalGroupMarks: g.baseWeight, marksPerItem };
    }
    return result;
  }

  let accumulated = 0;
  const result: Record<number, { totalGroupMarks: number; marksPerItem: number }> = {};
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    if (!g) continue;
    let allocatedTotal: number;
    if (i === groups.length - 1) {
      allocatedTotal = Math.round((targetTotal - accumulated) * 100) / 100;
    } else {
      const ratio = totalBaseWeight > 0 ? g.baseWeight / totalBaseWeight : 1 / groups.length;
      allocatedTotal = Math.round(ratio * targetTotal * 2) / 2;
      accumulated += allocatedTotal;
    }
    const marksPerItem = g.count > 0 ? Math.round((allocatedTotal / g.count) * 100) / 100 : allocatedTotal;
    result[g.gNum] = { totalGroupMarks: allocatedTotal, marksPerItem };
  }
  return result;
}

const UnseenEditableText = ({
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

  const setAlign = (align: "left" | "center" | "right" | "justify") => {
    setItemStyle(itemKey, { textAlign: align });
  };

  return (
    <div className={`relative w-full ${className}`}>
      <div
        ref={textRef}
        onClick={() => setIsActive(true)}
        className="cursor-pointer transition-all duration-150 rounded text-justify w-full"
        style={{
          ...mergedStyle,
          textAlign: mergedStyle.textAlign || "justify",
          textJustify: "inter-word",
          textAlignLast: "left",
        }}
      >
        <RenderMath text={text} as="div" className="text-justify w-full" />
      </div>

      {isActive && (
        <div
          ref={toolbarRef}
          className="absolute -top-11 left-0 z-50 flex items-center gap-1 bg-white border border-gray-200 shadow-md rounded-md p-1 text-xs select-none print:hidden"
        >
          <button
            type="button"
            onClick={toggleBold}
            className={`p-1 rounded hover:bg-gray-100 ${mergedStyle.fontWeight === "bold" ? "bg-gray-200" : ""}`}
            title="Toggle Bold"
          >
            <Bold className="w-3.5 h-3.5" />
          </button>
          <div className="h-4 w-[1px] bg-gray-200 mx-0.5" />
          <button type="button" onClick={() => changeSize(1)} className="px-1.5 py-0.5 rounded hover:bg-gray-100 font-bold" title="Increase Size">
            A+
          </button>
          <button type="button" onClick={() => changeSize(-1)} className="px-1.5 py-0.5 rounded hover:bg-gray-100 font-bold" title="Decrease Size">
            A-
          </button>
          <div className="h-4 w-[1px] bg-gray-200 mx-0.5" />
          <button type="button" onClick={() => setAlign("left")} className={`p-1 rounded hover:bg-gray-100 ${mergedStyle.textAlign === "left" ? "bg-gray-200" : ""}`} title="Align Left">
            <AlignLeft className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => setAlign("center")} className={`p-1 rounded hover:bg-gray-100 ${mergedStyle.textAlign === "center" ? "bg-gray-200" : ""}`} title="Align Center">
            <AlignCenter className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => setAlign("right")} className={`p-1 rounded hover:bg-gray-100 ${mergedStyle.textAlign === "right" ? "bg-gray-200" : ""}`} title="Align Right">
            <AlignRight className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => setAlign("justify")} className={`p-1 rounded hover:bg-gray-100 ${mergedStyle.textAlign === "justify" ? "bg-gray-200" : ""}`} title="Align Justify">
            <AlignJustify className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};

function RenderGapContent({ text, className = "" }: { text?: string; className?: string }) {
  if (!text) return null;
  const parts = text.split(/(<u>.*?<\/u>|\([a-z]\)\s*_{2,}|_{2,})/gi);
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
        if (/^(?:\([a-z]\)\s*_{2,}|_{2,})$/i.test(part)) {
          return (
            <span key={index} className="font-bold inline-block mx-0.5 tracking-tight">
              <RenderMath text={part} />
            </span>
          );
        }
        return <RenderMath key={index} text={part} />;
      })}
    </span>
  );
}

export const UnseenComprehensionBlock = ({
  item,
  isContinuation = false,
  showHeaderAndPassage = true,
  passageOverride,
  hidePassageHeader = false,
  visibleSubQuestionIds,
  visibleGroupHeaderNums,
  hideAlternatives = false,
}: {
  item: any;
  isContinuation?: boolean;
  showHeaderAndPassage?: boolean;
  passageOverride?: string;
  hidePassageHeader?: boolean;
  visibleSubQuestionIds?: string[];
  visibleGroupHeaderNums?: number[];
  hideAlternatives?: boolean;
}) => {
  const router = useRouter();
  const isFlowMode = useBuilderRenderMode() === "flow";
  const data = item.data || item.unseenComprehension || item;
  const settings = useBuilderStore((state) => state.settings);
  const setMcqOptionLayout = useBuilderStore((state) => state.setMcqOptionLayout);
  const paperId = useBuilderStore((state) => state.paperId);
  const { mutate: removeQuestion, isPending: isRemoving } = useRemoveQuestion();
  const { mutateAsync: updateQuestion, isPending: isUpdatingQuestion } = useUpdateQuestionPaperQuestion();

  const { data: statuses } = useQuestionPaperDistributionStatuses(paperId || "");
  const distStatus = statuses?.find(
    (s: any) => s.distributionId === (item.distributionId || data.distributionId || item.distribution?.id)
  );
  const totalMarks = Number(
    item.distribution?.totalMarks ??
      distStatus?.totalMarks ??
      data.totalMarks ??
      item.totalMarks ??
      item.assignedMarks ??
      15
  );

  const [showRepeatedPassage, setShowRepeatedPassage] = useState(false);
  const [subQuestionsModalOpen, setSubQuestionsModalOpen] = useState(false);

  useEffect(() => {
    const onOpenSubQuestions = (e: Event) => {
      const detail = (e as CustomEvent<{ itemId?: string }>).detail;
      if (detail?.itemId && detail.itemId === item.id) {
        setSubQuestionsModalOpen(true);
      }
    };
    window.addEventListener("shikhonary:open-unseen-subquestions", onOpenSubQuestions);
    return () => window.removeEventListener("shikhonary:open-unseen-subquestions", onOpenSubQuestions);
  }, [item.id]);

  const allAvailableQuestions: any[] = useMemo(() => {
    return data.allQuestions || data.questions || [];
  }, [data.allQuestions, data.questions]);

  const questions: any[] = useMemo(() => {
    return Array.isArray(data.questions) ? data.questions : [];
  }, [data.questions]);

  const [tempSelectedSubIds, setTempSelectedSubIds] = useState<string[]>([]);

  useEffect(() => {
    if (subQuestionsModalOpen) {
      setTempSelectedSubIds(questions.map((q) => q.id));
    }
  }, [subQuestionsModalOpen, questions]);

  const handleRemove = () => {
    if (!paperId) return;
    removeQuestion({
      questionPaperId: paperId,
      questionId: data.id || item.id,
      questionType: "UNSEEN_COMPREHENSION",
    });
  };

  const handleSaveSubQuestionsConfig = async () => {
    if (!paperId) return;
    if (tempSelectedSubIds.length === 0) {
      toast.error("কমপক্ষে একটি উপ-প্রশ্ন সিলেক্ট করতে হবে");
      return;
    }
    try {
      await updateQuestion({
        id: item.id,
        questionPaperId: paperId,
        selectedSubQuestionIds: tempSelectedSubIds,
      });
      setSubQuestionsModalOpen(false);
      toast.success("উপ-প্রশ্নগুলো সফলভাবে আপডেট করা হয়েছে");
    } catch {
      toast.error("উপ-প্রশ্ন আপডেট করা যায়নি");
    }
  };

  const questionStyle = {
    fontSize: settings.fontSize ? `${settings.fontSize}pt` : undefined,
    fontFamily: settings.fontFamily,
    textAlign: "left" as const,
    lineHeight: settings.lineHeight,
    fontWeight: settings.fontWeight || "normal",
  };

  const contextStyle = {
    fontSize: settings.fontSize ? `${settings.fontSize}pt` : undefined,
    fontFamily: settings.fontFamily,
    textAlign: "justify" as const,
    textJustify: "inter-word" as const,
    textAlignLast: "left" as const,
    lineHeight: settings.lineHeight,
    fontWeight: "normal" as const,
  };

  const renderOptionLabel = (label: string) => {
    const clean = String(label).replace(/^\(+|\)+$/g, "").replace(/\.$/, "").trim();
    const indicatorFontSize = getIndicatorFontSize(settings.fontSize);
    switch (settings.optionStyle) {
      case "parentheses":
        return (
          <span className="shrink-0 font-normal min-w-[1.35em] inline-block" style={{ fontWeight: "normal", fontSize: indicatorFontSize }}>
            ({clean})
          </span>
        );
      case "round":
        return (
          <span className="shrink-0 font-normal min-w-[1.15em] inline-block" style={{ fontWeight: "normal", fontSize: indicatorFontSize }}>
            {clean})
          </span>
        );
      case "dot":
      case "circle":
      default:
        return (
          <span className="shrink-0 font-normal min-w-[1.15em] inline-block" style={{ fontWeight: "normal", fontSize: indicatorFontSize }}>
            {clean}.
          </span>
        );
    }
  };

  const allGroupedQuestions = useMemo(() => {
    return allAvailableQuestions.reduce((acc: Record<number, any[]>, q: any) => {
      const gNum = q.groupNumber || 1;
      if (!acc[gNum]) acc[gNum] = [];
      acc[gNum].push(q);
      return acc;
    }, {});
  }, [allAvailableQuestions]);

  const allGroupKeys = Object.keys(allGroupedQuestions).map(Number).sort((a, b) => a - b);

  const groupedQuestions = useMemo(() => {
    return questions.reduce((acc: Record<number, any[]>, q: any) => {
      const gNum = q.groupNumber || 1;
      if (!acc[gNum]) acc[gNum] = [];
      acc[gNum].push(q);
      return acc;
    }, {});
  }, [questions]);

  const groupKeys = Object.keys(groupedQuestions).map(Number).sort((a, b) => a - b);

  const masterNum = item.startQuestionNumber || item.masterNumber || item.orderIndex + 1;

  // Strict sequential numbering over active groups matching builder-canvas globalWrittenNumber
  const groupToQuestionNumMap = useMemo(() => {
    const map = new Map<number, number>();
    groupKeys.forEach((gNum, idx) => {
      map.set(gNum, masterNum + idx);
    });
    return map;
  }, [groupKeys, masterNum]);

  const remainingQuestionTypeNumbers = useMemo(() => {
    return groupKeys.map((gNum) => groupToQuestionNumMap.get(gNum) ?? masterNum);
  }, [groupKeys, groupToQuestionNumMap, masterNum]);

  const dynamicInstructionLabel = useMemo(() => {
    if (remainingQuestionTypeNumbers.length === 0) {
      return "Read the passage carefully and answer the questions following it.";
    }
    if (remainingQuestionTypeNumbers.length === 1) {
      return `Read the passage carefully and answer the question ${remainingQuestionTypeNumbers[0]}.`;
    }
    if (remainingQuestionTypeNumbers.length === 2) {
      return `Read the passage carefully and answer the questions ${remainingQuestionTypeNumbers[0]} and ${remainingQuestionTypeNumbers[1]}.`;
    }
    const allButLast = remainingQuestionTypeNumbers.slice(0, -1).join(", ");
    const last = remainingQuestionTypeNumbers[remainingQuestionTypeNumbers.length - 1];
    return `Read the passage carefully and answer the questions ${allButLast} and ${last}.`;
  }, [remainingQuestionTypeNumbers]);

  const structuredDistRules = useMemo(() => {
    const candidateDistList = [
      distStatus?.markDistribution,
      item.markDistribution,
      item.distribution?.markDistribution,
      data.markDistribution,
      data.distribution?.markDistribution,
    ];
    for (const cand of candidateDistList) {
      if (cand !== undefined && cand !== null && cand !== "") {
        const parsed = parseSeenComprehensionMarkDistribution(cand);
        if (parsed) return parsed;
      }
    }
    return null;
  }, [distStatus?.markDistribution, item.markDistribution, item.distribution?.markDistribution, data.markDistribution, data.distribution?.markDistribution]);

  const distGroupMarksList: number[] = useMemo(() => {
    if (structuredDistRules) return [];
    const candidateDistList = [
      distStatus?.markDistribution,
      item.markDistribution,
      item.distribution?.markDistribution,
      data.markDistribution,
      data.distribution?.markDistribution,
    ];
    for (const cand of candidateDistList) {
      if (cand !== undefined && cand !== null && cand !== "") {
        const parsed = parseGroupMarks(cand);
        if (parsed.length > 0) return parsed;
      }
    }
    return [];
  }, [structuredDistRules, distStatus?.markDistribution, item.markDistribution, item.distribution?.markDistribution, data.markDistribution, data.distribution?.markDistribution]);

  const targetBlockTotal = useMemo(() => {
    const paperConfigured =
      item.marksPerQuestion ??
      distStatus?.marksPerQuestion ??
      item.distribution?.marksPerQuestion ??
      data.marksPerQuestion ??
      item.distribution?.totalMarks ??
      distStatus?.totalMarks;
    const paperNum = Number(paperConfigured);
    if (!isNaN(paperNum) && paperNum > 0) return paperNum;

    if (structuredDistRules) {
      const structuredSum = Object.values(structuredDistRules).reduce(
        (sum, r) => sum + r.count * r.marksPerItem,
        0
      );
      if (structuredSum > 0) return structuredSum;
    }
    const distTemplateSum = distGroupMarksList.reduce((sum, m) => sum + m, 0);
    if (distTemplateSum > 0) return distTemplateSum;

    const fallback = item.totalMarks ?? data.totalMarks ?? totalMarks;
    const fallbackNum = Number(fallback);
    return !isNaN(fallbackNum) && fallbackNum > 0 ? fallbackNum : 15;
  }, [structuredDistRules, distGroupMarksList, item, distStatus, data, totalMarks]);

  const activeGroupsMetadata = useMemo(() => {
    return groupKeys.map((gNum, gIdx) => {
      const groupItems = groupedQuestions[gNum] || [];
      const first = groupItems[0];
      const normalizedType = normalizeComprehensionItemType(first?.type);
      const isInfoTransfer = normalizedType === "INFORMATION_TRANSFER";
      const isSummary = normalizedType === "SUMMARY";
      const infoTable = isInfoTransfer ? parseInfoTransferTable(first?.options) : null;
      const isContentGap = isContentBasedFillInTheGap(groupItems);

      const originalGroupIndex = allGroupKeys.indexOf(gNum);
      const groupMarkIndex = originalGroupIndex !== -1 ? originalGroupIndex : gIdx;
      const canUsePositionalDist =
        distGroupMarksList.length > 0 && distGroupMarksList.length === allGroupKeys.length;
      const indexedMark = canUsePositionalDist ? distGroupMarksList[groupMarkIndex] : undefined;

      let baseWeight: number;
      if (indexedMark !== undefined) {
        baseWeight = indexedMark;
      } else {
        baseWeight = groupItems.reduce(
          (sum: number, sq: any) =>
            sum + (sq.marks !== undefined && sq.marks !== null && !isNaN(Number(sq.marks)) ? Number(sq.marks) : 1),
          0
        );
      }

      const effectiveItemCount = isSummary
        ? 1
        : infoTable
        ? countTableBlanks(infoTable) || 1
        : isContentGap
        ? countFillInTheGapBlanks(first?.question) || 1
        : groupItems.length;

      return {
        gNum,
        typeKey: normalizedType,
        count: effectiveItemCount,
        baseWeight,
      };
    });
  }, [groupKeys, groupedQuestions, allGroupKeys, distGroupMarksList]);

  const balancedMarksMap = useMemo(() => {
    if (structuredDistRules && activeGroupsMetadata.length > 0) {
      const weightedGroups = activeGroupsMetadata.map((g) => {
        const rule = structuredDistRules[g.typeKey];
        if (rule) {
          const ruleTotal = Math.round(rule.marksPerItem * g.count * 100) / 100;
          return { ...g, baseWeight: ruleTotal, ruleMarksPerItem: rule.marksPerItem };
        }
        return { ...g, ruleMarksPerItem: null as number | null };
      });
      const ruleSum = weightedGroups.reduce((sum, g) => sum + g.baseWeight, 0);
      if (Math.abs(ruleSum - targetBlockTotal) < 0.01) {
        const result: Record<number, { totalGroupMarks: number; marksPerItem: number }> = {};
        for (const g of weightedGroups) {
          const perItem =
            g.ruleMarksPerItem ?? (g.count > 0 ? Math.round((g.baseWeight / g.count) * 100) / 100 : g.baseWeight);
          result[g.gNum] = { totalGroupMarks: g.baseWeight, marksPerItem: perItem };
        }
        return result;
      }
      return autoBalanceGroupMarks(weightedGroups, targetBlockTotal);
    }
    return autoBalanceGroupMarks(activeGroupsMetadata, targetBlockTotal);
  }, [structuredDistRules, activeGroupsMetadata, targetBlockTotal]);

  const handleExchange = () => {
    if (!paperId) return;
    const distId = item.distributionId || data.distributionId || item.distribution?.id || distStatus?.distributionId || "default";
    const params = new URLSearchParams();
    params.set("mode", "exchange");
    params.set("questionPaperQuestionId", item.id);
    if (data.id) params.set("currentQuestionId", data.id);
    params.set("category", "UNSEEN_COMPREHENSION");
    if (masterNum) params.set("masterNumber", String(masterNum));
    const secId = item.sectionId || distStatus?.sectionId || item.distribution?.sectionId;
    const subId = item.subSectionId || distStatus?.subSectionId || item.distribution?.subSectionId;
    if (secId) params.set("sectionId", secId);
    if (subId) params.set("subSectionId", subId);

    router.push(`/question-papers/${paperId}/distributions/${distId}/pick?${params.toString()}`);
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

  const isFirst = item.isFirstComprehension !== undefined ? item.isFirstComprehension : item.orderIndex === 0;
  const shouldShowHeader = showHeaderAndPassage && !hidePassageHeader && (!item.isPassageRepeated || isFirst);
  const effectivePassage = passageOverride ?? data.passage;

  const visibleSubIdSet = useMemo(
    () => (visibleSubQuestionIds ? new Set(visibleSubQuestionIds) : null),
    [visibleSubQuestionIds]
  );
  const visibleGroupHeaderSet = useMemo(
    () => (visibleGroupHeaderNums ? new Set(visibleGroupHeaderNums) : null),
    [visibleGroupHeaderNums]
  );

  return (
    <div
      className={`group relative -mx-4 px-4 hover:bg-muted/10 rounded-lg transition-colors flex flex-col break-inside-avoid ${breakClass} ${
        !isContinuation && isFirst ? "pt-0.5 pb-0" : "py-0 my-0"
      }`}
    >
      {/* Hover Controls (no position-change or OR) */}
      {!isContinuation && (
        <div className="absolute top-0 right-4 opacity-0 group-hover:opacity-100 transition-opacity bg-white border shadow-sm rounded-md hidden xl:flex overflow-hidden z-10 print:hidden items-center whitespace-nowrap">
          <BlockBreakButton id={item.id} className="border-r" />
          {allAvailableQuestions.length > 1 && (
            <button
              type="button"
              onClick={() => setSubQuestionsModalOpen(true)}
              className="px-2 py-1 text-xs hover:bg-primary/10 transition-colors text-primary flex items-center gap-1 border-r cursor-pointer"
              title="উপ-প্রশ্ন সিলেক্ট বা পরিবর্তন করুন"
            >
              <ListFilter className="w-3 h-3" />
              উপ-প্রশ্ন ({toBengaliDigits(questions.length)}/{toBengaliDigits(allAvailableQuestions.length)})
            </button>
          )}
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

      {showHeaderAndPassage && (
        <div data-seen-part="passage">
          {/* Dynamic Passage Instruction Header */}
          {shouldShowHeader && (
            <div data-seen-part="passage-header" className="flex justify-between items-end w-full mb-0.5">
              <div
                className="font-bold flex items-start gap-2 flex-1"
                style={{
                  fontSize: questionStyle.fontSize,
                  fontFamily: questionStyle.fontFamily,
                }}
              >
                <span
                  className="font-bold shrink-0 min-w-[1.8em] invisible select-none pointer-events-none"
                  style={{
                    fontSize: questionStyle.fontSize,
                    fontFamily: questionStyle.fontFamily,
                  }}
                  aria-hidden="true"
                >
                  {masterNum}.
                </span>
                <div className="flex-1 min-w-0">
                  <EditableSectionLabel
                    distributionId={item.distributionId || data.distributionId || item.distribution?.id}
                    initialLabel={null}
                    fallbackLabel={dynamicInstructionLabel}
                    questionType="UNSEEN_COMPREHENSION"
                    hideTrailingColon={true}
                    readOnly
                    className="flex-1 block text-justify"
                    style={{
                      fontSize: questionStyle.fontSize,
                      fontFamily: questionStyle.fontFamily,
                      textAlign: "justify",
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Reading Passage Or Deduplication Referral */}
          {item.isPassageRepeated && !showRepeatedPassage ? (
            <div className="my-1 flex items-start gap-2 w-full">
              <span
                className="font-bold shrink-0 min-w-[1.8em] invisible select-none pointer-events-none"
                style={{ fontSize: questionStyle.fontSize, fontFamily: questionStyle.fontFamily }}
                aria-hidden="true"
              >
                {masterNum}.
              </span>
              <div className="flex-1 p-2 bg-muted/15 border border-dashed border-outline-variant/60 rounded-md text-xs flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-primary">নোট:</span>
                  <span className="text-muted-foreground font-body">
                    {item.firstOccurrenceNumber
                      ? `${toBengaliDigits(item.firstOccurrenceNumber)} নং প্রশ্নের প্যাসেজের আলোকে নিচের প্রশ্নগুলোর উত্তর দাও:`
                      : "উপরের প্যাসেজের আলোকে নিচের প্রশ্নগুলোর উত্তর দাও:"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRepeatedPassage(true)}
                  className="text-[11px] text-primary hover:underline font-semibold shrink-0 cursor-pointer print:hidden flex items-center gap-1"
                >
                  <Eye className="w-3 h-3" />
                  প্যাসেজ দেখুন
                </button>
              </div>
            </div>
          ) : effectivePassage ? (
            <div data-seen-part="passage-body" className="mt-0.5 mb-1 relative group/passage">
              {item.isPassageRepeated && (
                <div className="flex justify-end print:hidden mb-1">
                  <button
                    type="button"
                    onClick={() => setShowRepeatedPassage(false)}
                    className="text-[11px] text-muted-foreground hover:text-foreground font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <EyeOff className="w-3 h-3" />
                    প্যাসেজ সংক্ষেপ করুন
                  </button>
                </div>
              )}
              <div className="flex items-start gap-2 w-full">
                <span
                  className="font-bold shrink-0 min-w-[1.8em] invisible select-none pointer-events-none"
                  style={{ fontSize: questionStyle.fontSize, fontFamily: questionStyle.fontFamily }}
                  aria-hidden="true"
                >
                  {masterNum}.
                </span>
                <div className="flex-1 w-full min-w-0">
                  <UnseenEditableText
                    text={effectivePassage}
                    itemKey={`unseen-comp-context-${data.id || item.id}`}
                    defaultStyle={contextStyle}
                    className="text-justify font-body leading-relaxed w-full"
                  />
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* Sub-Questions by Group */}
      <div className="flex flex-col gap-1.5 mt-0.5">
        {groupKeys.map((gNum) => {
          const allGroupItems = groupedQuestions[gNum] || [];
          const renderedGroupItems = allGroupItems
            .map((sq: any, origIdx: number) => ({ sq, origIdx }))
            .filter(({ sq }) => !visibleSubIdSet || visibleSubIdSet.has(sq.id));
          if (renderedGroupItems.length === 0) return null;

          const groupItems = allGroupItems;
          const showThisGroupHeader = !visibleGroupHeaderSet || visibleGroupHeaderSet.has(gNum);
          const firstItem = groupItems[0];
          const groupTitle = firstItem?.groupTitle;
          const assignedNum = groupToQuestionNumMap.get(gNum) ?? masterNum;

          const normalizedType = normalizeComprehensionItemType(firstItem?.type);
          const isInfoTransferGroup = normalizedType === "INFORMATION_TRANSFER";
          const isSummaryGroup = normalizedType === "SUMMARY";
          const isTrueFalseGroup =
            normalizedType === "TRUE_FALSE" ||
            groupItems.some((sq: any) => sq.type === "TRUE_FALSE") ||
            (groupTitle?.toLowerCase().includes("true") ?? false);
          const isFillInTheGapGroup =
            !isTrueFalseGroup &&
            !isInfoTransferGroup &&
            !isSummaryGroup &&
            (normalizedType === "FILL_IN_THE_GAP" ||
              groupItems.some((sq: any) => sq.type === "FILL_IN_THE_GAP" || sq.type === "FILL_IN_THE_BLANKS"));
          const isMcqGroup =
            !isTrueFalseGroup &&
            !isFillInTheGapGroup &&
            !isInfoTransferGroup &&
            !isSummaryGroup &&
            (normalizedType === "MCQ" ||
              groupItems.some((sq: any) => {
                const rawOptions = typeof sq.options === "string" ? JSON.parse(sq.options || "[]") : sq.options || [];
                return Array.isArray(rawOptions) && rawOptions.length > 0;
              }));

          const firstInfoTable = isInfoTransferGroup ? parseInfoTransferTable(firstItem?.options) : null;
          const isContentBasedGap = isContentBasedFillInTheGap(groupItems);

          const count = isSummaryGroup
            ? 1
            : firstInfoTable
            ? countTableBlanks(firstInfoTable) || 1
            : isContentBasedGap
            ? countFillInTheGapBlanks(firstItem?.question) || 1
            : groupItems.length;

          const balanced = balancedMarksMap[gNum];
          let totalGroupMarks: number;
          let marksPerItem: number;

          if (balanced) {
            totalGroupMarks = balanced.totalGroupMarks;
            marksPerItem = balanced.marksPerItem;
          } else {
            const computedSum = groupItems.reduce(
              (sum: number, sq: any) => sum + (sq.marks !== undefined && sq.marks !== null && !isNaN(Number(sq.marks)) ? Number(sq.marks) : 1),
              0
            );
            totalGroupMarks = Math.round(computedSum * 100) / 100;
            marksPerItem = count > 0 ? Math.round((totalGroupMarks / count) * 100) / 100 : totalGroupMarks;
          }

          let defaultTitle = "Answer the following questions:";
          if (isInfoTransferGroup) {
            defaultTitle = "Complete the table below with the information from the passage.";
          } else if (isSummaryGroup) {
            defaultTitle = "Write a summary of the above passage in your own words.";
          } else if (isMcqGroup) {
            defaultTitle = "Choose the correct answer from the following alternatives:";
          } else if (isTrueFalseGroup) {
            defaultTitle = "Write 'True' for correct statement and 'False' for incorrect statement.";
          } else if (isFillInTheGapGroup) {
            defaultTitle = "Fill in the gaps with appropriate words from the text:";
          }

          const rawGroupTitle = groupTitle || defaultTitle;
          const cleanGroupTitle = rawGroupTitle.replace(/^\d+[\.\)\s]+/, "").trim();

          return (
            <div key={gNum} className="flex flex-col gap-0.5">
              {showThisGroupHeader && (
                <div data-seen-part={`group-header-${gNum}`} className="flex justify-between items-end w-full">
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
                      {assignedNum}.
                    </span>
                    <span className="flex-1 font-bold text-justify">
                      <RenderMath text={cleanGroupTitle} />
                    </span>
                  </div>
                  {groupItems.length > 0 && (
                    <div
                      className="font-bold whitespace-nowrap text-right shrink-0 ml-2"
                      style={{
                        fontSize: questionStyle.fontSize,
                        fontFamily: questionStyle.fontFamily,
                      }}
                    >
                      {count > 1 ? `${marksPerItem} × ${count} = ${totalGroupMarks}` : `${totalGroupMarks}`}
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-col gap-0.5">
                {renderedGroupItems.map(({ sq, origIdx: sIdx }) => {
                  const subLabel = sq.itemLabel || String.fromCharCode(97 + sIdx);
                  const infoTable = isInfoTransferGroup ? parseInfoTransferTable(sq.options) : null;

                  // For SUMMARY groups whose prompt already appears in the group header, avoid duplicating text
                  const cleanSubQuestion = String(sq.question || "").replace(/^\d+[\.\)\s]+/, "").trim();
                  if (
                    isSummaryGroup &&
                    groupItems.length === 1 &&
                    (!cleanSubQuestion || cleanSubQuestion.toLowerCase() === cleanGroupTitle.toLowerCase())
                  ) {
                    return <div key={sq.id || sIdx} data-seen-part={`sub-${sq.id}`} />;
                  }

                  // INFORMATION_TRANSFER table rendering
                  if (infoTable) {
                    return (
                      <div key={sq.id || sIdx} data-seen-part={`sub-${sq.id}`} className="flex items-start gap-2 w-full mt-0.5">
                        <span
                          className="font-bold shrink-0 min-w-[1.8em] invisible select-none pointer-events-none"
                          style={{ fontSize: questionStyle.fontSize, fontFamily: questionStyle.fontFamily }}
                          aria-hidden="true"
                        >
                          {assignedNum}.
                        </span>
                        <div className="flex-1 w-full min-w-0">
                          <table
                            className="w-full border-collapse border border-black"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                              lineHeight: questionStyle.lineHeight,
                            }}
                          >
                            {infoTable.headers.length > 0 && (
                              <thead>
                                <tr>
                                  {infoTable.headers.map((h, hIdx) => (
                                    <th
                                      key={hIdx}
                                      className="border border-black px-1 py-[1px] leading-snug text-center font-bold align-middle"
                                    >
                                      <RenderMath text={h} />
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                            )}
                            <tbody>
                              {infoTable.rows.map((row, rIdx) => (
                                <tr key={rIdx}>
                                  {row.map((cell, cIdx) => (
                                    <td
                                      key={cIdx}
                                      className="border border-black px-1 py-[1px] leading-snug text-left align-middle"
                                    >
                                      <RenderMath text={cell} />
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  }

                  const rawOptions = typeof sq.options === "string" ? JSON.parse(sq.options || "[]") : sq.options || [];
                  const optionsList = Array.isArray(rawOptions) ? rawOptions : [];
                  const columns =
                    settings.mcqOptionLayouts?.[sq.id] ||
                    settings.mcqOptionColumns ||
                    (optionsList.length > 2 ? 2 : optionsList.length);
                  const gridClass = getMcqOptionGridClass(columns, optionsList, isFlowMode);

                  return (
                    <div key={sq.id || sIdx} data-seen-part={`sub-${sq.id}`} className="flex items-start gap-2 w-full group/item relative">
                      <span
                        className="font-bold shrink-0 min-w-[1.8em] invisible select-none pointer-events-none"
                        style={{ fontSize: questionStyle.fontSize, fontFamily: questionStyle.fontFamily }}
                        aria-hidden="true"
                      >
                        {assignedNum}.
                      </span>
                      <div className="flex-1 w-full min-w-0 flex flex-col gap-0">
                        <div className="flex justify-between items-baseline gap-2">
                          <div
                            className="flex items-baseline gap-1.5 flex-1"
                            style={{ fontSize: questionStyle.fontSize, fontFamily: questionStyle.fontFamily }}
                          >
                            {!isContentBasedGap && !isSummaryGroup && (
                              <span className="font-bold shrink-0 min-w-[1.6em]">({subLabel})</span>
                            )}
                            <span
                              className={`flex-1 ${isMcqGroup ? "font-bold" : "font-body"} text-justify ${
                                isContentBasedGap ? "whitespace-pre-wrap leading-relaxed" : ""
                              }`}
                              style={{ fontWeight: isMcqGroup ? "bold" : "normal" }}
                            >
                              {isFillInTheGapGroup ? (
                                <RenderGapContent text={sq.question} />
                              ) : (
                                <RenderMath text={sq.question} />
                              )}
                            </span>
                          </div>

                          {isMcqGroup && optionsList.length > 0 && (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <div
                                className={cn(
                                  "transition-opacity flex items-center bg-white border shadow-xs rounded px-0.5 print:hidden",
                                  isFlowMode ? "opacity-100" : "opacity-0 group-hover/item:opacity-100 hidden xl:flex"
                                )}
                              >
                                {[1, 2, 4].map((colOpt, cIdx) => (
                                  <button
                                    key={colOpt}
                                    type="button"
                                    onClick={() => setMcqOptionLayout(sq.id, colOpt as 1 | 2 | 4)}
                                    className={`px-1 py-0.5 text-[10px] leading-none hover:bg-muted ${cIdx > 0 ? "border-l" : ""} transition-colors ${
                                      columns === colOpt ? "bg-muted font-bold text-primary" : "text-muted-foreground"
                                    }`}
                                    title={`${colOpt} Option(s) per row`}
                                  >
                                    {colOpt}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        {optionsList.length > 0 && (
                          <div
                            className="flex items-start gap-1.5 mt-0.5"
                            style={{ fontSize: questionStyle.fontSize, fontFamily: questionStyle.fontFamily }}
                          >
                            {!isContentBasedGap && (
                              <span
                                className="font-bold shrink-0 min-w-[1.6em] invisible select-none pointer-events-none"
                                aria-hidden="true"
                              >
                                ({subLabel})
                              </span>
                            )}
                            <div className={`grid flex-1 ${gridClass} gap-x-2 gap-y-0.5 font-normal`}>
                              {optionsList.map((opt: any, oIdx: number) => {
                                const optText = typeof opt === "string" ? opt : opt.text || opt.label || "";
                                const romanLabels = ["i", "ii", "iii", "iv", "v", "vi"];
                                const optKey = typeof opt === "object" && opt.key ? opt.key : romanLabels[oIdx] || String.fromCharCode(97 + oIdx);
                                return (
                                  <div key={oIdx} className="flex items-baseline gap-1 min-w-0">
                                    {renderOptionLabel(optKey)}
                                    <span className="flex-1 min-w-0 font-normal" style={{ fontWeight: "normal" }}>
                                      <RenderMath text={optText} />
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Alternatives / OR Questions */}
      {!hideAlternatives && item.alternatives && item.alternatives.length > 0 && (
        <div data-seen-part="alternatives" className="w-full mt-2">
          <AlternativeQuestionRenderer
            paperId={paperId || ""}
            parentQuestionId={item.id}
            alternatives={item.alternatives}
            settings={settings}
            masterNumber={masterNum}
            primaryMarks={totalMarks}
          />
        </div>
      )}

      {/* Sub-Questions Selection / Configuration Dialog (Compact on Mobile) */}
      <Dialog open={subQuestionsModalOpen} onOpenChange={setSubQuestionsModalOpen}>
        <DialogContent className="max-w-[calc(100vw-1.5rem)] sm:max-w-xl max-h-[80vh] sm:max-h-[85vh] flex flex-col font-body p-3.5 sm:p-6 gap-2 sm:gap-4">
          <DialogHeader className="pb-1.5 sm:pb-2 border-b space-y-0 sm:space-y-1">
            <DialogTitle className="flex items-center gap-1.5 sm:gap-2 text-sm sm:text-base font-headline">
              <ListFilter className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary" />
              উপ-প্রশ্ন সিলেক্ট ও কাস্টমাইজ
            </DialogTitle>
          </DialogHeader>

          <div className="flex items-center justify-between gap-1.5 sm:gap-2 flex-wrap pb-1.5 sm:pb-2 border-b text-[11px] sm:text-xs">
            <span className="text-muted-foreground font-medium">
              <span className="sm:hidden">কুইক:</span>
              <span className="hidden sm:inline">কুইক গ্রুপ সিলেক্ট:</span>
            </span>
            <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap">
              {allGroupKeys.map((gNum) => {
                const gSubIds = (allGroupedQuestions[gNum] || []).map((sq) => sq.id);
                return (
                  <Button
                    key={gNum}
                    variant="outline"
                    size="sm"
                    onClick={() => setTempSelectedSubIds(gSubIds)}
                    className="h-6 sm:h-7 text-[11px] sm:text-xs px-2 sm:px-2.5 gap-1 cursor-pointer font-body"
                  >
                    <Layers className="w-3 h-3 text-primary" />
                    গ্রুপ {toBengaliDigits(gNum)} ({toBengaliDigits(gSubIds.length)})
                  </Button>
                );
              })}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setTempSelectedSubIds(allAvailableQuestions.map((sq) => sq.id))}
                className="h-6 sm:h-7 text-[11px] sm:text-xs px-2 sm:px-2.5 cursor-pointer font-body"
              >
                সব ({toBengaliDigits(allAvailableQuestions.length)})
              </Button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 sm:space-y-4 pr-0.5 sm:pr-1 text-[11px] sm:text-xs">
            {allGroupKeys.map((gNum) => {
              const groupItems = allGroupedQuestions[gNum] || [];
              const groupTitle = groupItems[0]?.groupTitle;
              const groupIds = groupItems.map((sq) => sq.id);
              const allGroupChecked = groupIds.length > 0 && groupIds.every((id) => tempSelectedSubIds.includes(id));

              return (
                <div key={gNum} className="space-y-1 sm:space-y-2">
                  {groupTitle && (
                    <button
                      type="button"
                      onClick={() => {
                        setTempSelectedSubIds((prev) =>
                          allGroupChecked
                            ? prev.filter((id) => !groupIds.includes(id))
                            : Array.from(new Set([...prev, ...groupIds]))
                        );
                      }}
                      className="w-full text-left font-bold text-foreground text-[11px] sm:text-xs bg-muted/50 hover:bg-muted/80 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded flex items-center justify-between gap-2 cursor-pointer transition-colors"
                      title="পুরো গ্রুপ টগল করুন"
                    >
                      <span className="truncate flex-1">
                        <RenderMath text={groupTitle} />
                      </span>
                      <Badge variant="secondary" className="text-[9px] sm:text-[10px] px-1.5 py-0 h-4 sm:h-5 shrink-0">
                        গ্রুপ {toBengaliDigits(gNum)}
                      </Badge>
                    </button>
                  )}

                  <div className="space-y-0.5 sm:space-y-1.5 pl-0.5 sm:pl-1">
                    {groupItems.map((sq: any, idx: number) => {
                      const checked = tempSelectedSubIds.includes(sq.id);
                      const label = sq.itemLabel || String.fromCharCode(97 + idx);

                      return (
                        <div
                          key={sq.id || idx}
                          onClick={() => {
                            setTempSelectedSubIds((prev) =>
                              prev.includes(sq.id) ? prev.filter((id) => id !== sq.id) : [...prev, sq.id]
                            );
                          }}
                          className={cn(
                            "flex items-start gap-1.5 sm:gap-2.5 px-2 py-1 sm:p-2 rounded-md sm:rounded-lg border text-[11px] sm:text-xs leading-snug sm:leading-normal cursor-pointer transition-colors",
                            checked
                              ? "bg-primary/[0.04] border-primary/35 text-foreground"
                              : "bg-card/40 border-border/40 hover:bg-muted/30 text-muted-foreground"
                          )}
                        >
                          <div className="mt-0.5 shrink-0 text-primary">
                            {checked ? (
                              <CheckSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary fill-primary/10" />
                            ) : (
                              <Square className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-muted-foreground/50" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1 line-clamp-2 sm:line-clamp-none">
                            {groupItems.length > 1 && <span className="font-bold text-primary mr-1">({label})</span>}
                            <span className="font-medium text-foreground/90">
                              <RenderMath text={sq.question} />
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <DialogFooter className="flex flex-row items-center justify-between pt-2 sm:pt-3 border-t gap-2 sm:justify-between">
            <div className="text-[11px] sm:text-xs text-muted-foreground font-semibold">
              সিলেক্টেড: {toBengaliDigits(tempSelectedSubIds.length)}/{toBengaliDigits(allAvailableQuestions.length)}টি
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Button variant="outline" size="sm" onClick={() => setSubQuestionsModalOpen(false)} className="h-7 sm:h-8 text-xs px-2.5 sm:px-3 cursor-pointer">
                বাতিল
              </Button>
              <Button
                size="sm"
                disabled={isUpdatingQuestion || tempSelectedSubIds.length === 0}
                onClick={handleSaveSubQuestionsConfig}
                className="h-7 sm:h-8 text-xs px-3 sm:px-4 cursor-pointer"
              >
                {isUpdatingQuestion ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "সেভ করুন"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {!hideAlternatives && <BlockBreakIndicator id={item.id} position="after" />}
    </div>
  );
};
