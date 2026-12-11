"use client";

import React, { useState, useMemo } from "react";
import { RenderMath } from "@workspace/ui/components/render-math";
import { PickerCardWrapper } from "./picker-card-wrapper";
import { Badge } from "@workspace/ui/components/badge";
import { ChevronDown, ChevronUp, CheckSquare, Square, Layers, ListFilter, Shuffle } from "lucide-react";
import { cn } from "@workspace/ui/lib/utils";
import {
  countFillInTheGapBlanks,
  isContentBasedFillInTheGap,
  normalizeComprehensionItemType,
  parseSeenComprehensionMarkDistribution,
} from "@workspace/utils";

interface SeenComprehensionPickerCardProps {
  question: any;
  index?: number;
  isSelected: boolean;
  selectedSubQuestionIds?: string[];
  onToggle: (id: string) => void;
  onToggleSubQuestion?: (passageId: string, subQuestionId: string, allSubIds: string[]) => void;
  onSelectGroup?: (passageId: string, groupSubIds: string[], allSubIds: string[]) => void;
  onSetSubQuestions?: (passageId: string, nextSubIds: string[]) => void;
  distMarkDistribution?: any;
  distTargetMarks?: number | null;
}

function parseDistributionGroupMarks(raw: any): number[] {
  if (raw === null || raw === undefined) return [];
  if (typeof raw === "number") return isNaN(raw) ? [] : [raw];
  if (Array.isArray(raw)) return raw.map(Number).filter((n) => !isNaN(n) && n > 0);
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      return parseDistributionGroupMarks(parsed);
    } catch {
      return trimmed
        .split(/[,+\/\s]+/)
        .map((p) => parseFloat(p))
        .filter((n) => !isNaN(n) && n > 0);
    }
  }
  if (typeof raw === "object") {
    return Object.values(raw)
      .map(Number)
      .filter((n) => !isNaN(n) && n > 0);
  }
  return [];
}

function parseMcqOptions(raw: any): Array<{ key: string; text: string }> {
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw || "[]") : raw;
    if (!Array.isArray(parsed)) return [];
    const roman = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii"];
    return parsed
      .map((opt, idx) =>
        typeof opt === "string"
          ? { key: roman[idx] || String(idx + 1), text: opt }
          : {
              key: String(opt?.key || roman[idx] || idx + 1),
              text: String(opt?.text ?? opt?.label ?? ""),
            }
      )
      .filter((opt) => opt.text.trim().length > 0);
  } catch {
    return [];
  }
}

