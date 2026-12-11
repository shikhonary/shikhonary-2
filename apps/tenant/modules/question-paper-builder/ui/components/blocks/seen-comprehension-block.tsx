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
  Split, 
  ListFilter, 
  X, 
  CheckSquare, 
  Square, 
  Eye, 
  EyeOff,
  Layers,
  ArrowLeftRight
} from "lucide-react";
import { 
  useRemoveQuestion, 
  useQuestionPaperDistributionStatuses,
  useUpdateQuestionPaperQuestion 
} from "@/modules/question-paper/services/use-question-paper";
import { AlternativeQuestionRenderer } from "./alternative-question-renderer";
import { AddAlternativeModal } from "../modals/add-alternative-modal";
import { EditableSectionLabel } from "./editable-section-label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@workspace/ui/components/dialog";
import { Button } from "@workspace/ui/components/button";
import { getIndicatorFontSize, getMcqOptionGridClass, useBuilderRenderMode } from "./mcq-option-label";
import { Badge } from "@workspace/ui/components/badge";
import { cn } from "@workspace/ui/lib/utils";
import {
  countFillInTheGapBlanks,
  isContentBasedFillInTheGap,
  parseSeenComprehensionMarkDistribution,
} from "@workspace/utils";
import { toast } from "sonner";
import { BlockBreakButton, BlockBreakIndicator } from "./block-break-control";
import { QuestionPositionControl } from "./question-position-control";

const toBengaliDigits = (num?: number | string | null): string => {
  if (num === null || num === undefined || num === "") return "";
  const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return num
    .toString()
    .split("")
    .map((digit) => (/\d/.test(digit) ? bengaliDigits[parseInt(digit, 10)] : digit))
    .join("");
};

const parseObjectMarks = (obj: Record<string, any>): number[] => {
  const alphaKeys = ["a", "b", "c", "d", "e", "f", "g", "h"];
  const bnAlphaKeys = ["ক", "খ", "গ", "ঘ", "ঙ", "চ", "ছ", "জ"];
  const numKeys = ["1", "2", "3", "4", "5", "6", "7", "8"];
  const zeroKeys = ["0", "1", "2", "3", "4", "5", "6", "7"];
  const bnNumKeys = ["১", "২", "৩", "৪", "৫", "৬", "৭", "৮"];
  
  if (alphaKeys.some((k) => obj[k] !== undefined)) {
    const res: number[] = [];
    for (const k of alphaKeys) {
      if (obj[k] !== undefined && !isNaN(Number(obj[k]))) {
        res.push(Number(obj[k]));
      }
    }
    if (res.length > 0) return res;
  }

  if (bnAlphaKeys.some((k) => obj[k] !== undefined)) {
    const res: number[] = [];
    for (const k of bnAlphaKeys) {
      if (obj[k] !== undefined && !isNaN(Number(obj[k]))) {
        res.push(Number(obj[k]));
      }
    }
    if (res.length > 0) return res;
  }

  if (obj["0"] !== undefined || obj[0] !== undefined) {
    const res: number[] = [];
    for (const k of zeroKeys) {
      if (obj[k] !== undefined && !isNaN(Number(obj[k]))) {
        res.push(Number(obj[k]));
      }
    }
    if (res.length > 0) return res;
  }
  
  if (numKeys.some((k) => obj[k] !== undefined)) {
    const res: number[] = [];
    for (const k of numKeys) {
      if (obj[k] !== undefined && !isNaN(Number(obj[k]))) {
        res.push(Number(obj[k]));
      }
    }
    if (res.length > 0) return res;
  }

  if (bnNumKeys.some((k) => obj[k] !== undefined)) {
    const res: number[] = [];
    for (const k of bnNumKeys) {
      if (obj[k] !== undefined && !isNaN(Number(obj[k]))) {
        res.push(Number(obj[k]));
      }
    }
    if (res.length > 0) return res;
  }
  
  return Object.values(obj).map((v) => Number(v)).filter((n) => !isNaN(n));
};

const parseGroupMarks = (raw: any): number[] => {
  if (raw === null || raw === undefined) return [];
  if (typeof raw === "number") return isNaN(raw) ? [] : [raw];
  if (Array.isArray(raw)) {
    return raw.map((v) => Number(v)).filter((n) => !isNaN(n));
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    try {
      const parsed = JSON.parse(trimmed);
      if (typeof parsed === "number") {
        return isNaN(parsed) ? [] : [parsed];
      }
      if (Array.isArray(parsed)) {
        return parsed.map((v) => Number(v)).filter((n) => !isNaN(n));
      }
      if (typeof parsed === "object" && parsed !== null) {
        return parseObjectMarks(parsed);
      }
    } catch {
      const parts = trimmed.split(/[,+\/\s]+/).map((p) => parseFloat(p)).filter((n) => !isNaN(n));
      if (parts.length > 0) return parts;
    }
  }
  if (typeof raw === "object" && raw !== null) {
    return parseObjectMarks(raw);
  }
  return [];
};

/**
 * Auto-balances group marks for Seen Comprehension blocks using Approach 2.
 * Ensures the sum of all selected group totals equals targetTotal (e.g. 20)
 * while finding clean, authentic exam-grade per-item marks (integers or .5 halves).
 */
function autoBalanceGroupMarks(
  groups: Array<{ gNum: number; count: number; baseWeight: number; isMcq: boolean; isTrueFalse: boolean; isFillInTheGap?: boolean }>,
  targetTotal: number
): Record<number, { totalGroupMarks: number; marksPerItem: number }> {
  if (groups.length === 0 || targetTotal <= 0) return {};

  const totalBaseWeight = groups.reduce((sum, g) => sum + g.baseWeight, 0);

  // If the base weights of the selected groups ALREADY sum to targetTotal, use them directly
  if (Math.abs(totalBaseWeight - targetTotal) < 0.001) {
    const result: Record<number, { totalGroupMarks: number; marksPerItem: number }> = {};
    for (const g of groups) {
      const marksPerItem = g.count > 0 ? Math.round((g.baseWeight / g.count) * 100) / 100 : g.baseWeight;
      result[g.gNum] = { totalGroupMarks: g.baseWeight, marksPerItem };
    }
    return result;
  }

  // Standard exam mark steps per item
  const validSteps = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5];

  // Try to find the combination of validSteps that sums to targetTotal with minimal deviation
  const numGroups = groups.length;
  let bestSolution: number[] | null = null;
  let lowestCost = Infinity;

  const targetProportions = groups.map((g) => 
    totalBaseWeight > 0 ? (g.baseWeight / totalBaseWeight) * targetTotal : targetTotal / numGroups
  );

  function search(idx: number, currentSteps: number[], currentSum: number) {
    if (idx === numGroups) {
      if (Math.abs(currentSum - targetTotal) < 0.001) {
        let cost = 0;
        for (let i = 0; i < numGroups; i++) {
          const g = groups[i];
          const step = currentSteps[i];
          if (!g || step === undefined) continue;
          const groupMarks = step * g.count;
          const targetMarks = targetProportions[i] ?? 0;
          // Square error against ideal proportional weight
          cost += Math.pow(groupMarks - targetMarks, 2);
          // Prefer integer steps over half steps
          if (!Number.isInteger(step)) {
            cost += 3.0;
          }
        }
        if (cost < lowestCost) {
          lowestCost = cost;
          bestSolution = [...currentSteps];
        }
      }
      return;
    }

    const currentGroup = groups[idx];
    if (!currentGroup) return;

    const remainingGroups = numGroups - idx - 1;
    for (const step of validSteps) {
      const stepTotal = step * currentGroup.count;
      const nextSum = currentSum + stepTotal;
      // Prune if we exceed targetTotal and cannot reach it with minimal remaining steps
      if (nextSum + remainingGroups * 0.5 > targetTotal + 0.001) continue;
      search(idx + 1, [...currentSteps, step], nextSum);
    }
  }

  search(0, [], 0);

  const result: Record<number, { totalGroupMarks: number; marksPerItem: number }> = {};

  if (bestSolution) {
    for (let i = 0; i < numGroups; i++) {
      const step = (bestSolution as number[])[i];
      const g = groups[i];
      if (!g || step === undefined) continue;
      const totalGroupMarks = Math.round(step * g.count * 100) / 100;
      result[g.gNum] = { totalGroupMarks, marksPerItem: step };
    }
    return result;
  }

  // Fallback: Proportional scaling if no exact clean step was found
  let accumulated = 0;
  for (let i = 0; i < numGroups; i++) {
    const g = groups[i];
    if (!g) continue;
    let allocatedTotal: number;
    if (i === numGroups - 1) {
      allocatedTotal = Math.round((targetTotal - accumulated) * 100) / 100;
    } else {
      const ratio = totalBaseWeight > 0 ? g.baseWeight / totalBaseWeight : 1 / numGroups;
      allocatedTotal = Math.round(ratio * targetTotal * 2) / 2; // round to nearest 0.5
      accumulated += allocatedTotal;
    }
    const marksPerItem = g.count > 0 ? Math.round((allocatedTotal / g.count) * 100) / 100 : allocatedTotal;
    result[g.gNum] = { totalGroupMarks: allocatedTotal, marksPerItem };
  }

  return result;
}