export const SeenComprehensionPickerCard: React.FC<SeenComprehensionPickerCardProps> = ({
  question: q,
  index,
  isSelected,
  selectedSubQuestionIds = [],
  onToggle,
  onToggleSubQuestion,
  onSelectGroup,
  onSetSubQuestions,
  distMarkDistribution,
  distTargetMarks,
}) => {
  const [expandedPassage, setExpandedPassage] = useState(false);
  const [activeGroup, setActiveGroup] = useState<number | null>(() => {
    const list: any[] = Array.isArray(q.questions) ? q.questions : [];
    if (list.length === 0) return null;
    const mcqItem = list.find((sq) => sq.type === "MCQ");
    if (mcqItem) return mcqItem.groupNumber || 1;
    const firstGroup = Math.min(...list.map((sq) => sq.groupNumber || 1));
    return Number.isFinite(firstGroup) ? firstGroup : null;
  });
  const [visibleCounts, setVisibleCounts] = useState<Record<number, number>>({});

  const DEFAULT_VISIBLE_ITEMS = 5;
  const SHOW_MORE_STEP = 10;

  const subjectName =
    q.academicSubject?.nameEn ||
    q.subject?.nameEn ||
    q.academicSubject?.nameBn ||
    q.subject?.nameBn;

  const chapterName =
    q.academicChapter?.nameEn ||
    q.chapter?.nameEn ||
    q.academicChapter?.nameBn ||
    q.chapter?.nameBn;

  const referenceTags = Array.isArray(q.reference)
    ? q.reference
    : q.reference
      ? [q.reference]
      : [];

  const defaultTypeLabel =
    q.comprehensionType === "SEEN_COMPREHENSION_2"
      ? "Seen Comprehension 2"
      : "Seen Comprehension 1";

  const typeLabel = q.questionType?.nameEn || defaultTypeLabel;

  const questions: any[] = Array.isArray(q.questions) ? q.questions : [];
  const allSubIds = useMemo(() => questions.map((sq) => sq.id), [questions]);
  const assignedSubIds: string[] = Array.isArray(q.assignedSubQuestionIds)
    ? q.assignedSubQuestionIds
    : [];

  // Group sub-questions
  const groupedQuestions = useMemo(() => {
    return questions.reduce((acc: Record<number, any[]>, sq: any) => {
      const g = sq.groupNumber || 1;
      if (!acc[g]) acc[g] = [];
      acc[g].push(sq);
      return acc;
    }, {});
  }, [questions]);

  const groupKeys = Object.keys(groupedQuestions)
    .map(Number)
    .sort((a, b) => a - b);

  const structuredRules = useMemo(
    () => parseSeenComprehensionMarkDistribution(distMarkDistribution),
    [distMarkDistribution]
  );

  const distGroupMarks = useMemo(
    () => (structuredRules ? [] : parseDistributionGroupMarks(distMarkDistribution)),
    [distMarkDistribution, structuredRules]
  );

  const getGroupTypeKey = (items: any[]): string => {
    const first = items[0];
    if (first?.type === "MCQ" || items.some((sq) => sq.type === "MCQ")) return "MCQ";
    if (first?.type === "TRUE_FALSE" || items.some((sq) => sq.type === "TRUE_FALSE")) {
      return "TRUE_FALSE";
    }
    if (
      first?.type === "FILL_IN_THE_GAP" ||
      first?.type === "FILL_IN_THE_BLANKS" ||
      items.some((sq) => sq.type === "FILL_IN_THE_GAP" || sq.type === "FILL_IN_THE_BLANKS")
    ) {
      return "FILL_IN_THE_GAP";
    }
    if (first?.type === "SHORT_ANSWER" || items.some((sq) => sq.type === "SHORT_ANSWER")) {
      return "SHORT_ANSWER";
    }
    return normalizeComprehensionItemType(first?.type);
  };

  const getGroupRule = (items: any[], groupIdx: number): { count: number; marksPerItem: number } | null => {
    if (structuredRules) {
      const key = getGroupTypeKey(items);
      return structuredRules[key] ?? null;
    }
    if (distGroupMarks.length === 0 || distGroupMarks.length !== groupKeys.length) {
      return null;
    }
    const targetMark = distGroupMarks[groupIdx];
    if (!targetMark || targetMark <= 0 || items.length === 0) return null;
    const avgMark =
      items.reduce((sum, sq) => sum + (Number(sq.marks) || 1), 0) / items.length;
    if (avgMark <= 0) return null;
    const count = Math.round(targetMark / avgMark);
    return count > 0 ? { count: Math.min(count, items.length), marksPerItem: avgMark } : null;
  };

  const getSoftTargetCount = (items: any[], groupIdx: number): number | null => {
    const rule = getGroupRule(items, groupIdx);
    return rule ? Math.min(rule.count, items.length) : null;
  };

  const pickIdsFromGroup = (items: any[], count: number, random = false): string[] => {
    const unused = items.filter((sq) => !assignedSubIds.includes(sq.id));
    const used = items.filter((sq) => assignedSubIds.includes(sq.id));
    const shuffleArr = (arr: any[]) => {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    };
    const ordered = random
      ? [...shuffleArr(unused), ...shuffleArr(used)]
      : [...unused, ...used];
    return ordered.slice(0, Math.min(count, ordered.length)).map((sq) => sq.id);
  };

  const getGroupTypeLabel = (items: any[], gNum: number): string => {
    const first = items[0];
    if (first?.type === "MCQ" || items.some((sq) => sq.type === "MCQ")) return "MCQ";
    if (first?.type === "TRUE_FALSE" || items.some((sq) => sq.type === "TRUE_FALSE")) {
      return "True/False";
    }
    if (
      first?.type === "FILL_IN_THE_GAP" ||
      first?.type === "FILL_IN_THE_BLANKS" ||
      items.some((sq) => sq.type === "FILL_IN_THE_GAP" || sq.type === "FILL_IN_THE_BLANKS")
    ) {
      return "Fill in the Gap";
    }
    if (first?.type === "SHORT_ANSWER" || items.some((sq) => sq.type === "SHORT_ANSWER")) {
      return "Short Answer";
    }
    if (first?.type) {
      return String(first.type)
        .toLowerCase()
        .replace(/_/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
    }
    return `Group ${gNum}`;
  };

  // Active selected IDs for this card
  const activeSelectedIds = useMemo(() => {
    if (!isSelected) return [];
    if (selectedSubQuestionIds.length === 0) return allSubIds;
    return selectedSubQuestionIds;
  }, [isSelected, selectedSubQuestionIds, allSubIds]);

  const isSubSelected = (subId: string) => activeSelectedIds.includes(subId);

  // Calculate total marks of currently selected questions
  const selectedMarks = useMemo(() => {
    if (!isSelected) return 0;
    return questions
      .filter((sq) => activeSelectedIds.includes(sq.id))
      .reduce((sum, sq) => {
        const isSingleContentGap = isContentBasedFillInTheGap([sq]);
        if (structuredRules) {
          const rule = structuredRules[normalizeComprehensionItemType(sq.type)];
          if (rule) {
            if (isSingleContentGap) {
              const blanks = countFillInTheGapBlanks(sq.question) || rule.count;
              return sum + blanks * rule.marksPerItem;
            }
            return sum + rule.marksPerItem;
          }
        }
        return sum + (sq.marks || 1);
      }, 0);
  }, [isSelected, questions, activeSelectedIds, structuredRules]);

  const handleSubToggle = (e: React.MouseEvent, subId: string) => {
    e.stopPropagation();
    if (onToggleSubQuestion) {
      onToggleSubQuestion(q.id, subId, allSubIds);
    } else {
      onToggle(q.id);
    }
  };

  const handleGroupSelect = (e: React.MouseEvent, groupItems: any[]) => {
    e.stopPropagation();
    const groupSubIds = groupItems.map((sq) => sq.id);
    if (onSelectGroup) {
      onSelectGroup(q.id, groupSubIds, allSubIds);
    } else {
      onToggle(q.id);
    }
  };

  const handleSelectAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    const isAllSelected = isSelected && activeSelectedIds.length === allSubIds.length;
    if (isAllSelected) {
      onToggle(q.id);
    } else {
      if (onSelectGroup) {
        onSelectGroup(q.id, allSubIds, allSubIds);
      } else {
        onToggle(q.id);
      }
    }
  };

  const handleQuickPickGroup = (
    e: React.MouseEvent,
    groupItems: any[],
    count: number,
    random = false
  ) => {
    e.stopPropagation();
    if (!onSetSubQuestions) {
      handleGroupSelect(e, groupItems);
      return;
    }
    const groupSubIds = new Set(groupItems.map((sq) => sq.id));
    const otherSelected = activeSelectedIds.filter((id) => !groupSubIds.has(id));
    const chosen = count > 0 ? pickIdsFromGroup(groupItems, count, random) : [];
    onSetSubQuestions(q.id, [...otherSelected, ...chosen]);
  };

  const handleCardToggle = (id: string) => {
    if (isSelected || !onSetSubQuestions || questions.length === 0) {
      onToggle(id);
      return;
    }

    // Structured distribution rules: auto-pick by type, respecting paper's target mark cap (e.g. 17m -> 7 MCQ + 5 SA)
    if (structuredRules) {
      const autoIds: string[] = [];
      let remainingMarks =
        distTargetMarks && distTargetMarks > 0 ? Number(distTargetMarks) : Infinity;

      const ruleKeys = Object.keys(structuredRules);
      for (const typeKey of ruleKeys) {
        if (remainingMarks <= 0) break;
        const rule = structuredRules[typeKey];
        if (!rule || rule.count <= 0 || rule.marksPerItem <= 0) continue;

        const matchingGroupNum = groupKeys.find(
          (gNum) => getGroupTypeKey(groupedQuestions[gNum] || []) === typeKey
        );
        if (matchingGroupNum === undefined) continue;

        const gItems = groupedQuestions[matchingGroupNum] || [];
        if (isContentBasedFillInTheGap(gItems)) {
          const blanks = countFillInTheGapBlanks(gItems[0]?.question) || rule.count;
          const neededMarks = blanks * rule.marksPerItem;
          if (!Number.isFinite(remainingMarks) || remainingMarks + 0.001 >= neededMarks) {
            autoIds.push(gItems[0].id);
            if (Number.isFinite(remainingMarks)) {
              remainingMarks -= neededMarks;
            }
          }
          continue;
        }

        const maxByMarks = Number.isFinite(remainingMarks)
          ? Math.floor((remainingMarks + 0.001) / rule.marksPerItem)
          : rule.count;
        const pickCount = Math.min(rule.count, gItems.length, maxByMarks);

        if (pickCount > 0) {
          const picked = pickIdsFromGroup(gItems, pickCount, false);
          autoIds.push(...picked);
          if (Number.isFinite(remainingMarks)) {
            remainingMarks -= picked.length * rule.marksPerItem;
          }
        }
      }

      if (autoIds.length > 0) {
        onSetSubQuestions(id, autoIds);
        return;
      }
    }

    const isOversized =
      questions.length > 10 || groupKeys.some((g) => (groupedQuestions[g]?.length || 0) > 5);

    if (!isOversized) {
      onToggle(id);
      return;
    }

    // Legacy positional distribution fallback
    if (distGroupMarks.length > 0) {
      const autoIds: string[] = [];
      groupKeys.forEach((gNum, gIdx) => {
        const gItems = groupedQuestions[gNum] || [];
        const target = getSoftTargetCount(gItems, gIdx);
        if (target && target > 0) {
          autoIds.push(...pickIdsFromGroup(gItems, target, false));
        }
      });
      if (autoIds.length > 0) {
        onSetSubQuestions(id, autoIds);
        return;
      }
    }

    const targetGroup = activeGroup ?? groupKeys[0] ?? null;
    const targetItems = targetGroup !== null ? groupedQuestions[targetGroup] || [] : questions;
    const starterIds = pickIdsFromGroup(targetItems, Math.min(5, targetItems.length), false);
    onSetSubQuestions(id, starterIds);
  };

  const activeGroupItems = activeGroup !== null ? groupedQuestions[activeGroup] || [] : [];

  return (
    <PickerCardWrapper
      index={index}
      id={q.id}
      question={q}
      isAssigned={q.isAssigned}
      isSelected={isSelected}
      onToggle={handleCardToggle}
      chapterName={chapterName}
      typeLabel={typeLabel}
      difficulty={q.difficulty}
      marks={q.totalMarks || 15}
      language="en"
      referenceTags={referenceTags}
      source={q.source}
      session={q.session}
      extraBadges={
        <>
          {subjectName && (
            <span
              className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-white/[0.08] font-headline truncate max-w-[160px] sm:max-w-[220px]"
              title={subjectName}
            >
              {subjectName}
            </span>
          )}
          {assignedSubIds.length > 0 && (
            <Badge
              variant="outline"
              className="text-[10px] bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200"
            >
              {assignedSubIds.length} used in another question
            </Badge>
          )}
        </>
      }
      footerRight={
        isSelected && (
          <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
            <span>{activeSelectedIds.length} selected</span>
            {distTargetMarks && distTargetMarks > 0 ? (
              <span
                className={cn(
                  "font-semibold",
                  Math.abs(selectedMarks - distTargetMarks) < 0.01
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-amber-600 dark:text-amber-400"
                )}
              >
                ({selectedMarks} / {distTargetMarks} marks)
              </span>
            ) : (
              <span className="text-muted-foreground font-normal">({selectedMarks} marks)</span>
            )}
          </div>
        )
      }
    >
      <div className="flex flex-col gap-2.5 font-body">
        {q.title && (
          <div className="font-bold text-xs text-primary font-headline">
            <RenderMath text={q.title} />
          </div>
        )}

        {/* Reading Passage preview */}
        {q.passage && (
          <div className="text-xs bg-muted/30 p-2.5 rounded-lg border border-outline-variant/40 text-muted-foreground leading-relaxed relative">
            <div className={cn(!expandedPassage && "line-clamp-3")}>
              <RenderMath text={q.passage} />
            </div>
            {q.passage.length > 150 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setExpandedPassage((prev) => !prev);
                }}
                className="mt-1 text-[11px] text-primary hover:underline font-semibold flex items-center gap-0.5 cursor-pointer"
              >
                {expandedPassage ? "Show less" : "Read full passage"}
                {expandedPassage ? (
                  <ChevronUp className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
              </button>
            )}
          </div>
        )}

        {/* Sub-Questions Tab Bar & Active Tab Content */}
        {questions.length > 0 && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex flex-col gap-2 mt-1 border-t border-dashed border-outline-variant/60 pt-2.5"
          >
            {/* Required Distribution Breakdown Summary (when structured rules exist) */}
            {structuredRules && (
              <div className="flex items-center flex-wrap gap-1.5 text-[10px] bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200/60 dark:border-indigo-900/40 rounded-lg px-2 py-1">
                <span className="font-bold text-indigo-700 dark:text-indigo-300">Required:</span>
                {Object.entries(structuredRules).map(([typeKey, rule]) => {
                  const matchingItems = questions.filter(
                    (sq) => normalizeComprehensionItemType(sq.type) === typeKey
                  );
                  const isContentGap = isContentBasedFillInTheGap(matchingItems);
                  const rawSelectedCount = isSelected
                    ? matchingItems.filter((sq) => activeSelectedIds.includes(sq.id)).length
                    : 0;
                  const selectedCount = isContentGap
                    ? rawSelectedCount > 0
                      ? countFillInTheGapBlanks(matchingItems[0]?.question) || rule.count
                      : 0
                    : rawSelectedCount;
                  const typeName =
                    typeKey === "MCQ"
                      ? "MCQ"
                      : typeKey === "TRUE_FALSE"
                        ? "True/False"
                        : typeKey === "FILL_IN_THE_GAP"
                          ? "Fill in the Gap"
                          : typeKey === "SHORT_ANSWER"
                            ? "Short Answer"
                            : typeKey;
                  const totalMark = rule.count * rule.marksPerItem;
                  const isMet = selectedCount === rule.count;
                  const isOver = selectedCount > rule.count;

                  return (
                    <span
                      key={typeKey}
                      className={cn(
                        "px-1.5 py-0.5 rounded font-semibold border",
                        isMet
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35"
                          : isOver
                            ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35"
                            : "bg-background/80 text-foreground/80 border-border/70"
                      )}
                    >
                      {typeName}: {selectedCount}/{rule.count} ({rule.count}×{rule.marksPerItem}={totalMark}m)
                    </span>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
              <span className="font-semibold text-foreground/80 flex items-center gap-1 text-[11px]">
                <ListFilter className="w-3.5 h-3.5 text-primary" />
                Sub-questions ({questions.length}):
              </span>

              {/* Type Tabs (click to view/hide questions) + All Select */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {groupKeys.map((gNum, gIdx) => {
                  const gItems = groupedQuestions[gNum] || [];
                  const gTypeLabel = getGroupTypeLabel(gItems, gNum);
                  const gRule = getGroupRule(gItems, gIdx);
                  const isContentGapTab = isContentBasedFillInTheGap(gItems);
                  const gapBlanksCount = isContentGapTab
                    ? countFillInTheGapBlanks(gItems[0]?.question) || gItems.length
                    : gItems.length;
                  const isOptionalTab = Boolean(structuredRules && !gRule);
                  const gSubIds = gItems.map((sq) => sq.id);
                  const selectedInGroup = isSelected
                    ? gSubIds.filter((id) => activeSelectedIds.includes(id)).length
                    : 0;
                  const displaySelected = isContentGapTab
                    ? selectedInGroup > 0
                      ? gapBlanksCount
                      : 0
                    : selectedInGroup;
                  const isTabOpen = activeGroup === gNum;

                  return (
                    <button
                      key={gNum}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveGroup((prev) => (prev === gNum ? null : gNum));
                      }}
                      className={cn(
                        "px-2 py-0.5 rounded-md text-[10px] font-medium border transition-colors cursor-pointer flex items-center gap-1",
                        isTabOpen
                          ? "bg-primary text-white border-primary shadow-2xs"
                          : selectedInGroup > 0
                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/35 font-semibold hover:bg-emerald-500/15"
                            : isOptionalTab
                              ? "bg-muted/30 hover:bg-muted/60 text-muted-foreground border-border/60"
                              : "bg-muted/50 hover:bg-muted text-foreground/80 border-border"
                      )}
                      title={isTabOpen ? `Hide ${gTypeLabel}` : `View ${gTypeLabel}`}
                    >
                      <Layers className="w-2.5 h-2.5" />
                      <span>
                        {gTypeLabel} (
                        {gRule
                          ? `${displaySelected}/${gRule.count}`
                          : selectedInGroup > 0
                            ? `${displaySelected}/${gapBlanksCount}`
                            : isContentGapTab
                              ? `${gapBlanksCount} gaps`
                              : gItems.length}
                        )
                      </span>
                      {isOptionalTab && !isTabOpen && (
                        <span className="text-[9px] opacity-75">· opt</span>
                      )}
                      {isTabOpen ? (
                        <ChevronUp className="w-2.5 h-2.5" />
                      ) : (
                        <ChevronDown className="w-2.5 h-2.5 opacity-70" />
                      )}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={handleSelectAll}
                  className={cn(
                    "px-2 py-0.5 rounded-md text-[10px] font-medium border transition-colors cursor-pointer",
                    isSelected && activeSelectedIds.length === allSubIds.length
                      ? "bg-emerald-600 text-white border-emerald-600 shadow-2xs"
                      : "bg-muted/50 hover:bg-muted text-foreground/80 border-border"
                  )}
                  title="Select / deselect all questions"
                >
                  All ({questions.length})
                </button>
              </div>
            </div>

            {/* Active Tab Content (only rendered when a tab is clicked) */}
            {activeGroup !== null && activeGroupItems.length > 0 && (() => {
              const gNum = activeGroup;
              const gItems = activeGroupItems;
              const gSubIds = gItems.map((sq) => sq.id);
              const selectedInGroup = isSelected
                ? gSubIds.filter((id) => activeSelectedIds.includes(id)).length
                : 0;
              const isAllGSelected =
                isSelected && gSubIds.length > 0 && selectedInGroup === gSubIds.length;
              const isPartiallyGSelected =
                isSelected && !isAllGSelected && selectedInGroup > 0;

              const firstItem = gItems[0];
              const isMcq =
                firstItem?.type === "MCQ" || gItems.some((sq) => sq.type === "MCQ");
              const isTf =
                firstItem?.type === "TRUE_FALSE" ||
                gItems.some((sq) => sq.type === "TRUE_FALSE");
              const isFillInTheGap =
                firstItem?.type === "FILL_IN_THE_GAP" ||
                firstItem?.type === "FILL_IN_THE_BLANKS" ||
                gItems.some(
                  (sq) => sq.type === "FILL_IN_THE_GAP" || sq.type === "FILL_IN_THE_BLANKS"
                );

              let defaultTitle = "Answer the following questions:";
              if (isMcq) {
                defaultTitle = "Choose the correct answer from the following alternatives:";
              } else if (isTf) {
                defaultTitle =
                  "Write 'True' for correct statement and 'False' for incorrect statement.";
              } else if (isFillInTheGap) {
                defaultTitle = "Fill in the gaps with appropriate words from the text:";
              }

              let rawTitle = firstItem?.groupTitle || defaultTitle;
              if (
                isTf &&
                (!firstItem?.groupTitle ||
                  firstItem.groupTitle
                    .toLowerCase()
                    .includes("write whether the following statements are true or false"))
              ) {
                rawTitle =
                  "Write 'True' for correct statement and 'False' for incorrect statement.";
              }
              const cleanTitle = rawTitle.replace(/^\d+[\.\)\s]+/, "").trim();
              const isContentGap = isContentBasedFillInTheGap(gItems);
              const gapBlanks = isContentGap
                ? countFillInTheGapBlanks(gItems[0]?.question) || 1
                : gItems.length;
              const activeGroupIdx = Math.max(0, groupKeys.indexOf(gNum));
              const activeRule = getGroupRule(gItems, activeGroupIdx);
              const softTarget = activeRule
                ? isContentGap
                  ? activeRule.count
                  : Math.min(activeRule.count, gItems.length)
                : null;
              const groupTotalMarks = activeRule
                ? activeRule.count * activeRule.marksPerItem
                : gItems.reduce((sum, sq) => sum + (sq.marks || 1), 0);
              const quickPickPresets = Array.from(
                new Set([...(softTarget ? [softTarget] : []), 5, 7, 10])
              )
                .filter((n) => n > 0 && n < gItems.length)
                .sort((a, b) => a - b);
              const shuffleCount = selectedInGroup > 0 ? selectedInGroup : (softTarget ?? Math.min(5, gItems.length));
              const visibleCount = visibleCounts[gNum] ?? DEFAULT_VISIBLE_ITEMS;
              const visibleItems = gItems.slice(0, visibleCount);
              const remainingCount = gItems.length - visibleItems.length;

              return (
                <div className="flex flex-col gap-1.5 p-2 rounded-xl border border-border/70 bg-muted/20">
                  {/* Selection Header inside Tab Content */}
                  <div
                    onClick={(e) => handleGroupSelect(e, gItems)}
                    className="flex items-center justify-between gap-2 p-1 rounded-md hover:bg-muted/50 transition-colors cursor-pointer select-none"
                    title="Select / deselect all questions in this tab"
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <div className="shrink-0 text-primary">
                        {isAllGSelected ? (
                          <CheckSquare className="w-4 h-4 text-primary fill-primary/10" />
                        ) : isPartiallyGSelected ? (
                          <div className="w-4 h-4 rounded-[4px] border border-primary bg-primary/20 flex items-center justify-center">
                            <div className="w-2 h-2 bg-primary rounded-xs" />
                          </div>
                        ) : (
                          <Square className="w-4 h-4 text-muted-foreground/50" />
                        )}
                      </div>

                      <Badge
                        variant="secondary"
                        className={cn(
                          "text-[10px] px-1.5 py-0 font-bold shrink-0 transition-colors",
                          isAllGSelected
                            ? "bg-primary text-white"
                            : "bg-muted text-foreground/80 border-border"
                        )}
                      >
                        {getGroupTypeLabel(gItems, gNum)}
                      </Badge>

                      <span className="text-xs font-semibold text-foreground/90 truncate">
                        {cleanTitle}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {softTarget !== null && (
                        <span
                          className={cn(
                            "text-[9px] px-1.5 py-0.5 rounded font-semibold border",
                            selectedInGroup > softTarget
                              ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30"
                              : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25"
                          )}
                        >
                          Target: {softTarget}
                        </span>
                      )}
                      <span className="text-[10px] text-muted-foreground font-medium">
                        {isContentGap
                          ? `${gapBlanks} gaps · ${groupTotalMarks} marks`
                          : selectedInGroup > 0
                            ? `${selectedInGroup}/${gItems.length} selected · ${groupTotalMarks} marks`
                            : `${gItems.length} questions · ${groupTotalMarks} marks`}
                      </span>
                    </div>
                  </div>

                  {/* Class-agnostic Quick Pick & Shuffle Bar (hidden for single content-based gap passage) */}
                  {gItems.length > 0 && !isContentGap && onSetSubQuestions && (
                    <div className="flex items-center justify-between flex-wrap gap-1.5 px-1.5 py-1 rounded-lg bg-background/60 border border-border/50 text-[10px]">
                      <div className="flex items-center gap-1 flex-wrap">
                        <span className="text-muted-foreground font-medium mr-0.5">Quick pick:</span>
                        {quickPickPresets.map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={(e) => handleQuickPickGroup(e, gItems, n, false)}
                            className={cn(
                              "px-1.5 py-0.5 rounded border font-semibold transition-colors cursor-pointer",
                              selectedInGroup === n
                                ? "bg-primary text-white border-primary"
                                : "bg-muted/50 hover:bg-muted text-foreground/80 border-border"
                            )}
                          >
                            {n}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={(e) => handleQuickPickGroup(e, gItems, gItems.length, false)}
                          className={cn(
                            "px-1.5 py-0.5 rounded border font-semibold transition-colors cursor-pointer",
                            isAllGSelected
                              ? "bg-primary text-white border-primary"
                              : "bg-muted/50 hover:bg-muted text-foreground/80 border-border"
                          )}
                        >
                          All ({gItems.length})
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => handleQuickPickGroup(e, gItems, shuffleCount, true)}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-border bg-muted/50 hover:bg-muted text-foreground/85 font-semibold transition-colors cursor-pointer"
                          title={`Pick random ${shuffleCount} questions`}
                        >
                          <Shuffle className="w-2.5 h-2.5 text-primary" />
                          <span>Random {shuffleCount}</span>
                        </button>
                        {selectedInGroup > 0 && (
                          <button
                            type="button"
                            onClick={(e) => handleQuickPickGroup(e, gItems, 0, false)}
                            className="px-1.5 py-0.5 rounded border border-border/70 text-muted-foreground hover:text-destructive hover:border-destructive/40 font-medium transition-colors cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Individual Sub-Questions with Selection Checkboxes */}
                  <div className="space-y-1 pl-1">
                    {visibleItems.map((sq: any, sIdx: number) => {
                      const label = sq.itemLabel || String.fromCharCode(97 + sIdx);
                      const checked = isSubSelected(sq.id);
                      const isAssignedElsewhere = assignedSubIds.includes(sq.id);
                      const options = isMcq ? parseMcqOptions(sq.options) : [];

                      return (
                        <div
                          key={sq.id || sIdx}
                          onClick={(e) => handleSubToggle(e, sq.id)}
                          className={cn(
                            "flex items-start justify-between gap-2 p-1.5 rounded-lg border text-xs transition-colors cursor-pointer",
                            checked
                              ? "bg-primary/[0.04] border-primary/40 text-foreground"
                              : "bg-card/40 border-border/40 hover:bg-muted/30 text-muted-foreground"
                          )}
                        >
                          <div className="flex items-start gap-2 min-w-0 flex-1">
                            <div className="mt-0.5 shrink-0 text-primary">
                              {checked ? (
                                <CheckSquare className="w-3.5 h-3.5 text-primary fill-primary/10" />
                              ) : (
                                <Square className="w-3.5 h-3.5 text-muted-foreground/50" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-baseline gap-1.5 flex-wrap">
                                {!isContentGap && (
                                  <span className="font-bold text-primary shrink-0">({label})</span>
                                )}
                                <span
                                  className={cn(
                                    "text-foreground/90 font-medium",
                                    isContentGap && "leading-relaxed whitespace-pre-wrap text-justify"
                                  )}
                                >
                                  <RenderMath text={sq.question} />
                                </span>
                              </div>
                              {options.length > 0 && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-0.5 pl-1 text-[11px] text-muted-foreground">
                                  {options.map((opt, oIdx) => (
                                    <div key={oIdx} className="flex items-baseline gap-1">
                                      <span className="font-semibold text-foreground/75">
                                        ({opt.key})
                                      </span>
                                      <RenderMath text={opt.text} />
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {isAssignedElsewhere && (
                              <span className="text-[9px] bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 px-1 py-0.2 rounded font-medium">
                                Used
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Show More / Show Less Footer inside Tab Content */}
                  {gItems.length > DEFAULT_VISIBLE_ITEMS && (
                    <div className="flex items-center justify-center gap-3 pt-1.5 mt-0.5 border-t border-border/50">
                      {remainingCount > 0 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setVisibleCounts((prev) => ({
                              ...prev,
                              [gNum]: (prev[gNum] ?? DEFAULT_VISIBLE_ITEMS) + SHOW_MORE_STEP,
                            }));
                          }}
                          className="text-[11px] text-primary hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <span>
                            Show more ({Math.min(SHOW_MORE_STEP, remainingCount)} of {remainingCount} remaining)
                          </span>
                          <ChevronDown className="w-3 h-3" />
                        </button>
                      )}
                      {remainingCount > SHOW_MORE_STEP && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setVisibleCounts((prev) => ({
                              ...prev,
                              [gNum]: gItems.length,
                            }));
                          }}
                          className="text-[11px] text-muted-foreground hover:text-foreground hover:underline font-medium cursor-pointer"
                        >
                          Show all ({gItems.length})
                        </button>
                      )}
                      {visibleCount > DEFAULT_VISIBLE_ITEMS && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setVisibleCounts((prev) => ({
                              ...prev,
                              [gNum]: DEFAULT_VISIBLE_ITEMS,
                            }));
                          }}
                          className="text-[11px] text-muted-foreground hover:text-foreground hover:underline font-medium flex items-center gap-0.5 cursor-pointer"
                        >
                          <span>Show less</span>
                          <ChevronUp className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}
      </div>
    </PickerCardWrapper>
  );
};