const ComprehensionEditableText = ({ 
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
          <button 
            type="button"
            onClick={() => changeSize(1)} 
            className="px-1.5 py-0.5 rounded hover:bg-gray-100 font-bold"
            title="Increase Size"
          >
            A+
          </button>
          <button 
            type="button"
            onClick={() => changeSize(-1)} 
            className="px-1.5 py-0.5 rounded hover:bg-gray-100 font-bold"
            title="Decrease Size"
          >
            A-
          </button>
          <div className="h-4 w-[1px] bg-gray-200 mx-0.5" />
          <button 
            type="button"
            onClick={() => setAlign("left")} 
            className={`p-1 rounded hover:bg-gray-100 ${mergedStyle.textAlign === "left" ? "bg-gray-200" : ""}`}
            title="Align Left"
          >
            <AlignLeft className="w-3.5 h-3.5" />
          </button>
          <button 
            type="button"
            onClick={() => setAlign("center")} 
            className={`p-1 rounded hover:bg-gray-100 ${mergedStyle.textAlign === "center" ? "bg-gray-200" : ""}`}
            title="Align Center"
          >
            <AlignCenter className="w-3.5 h-3.5" />
          </button>
          <button 
            type="button"
            onClick={() => setAlign("right")} 
            className={`p-1 rounded hover:bg-gray-100 ${mergedStyle.textAlign === "right" ? "bg-gray-200" : ""}`}
            title="Align Right"
          >
            <AlignRight className="w-3.5 h-3.5" />
          </button>
          <button 
            type="button"
            onClick={() => setAlign("justify")} 
            className={`p-1 rounded hover:bg-gray-100 ${mergedStyle.textAlign === "justify" ? "bg-gray-200" : ""}`}
            title="Align Justify"
          >
            <AlignJustify className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};

function RenderSeenGapContent({
  text,
  className = "",
}: {
  text?: string;
  className?: string;
}) {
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

export const SeenComprehensionBlock = ({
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
  const data = item.data || item.seenComprehension || item;
  const settings = useBuilderStore((state) => state.settings);
  const setMcqOptionLayout = useBuilderStore((state) => state.setMcqOptionLayout);
  const paperId = useBuilderStore((state) => state.paperId);
  const { mutate: removeQuestion, isPending: isRemoving } = useRemoveQuestion();
  const { mutateAsync: updateQuestion, isPending: isUpdatingQuestion } = useUpdateQuestionPaperQuestion();

  const { data: statuses } = useQuestionPaperDistributionStatuses(paperId || "");
  const distStatus = statuses?.find((s: any) => s.distributionId === (item.distributionId || data.distributionId || item.distribution?.id));
  const totalMarks = Number(
    item.distribution?.totalMarks ??
    distStatus?.totalMarks ??
    data.totalMarks ??
    item.totalMarks ??
    item.assignedMarks ??
    15
  );

  const [showAddAlternative, setShowAddAlternative] = useState(false);
  const [showRepeatedPassage, setShowRepeatedPassage] = useState(false);
  const [subQuestionsModalOpen, setSubQuestionsModalOpen] = useState(false);

  useEffect(() => {
    const onOpenSubQuestions = (e: Event) => {
      const detail = (e as CustomEvent<{ itemId?: string }>).detail;
      if (detail?.itemId && detail.itemId === item.id) {
        setSubQuestionsModalOpen(true);
      }
    };
    window.addEventListener("shikhonary:open-seen-subquestions", onOpenSubQuestions);
    return () => window.removeEventListener("shikhonary:open-seen-subquestions", onOpenSubQuestions);
  }, [item.id]);

  // All sub-questions of this passage (including unselected)
  const allAvailableQuestions: any[] = useMemo(() => {
    return data.allQuestions || data.questions || [];
  }, [data.allQuestions, data.questions]);

  // Currently active displayed questions for this paper slot
  const questions: any[] = useMemo(() => {
    return Array.isArray(data.questions) ? data.questions : [];
  }, [data.questions]);

  // Draft selection state for the sub-questions config dialog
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
      questionType: data.comprehensionType || "SEEN_COMPREHENSION_1",
    });
  };

  const handleRemoveSingleSub = async (subId: string) => {
    if (!paperId) return;
    const remainingSubIds = questions.filter((sq) => sq.id !== subId).map((sq) => sq.id);
    if (remainingSubIds.length === 0) {
      handleRemove();
      return;
    }
    try {
      await updateQuestion({
        id: item.id,
        questionPaperId: paperId,
        selectedSubQuestionIds: remainingSubIds,
      });
      toast.success("উপ-প্রশ্নটি বাদ দেওয়া হয়েছে");
    } catch {
      toast.error("উপ-প্রশ্ন পরিবর্তন করা যায়নি");
    }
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
          <span 
            className="shrink-0 font-normal min-w-[1.35em] inline-block" 
            style={{ fontWeight: "normal", fontSize: indicatorFontSize }}
          >
            ({clean})
          </span>
        );
      case "round":
        return (
          <span 
            className="shrink-0 font-normal min-w-[1.15em] inline-block" 
            style={{ fontWeight: "normal", fontSize: indicatorFontSize }}
          >
            {clean})
          </span>
        );
      case "dot":
      case "circle":
      default:
        // Use dot-type option indicator (e.g. i.) instead of round border indicator
        return (
          <span 
            className="shrink-0 font-normal min-w-[1.15em] inline-block" 
            style={{ fontWeight: "normal", fontSize: indicatorFontSize }}
          >
            {clean}.
          </span>
        );
    }
  };

  // Group all available questions for the config modal & mapping
  const allGroupedQuestions = useMemo(() => {
    return allAvailableQuestions.reduce((acc: Record<number, any[]>, q: any) => {
      const gNum = q.groupNumber || 1;
      if (!acc[gNum]) acc[gNum] = [];
      acc[gNum].push(q);
      return acc;
    }, {});
  }, [allAvailableQuestions]);

  const allGroupKeys = Object.keys(allGroupedQuestions).map(Number).sort((a, b) => a - b);

  // Group sub-questions currently active in this paper block
  const groupedQuestions = useMemo(() => {
    return questions.reduce((acc: Record<number, any[]>, q: any) => {
      const gNum = q.groupNumber || 1;
      if (!acc[gNum]) acc[gNum] = [];
      acc[gNum].push(q);
      return acc;
    }, {});
  }, [questions]);

  const groupKeys = Object.keys(groupedQuestions).map(Number).sort((a, b) => a - b);

  const masterNum = item.startQuestionNumber || item.masterNumber || (item.orderIndex + 1);

  // Map of active group number -> global question number (strictly sequential from masterNum to match canvas globalWrittenNumber)
  const groupToQuestionNumMap = useMemo(() => {
    const map = new Map<number, number>();
    groupKeys.forEach((gNum, idx) => {
      map.set(gNum, masterNum + idx);
    });
    return map;
  }, [groupKeys, masterNum]);

  // Question numbers of the question types currently remaining in this block
  const remainingQuestionTypeNumbers = useMemo(() => {
    return groupKeys.map((gNum) => groupToQuestionNumMap.get(gNum) ?? masterNum);
  }, [groupKeys, groupToQuestionNumMap, masterNum]);

  // Dynamic instruction label: always reflects the exact global question numbers of active groups in this block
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

  // Extract structured type-keyed mark distribution if configured (e.g. { MCQ: { count: 7, marksPerItem: 1 }, ... })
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
  }, [
    distStatus?.markDistribution,
    item.markDistribution,
    item.distribution?.markDistribution,
    data.markDistribution,
    data.distribution?.markDistribution,
  ]);

  // Extract legacy positional mark distribution list (e.g. [5, 5, 10])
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
  }, [
    structuredDistRules,
    distStatus?.markDistribution,
    item.markDistribution,
    item.distribution?.markDistribution,
    data.markDistribution,
    data.distribution?.markDistribution,
  ]);

  // Target total marks for this comprehension block (paper's configured mark always takes priority)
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
    return !isNaN(fallbackNum) && fallbackNum > 0 ? fallbackNum : 20;
  }, [structuredDistRules, distGroupMarksList, item, distStatus, data, totalMarks]);

  // Active groups metadata for auto-balancing
  const activeGroupsMetadata = useMemo(() => {
    return groupKeys.map((gNum, gIdx) => {
      const groupItems = groupedQuestions[gNum] || [];
      const groupTitle = groupItems[0]?.groupTitle;

      const isTrueFalse = 
        groupItems[0]?.type === "TRUE_FALSE" ||
        groupItems.some((sq: any) => sq.type === "TRUE_FALSE") ||
        (groupTitle?.toLowerCase().includes("true") ?? false) ||
        (groupTitle?.toLowerCase().includes("false") ?? false) ||
        (groupTitle?.includes("সত্য") ?? false) ||
        (groupTitle?.includes("মিথ্যা") ?? false);

      const isFillInTheGap =
        !isTrueFalse && (
          groupItems[0]?.type === "FILL_IN_THE_GAP" ||
          groupItems[0]?.type === "FILL_IN_THE_BLANKS" ||
          groupItems.some((sq: any) => sq.type === "FILL_IN_THE_GAP" || sq.type === "FILL_IN_THE_BLANKS") ||
          (groupTitle?.toLowerCase().includes("fill in") ?? false) ||
          (groupTitle?.includes("শূন্যস্থান") ?? false)
        );

      const isMcq = 
        !isTrueFalse && !isFillInTheGap && (
          groupItems[0]?.type === "MCQ" ||
          (groupTitle?.toLowerCase().includes("choose") ?? false) ||
          (groupTitle?.toLowerCase().includes("mcq") ?? false) ||
          (groupTitle?.includes("সঠিক উত্তর") ?? false) ||
          groupItems.some((sq: any) => {
            const rawOptions = typeof sq.options === "string" ? JSON.parse(sq.options || "[]") : sq.options || [];
            return Array.isArray(rawOptions) && rawOptions.length > 0;
          })
        );

      const originalGroupIndex = allGroupKeys.indexOf(gNum);
      const groupMarkIndex = originalGroupIndex !== -1 ? originalGroupIndex : gIdx;

      let baseWeight: number;
      const canUsePositionalDist =
        distGroupMarksList.length > 0 && distGroupMarksList.length === allGroupKeys.length;
      const indexedMark = canUsePositionalDist ? distGroupMarksList[groupMarkIndex] : undefined;
      if (indexedMark !== undefined) {
        baseWeight = indexedMark;
      } else {
        const defaultSingleMark = Number(groupItems[0]?.marks ?? (isMcq || isTrueFalse || isFillInTheGap ? 1 : 2));
        baseWeight = groupItems.reduce(
          (sum: number, sq: any) =>
            sum +
            (sq.marks !== undefined && sq.marks !== null && !isNaN(Number(sq.marks))
              ? Number(sq.marks)
              : defaultSingleMark),
          0
        );
      }

      const isContentBasedGap = isContentBasedFillInTheGap(groupItems);
      const effectiveItemCount = isContentBasedGap
        ? (countFillInTheGapBlanks(groupItems[0]?.question) || 1)
        : groupItems.length;

      return {
        gNum,
        count: effectiveItemCount,
        baseWeight,
        isMcq,
        isTrueFalse,
        isFillInTheGap,
      };
    });
  }, [groupKeys, groupedQuestions, allGroupKeys, distGroupMarksList]);

  // Smart auto-balanced marks for selected groups:
  // Uses exact structured rules when their sum matches targetBlockTotal; otherwise auto-balances to targetBlockTotal
  const balancedMarksMap = useMemo(() => {
    if (structuredDistRules && activeGroupsMetadata.length > 0) {
      const weightedGroups = activeGroupsMetadata.map((g) => {
        const typeKey = g.isMcq
          ? "MCQ"
          : g.isTrueFalse
            ? "TRUE_FALSE"
            : g.isFillInTheGap
              ? "FILL_IN_THE_GAP"
              : "SHORT_ANSWER";
        const rule = structuredDistRules[typeKey];
        if (rule) {
          const ruleTotal = Math.round(rule.marksPerItem * g.count * 100) / 100;
          return { ...g, baseWeight: ruleTotal, ruleMarksPerItem: rule.marksPerItem };
        }
        return { ...g, ruleMarksPerItem: null as number | null };
      });

      const ruleBasedSum = weightedGroups.reduce((sum, g) => sum + g.baseWeight, 0);
      if (Math.abs(ruleBasedSum - targetBlockTotal) < 0.01) {
        const result: Record<number, { totalGroupMarks: number; marksPerItem: number }> = {};
        for (const g of weightedGroups) {
          const perItem =
            g.ruleMarksPerItem ??
            (g.count > 0 ? Math.round((g.baseWeight / g.count) * 100) / 100 : g.baseWeight);
          result[g.gNum] = { totalGroupMarks: g.baseWeight, marksPerItem: perItem };
        }
        return result;
      }

      // Teacher chose a custom paper total (e.g. 15m or 25m) that differs from rule sum -> auto-balance proportionally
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
    params.set("category", data.comprehensionType || "SEEN_COMPREHENSION_1");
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

  const isFirst = item.isFirstComprehension !== undefined ? item.isFirstComprehension : (item.orderIndex === 0);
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
    <div className={`group relative -mx-4 px-4 hover:bg-muted/10 rounded-lg transition-colors flex flex-col break-inside-avoid ${breakClass} ${!isContinuation && isFirst ? "pt-0.5 pb-0" : "py-0 my-0"}`}>
      {/* Hover Controls */}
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
          className={`px-2 py-1 text-xs hover:bg-destructive/10 transition-colors text-destructive flex items-center gap-1 cursor-pointer ${isRemoving ? "opacity-50" : ""}`}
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
      {/* Main Header / Instruction */}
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
                questionType={data.comprehensionType || "SEEN_COMPREHENSION_1"}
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
            style={{
              fontSize: questionStyle.fontSize,
              fontFamily: questionStyle.fontFamily,
            }}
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
                {data.title && <span className="font-semibold text-foreground ml-1">("{data.title}")</span>}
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
              style={{
                fontSize: questionStyle.fontSize,
                fontFamily: questionStyle.fontFamily,
              }}
              aria-hidden="true"
            >
              {masterNum}.
            </span>
            <div className="flex-1 w-full min-w-0">
              <ComprehensionEditableText
                text={effectivePassage}
                itemKey={`seen-comp-context-${data.id || item.id}`}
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
        {groupKeys.map((gNum, gIdx) => {
          const allGroupItems = groupedQuestions[gNum] || [];
          const renderedGroupItems = allGroupItems
            .map((sq: any, origIdx: number) => ({ sq, origIdx }))
            .filter(({ sq }) => !visibleSubIdSet || visibleSubIdSet.has(sq.id));
          if (renderedGroupItems.length === 0) return null;
          const groupItems = allGroupItems;
          const showThisGroupHeader = !visibleGroupHeaderSet || visibleGroupHeaderSet.has(gNum);
          const groupTitle = groupItems[0]?.groupTitle;
          const assignedNum = groupToQuestionNumMap.get(gNum) ?? gNum;

          const isTrueFalseGroup = 
            groupItems[0]?.type === "TRUE_FALSE" ||
            groupItems.some((sq: any) => sq.type === "TRUE_FALSE") ||
            (groupTitle?.toLowerCase().includes("true") ?? false) ||
            (groupTitle?.toLowerCase().includes("false") ?? false) ||
            (groupTitle?.includes("সত্য") ?? false) ||
            (groupTitle?.includes("মিথ্যা") ?? false);

          const isFillInTheGapGroup =
            !isTrueFalseGroup && (
              groupItems[0]?.type === "FILL_IN_THE_GAP" ||
              groupItems[0]?.type === "FILL_IN_THE_BLANKS" ||
              groupItems.some((sq: any) => sq.type === "FILL_IN_THE_GAP" || sq.type === "FILL_IN_THE_BLANKS") ||
              (groupTitle?.toLowerCase().includes("fill in") ?? false) ||
              (groupTitle?.includes("শূন্যস্থান") ?? false)
            );

          const isMcqGroup = 
            !isTrueFalseGroup && !isFillInTheGapGroup && (
              groupItems[0]?.type === "MCQ" ||
              (groupTitle?.toLowerCase().includes("choose") ?? false) ||
              (groupTitle?.toLowerCase().includes("mcq") ?? false) ||
              (groupTitle?.includes("সঠিক উত্তর") ?? false) ||
              groupItems.some((sq: any) => {
                const rawOptions = typeof sq.options === "string" ? JSON.parse(sq.options || "[]") : sq.options || [];
                return Array.isArray(rawOptions) && rawOptions.length > 0;
              })
            );

          const isContentBasedGap = isContentBasedFillInTheGap(groupItems);
          const count = isContentBasedGap
            ? (countFillInTheGapBlanks(groupItems[0]?.question) || 1)
            : groupItems.length;
          const balanced = balancedMarksMap[gNum];
          let totalGroupMarks: number;
          let marksPerItem: number;

          if (balanced) {
            totalGroupMarks = balanced.totalGroupMarks;
            marksPerItem = balanced.marksPerItem;
          } else {
            const defaultSingleMark = Number(groupItems[0]?.marks ?? 1);
            const computedSum = groupItems.reduce(
              (sum: number, sq: any) => sum + (sq.marks !== undefined && sq.marks !== null && !isNaN(Number(sq.marks)) ? Number(sq.marks) : defaultSingleMark),
              0
            );
            totalGroupMarks = Math.round(computedSum * 100) / 100;
            marksPerItem = count > 0 ? Math.round((totalGroupMarks / count) * 100) / 100 : defaultSingleMark;
          }

          let defaultTitle = "Answer the following questions:";
          if (isMcqGroup) {
            defaultTitle = "Choose the correct answer from the following alternatives:";
          } else if (isTrueFalseGroup) {
            defaultTitle = "Write 'True' for correct statement and 'False' for incorrect statement.";
          } else if (isFillInTheGapGroup) {
            defaultTitle = "Fill in the gaps with appropriate words from the text:";
          }

          let rawGroupTitle = groupTitle || defaultTitle;
          if (
            isTrueFalseGroup &&
            (!groupTitle ||
              groupTitle.toLowerCase().includes("write whether the following statements are true or false"))
          ) {
            rawGroupTitle = "Write 'True' for correct statement and 'False' for incorrect statement.";
          }

          const cleanGroupTitle = rawGroupTitle
            .replace(/^\d+[\.\)\s]+/, "")
            .trim();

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
                    {count > 1
                      ? `${marksPerItem} × ${count} = ${totalGroupMarks}`
                      : `${totalGroupMarks}`}
                  </div>
                )}
              </div>
              )}

              <div className="flex flex-col gap-0.5">
                {renderedGroupItems.map(({ sq, origIdx: sIdx }) => {
                  const subLabel = sq.itemLabel || String.fromCharCode(97 + sIdx); // a, b, c...
                  const rawOptions = typeof sq.options === "string" ? JSON.parse(sq.options || "[]") : sq.options || [];
                  const optionsList = Array.isArray(rawOptions) ? rawOptions : [];
                  const columns = settings.mcqOptionLayouts?.[sq.id] || settings.mcqOptionColumns || (optionsList.length > 2 ? 2 : optionsList.length);
                  const gridClass = getMcqOptionGridClass(columns, optionsList, isFlowMode);

                  return (
                    <div key={sq.id || sIdx} data-seen-part={`sub-${sq.id}`} className="flex items-start gap-2 w-full group/item relative">
                      <span
                        className="font-bold shrink-0 min-w-[1.8em] invisible select-none pointer-events-none"
                        style={{
                          fontSize: questionStyle.fontSize,
                          fontFamily: questionStyle.fontFamily,
                        }}
                        aria-hidden="true"
                      >
                        {assignedNum}.
                      </span>
                      <div className="flex-1 w-full min-w-0 flex flex-col gap-0">
                        <div className="flex justify-between items-baseline gap-2">
                          <div 
                            className="flex items-baseline gap-1.5 flex-1"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                            }}
                          >
                            {!isContentBasedGap && (
                              <span className="font-bold shrink-0 min-w-[1.6em]">
                                ({subLabel})
                              </span>
                            )}
                            <span
                              className={`flex-1 ${isMcqGroup ? "font-bold" : "font-body"} text-justify ${isContentBasedGap ? "whitespace-pre-wrap leading-relaxed" : ""}`}
                              style={{ fontWeight: isMcqGroup ? "bold" : "normal" }}
                            >
                              {isFillInTheGapGroup ? (
                                <RenderSeenGapContent text={sq.question} />
                              ) : (
                                <RenderMath text={sq.question} />
                              )}
                            </span>
                          </div>

                          {isMcqGroup && optionsList.length > 0 && (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <div className={cn(
                                "transition-opacity flex items-center bg-white border shadow-xs rounded px-0.5 print:hidden",
                                isFlowMode ? "opacity-100" : "opacity-0 group-hover/item:opacity-100 hidden xl:flex"
                              )}>
                                <button 
                                  type="button"
                                  onClick={() => setMcqOptionLayout(sq.id, 1)}
                                  className={`px-1 py-0.5 text-[10px] leading-none hover:bg-muted rounded transition-colors ${columns === 1 ? "bg-muted font-bold text-primary" : "text-muted-foreground"}`}
                                  title="1 Option per row"
                                >
                                  1
                                </button>
                                <button 
                                  type="button"
                                  onClick={() => setMcqOptionLayout(sq.id, 2)}
                                  className={`px-1 py-0.5 text-[10px] leading-none hover:bg-muted border-l transition-colors ${columns === 2 ? "bg-muted font-bold text-primary" : "text-muted-foreground"}`}
                                  title="2 Options per row"
                                >
                                  2
                                </button>
                                <button 
                                  type="button"
                                  onClick={() => setMcqOptionLayout(sq.id, 4)}
                                  className={`px-1 py-0.5 text-[10px] leading-none hover:bg-muted border-l transition-colors ${columns === 4 ? "bg-muted font-bold text-primary" : "text-muted-foreground"}`}
                                  title="4 Options per row"
                                >
                                  4
                                </button>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Render Options with dot-type indicator aligned to question text start */}
                        {isMcqGroup && optionsList.length > 0 && (
                          <div
                            className="flex items-start gap-1.5 w-full mt-0"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                              lineHeight: questionStyle.lineHeight,
                            }}
                          >
                            {!isContentBasedGap && (
                              <span
                                className="font-bold shrink-0 min-w-[1.6em] invisible select-none pointer-events-none"
                                aria-hidden="true"
                              >
                                ({subLabel})
                              </span>
                            )}
                            <div
                              className={`flex-1 min-w-0 grid gap-x-2 gap-y-0 font-normal ${gridClass}`}
                              style={{
                                fontSize: questionStyle.fontSize,
                                fontFamily: questionStyle.fontFamily,
                                lineHeight: questionStyle.lineHeight,
                                fontWeight: "normal",
                              }}
                            >
                              {optionsList.map((opt: any, oIdx: number) => {
                                const rawOptText = typeof opt === "string" ? opt : opt.text || opt.label || "";
                                const optText = rawOptText
                                  .replace(/^(\([a-zA-Z0-9ivxIVX\u0980-\u09FF]+\)|[a-zA-Z0-9ivxIVX\u0980-\u09FF]+[\.\)])\s*/, "")
                                  .trim();

                                const romanNumerals = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii"];
                                const rawKey = typeof opt === "object" && opt?.key 
                                  ? (["j", "k", "l", "m"].includes(String(opt.key).toLowerCase()) ? romanNumerals[oIdx] : opt.key)
                                  : (romanNumerals[oIdx] || String(oIdx + 1));
                                const cleanKey = String(rawKey).replace(/^\(+|\)+$/g, "").replace(/\.$/, "").trim();

                                return (
                                  <div 
                                    key={oIdx} 
                                    className="flex items-baseline gap-1 w-full font-normal" 
                                    style={{
                                      fontSize: questionStyle.fontSize,
                                      fontFamily: questionStyle.fontFamily,
                                      fontWeight: "normal",
                                    }}
                                  >
                                    {renderOptionLabel(cleanKey)}
                                    <span className="flex-1 font-normal min-w-0" style={{ fontWeight: "normal" }}>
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

      {/* Alternative question renderer if any */}
      {!hideAlternatives && item.alternatives && item.alternatives.length > 0 && (
        <div data-seen-part="alternatives" className="mt-2 border-t border-dashed pt-2">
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

      {/* Add Alternative Modal */}
      <AddAlternativeModal
        open={showAddAlternative}
        onOpenChange={setShowAddAlternative}
        paperId={paperId || ""}
        primaryQuestionId={item.id}
        primaryQuestionContentId={data.id}
        primaryQuestionType={data.comprehensionType || "SEEN_COMPREHENSION_1"}
        subjectId={item.subjectId || distStatus?.subjectId || ""}
        primaryMarks={totalMarks}
        masterNumber={masterNum}
        distributionId={item.distributionId || data.distributionId || distStatus?.distributionId}
      />

      {/* Sub-Questions Selection / Configuration Dialog (Compact on Mobile) */}
      <Dialog open={subQuestionsModalOpen} onOpenChange={setSubQuestionsModalOpen}>
        <DialogContent className="max-w-[calc(100vw-1.5rem)] sm:max-w-xl max-h-[80vh] sm:max-h-[85vh] flex flex-col font-body p-3.5 sm:p-6 gap-2 sm:gap-4">
          <DialogHeader className="pb-1.5 sm:pb-2 border-b space-y-0 sm:space-y-1">
            <DialogTitle className="flex items-center gap-1.5 sm:gap-2 text-sm sm:text-base font-headline">
              <ListFilter className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary" />
              উপ-প্রশ্ন সিলেক্ট ও কাস্টমাইজ
            </DialogTitle>
          </DialogHeader>

          {/* Quick Group Select Pills */}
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
            {/* Sub-questions checklist by group */}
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
                      <span className="truncate flex-1"><RenderMath text={groupTitle} /></span>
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
                              prev.includes(sq.id)
                                ? prev.filter((id) => id !== sq.id)
                                : [...prev, sq.id]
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
                            <span className="font-bold text-primary mr-1">({label})</span>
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
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSubQuestionsModalOpen(false)}
                className="h-7 sm:h-8 text-xs px-2.5 sm:px-3 cursor-pointer"
              >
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
