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

interface UnseenComprehensionPickerCardProps {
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

export const UnseenComprehensionPickerCard: React.FC<UnseenComprehensionPickerCardProps> = ({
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
    const firstGroup = Math.min(...list.map((sq) => sq.groupNumber || 1));
    return Number.isFinite(firstGroup) ? firstGroup : null;
  });
  const [visibleCounts, setVisibleCounts] = useState<Record<number, number>>({});

  const DEFAULT_VISIBLE_ITEMS = 5;
  const SHOW_MORE_STEP = 10;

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

  const typeLabel = q.questionType?.nameEn || "Unseen Comprehension";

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
    if (first?.type === "INFORMATION_TRANSFER" || items.some((sq) => sq.type === "INFORMATION_TRANSFER")) {
      return "INFORMATION_TRANSFER";
    }
    if (first?.type === "SUMMARY" || items.some((sq) => sq.type === "SUMMARY")) return "SUMMARY";
    if (first?.type === "MCQ" || items.some((sq) => sq.type === "MCQ")) return "MCQ";
    if (first?.type === "TRUE_FALSE" || items.some((sq) => sq.type === "TRUE_FALSE")) return "TRUE_FALSE";
    if (first?.type === "MATCHING" || items.some((sq) => sq.type === "MATCHING")) return "MATCHING";
    if (first?.type === "FLOW_CHART" || items.some((sq) => sq.type === "FLOW_CHART")) return "FLOW_CHART";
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

  const getGroupTypeLabel = (items: any[], gNum: number): string => {
    const key = getGroupTypeKey(items);
    switch (key) {
      case "INFORMATION_TRANSFER":
        return "Info Transfer";
      case "SUMMARY":
        return "Summary";
      case "MCQ":
        return "MCQ";
      case "TRUE_FALSE":
        return "True/False";
      case "FILL_IN_THE_GAP":
        return "Fill in the Gap";
      case "SHORT_ANSWER":
        return "Short Answer";
      case "MATCHING":
        return "Matching";
      case "FLOW_CHART":
        return "Flow Chart";
      default:
        return `Group ${gNum}`;
    }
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

  const activeSelectedIds = useMemo(() => {
    if (!isSelected) return [];
    if (selectedSubQuestionIds.length === 0) return allSubIds;
    return selectedSubQuestionIds;
  }, [isSelected, selectedSubQuestionIds, allSubIds]);

  const isSubSelected = (subId: string) => activeSelectedIds.includes(subId);

  const selectedMarks = useMemo(() => {
    if (!isSelected) return 0;
    return questions
      .filter((sq) => activeSelectedIds.includes(sq.id))
      .reduce((sum, sq) => {
        const isSingleContentGap = isContentBasedFillInTheGap([sq]);
        const infoTable = sq.type === "INFORMATION_TRANSFER" ? parseInfoTransferTable(sq.options) : null;
        if (structuredRules) {
          const rule = structuredRules[normalizeComprehensionItemType(sq.type)];
          if (rule) {
            if (isSingleContentGap) {
              const blanks = countFillInTheGapBlanks(sq.question) || rule.count;
              return sum + blanks * rule.marksPerItem;
            }
            if (infoTable) {
              const blanks = countTableBlanks(infoTable) || rule.count;
              return sum + blanks * rule.marksPerItem;
            }
            return sum + rule.marksPerItem;
          }
        }
        return sum + (Number(sq.marks) || 1);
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
    } else if (onSelectGroup) {
      onSelectGroup(q.id, allSubIds, allSubIds);
    } else {
      onToggle(q.id);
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

    if (structuredRules) {
      const autoIds: string[] = [];
      let remainingMarks =
        distTargetMarks && distTargetMarks > 0 ? Number(distTargetMarks) : Infinity;

      for (const typeKey of Object.keys(structuredRules)) {
        if (remainingMarks <= 0) break;
        const rule = structuredRules[typeKey];
        if (!rule || rule.count <= 0 || rule.marksPerItem <= 0) continue;

        const matchingGroupNum = groupKeys.find(
          (gNum) => getGroupTypeKey(groupedQuestions[gNum] || []) === typeKey
        );
        if (matchingGroupNum === undefined) continue;

        const gItems = groupedQuestions[matchingGroupNum] || [];
        if (gItems.length === 1 && (typeKey === "INFORMATION_TRANSFER" || typeKey === "SUMMARY" || isContentBasedFillInTheGap(gItems))) {
          const neededMarks = rule.count * rule.marksPerItem;
          if (!Number.isFinite(remainingMarks) || remainingMarks + 0.001 >= neededMarks) {
            autoIds.push(gItems[0].id);
            if (Number.isFinite(remainingMarks)) remainingMarks -= neededMarks;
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
          if (Number.isFinite(remainingMarks)) remainingMarks -= picked.length * rule.marksPerItem;
        }
      }

      if (autoIds.length > 0) {
        onSetSubQuestions(id, autoIds);
        return;
      }
    }

    onToggle(id);
  };

  const activeGroupItems = activeGroup !== null ? groupedQuestions[activeGroup] || [] : [];
  const totalCardMarks =
    q.totalMarks ||
    questions.reduce((sum, sq) => sum + (Number(sq.marks) || 0), 0) ||
    15;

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
      marks={totalCardMarks}
      language="en"
      referenceTags={referenceTags}
      source={q.source}
      session={q.session}
      extraBadges={
        assignedSubIds.length > 0 ? (
          <Badge
            variant="outline"
            className="text-[10px] bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200"
          >
            {assignedSubIds.length} used in another question
          </Badge>
        ) : undefined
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
            <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
              <span className="font-semibold text-foreground/80 flex items-center gap-1 text-[11px]">
                <ListFilter className="w-3.5 h-3.5 text-primary" />
                Groups ({groupKeys.length}):
              </span>

              <div className="flex items-center gap-1.5 flex-wrap">
                {groupKeys.map((gNum) => {
                  const gItems = groupedQuestions[gNum] || [];
                  const gTypeLabel = getGroupTypeLabel(gItems, gNum);
                  const gSubIds = gItems.map((sq) => sq.id);
                  const selectedInGroup = isSelected
                    ? gSubIds.filter((id) => activeSelectedIds.includes(id)).length
                    : 0;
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
                            : "bg-muted/50 hover:bg-muted text-foreground/80 border-border"
                      )}
                    >
                      <Layers className="w-2.5 h-2.5" />
                      <span>
                        {gTypeLabel}
                        {gItems.length > 1
                          ? ` (${selectedInGroup > 0 ? `${selectedInGroup}/` : ""}${gItems.length})`
                          : ""}
                      </span>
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
                >
                  All ({questions.length})
                </button>
              </div>
            </div>

            {/* Active Tab Content */}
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

              const gTypeKey = getGroupTypeKey(gItems);
              const isInfoTransfer = gTypeKey === "INFORMATION_TRANSFER";
              const isSummary = gTypeKey === "SUMMARY";
              const isMcq = gTypeKey === "MCQ";
              const isContentGap = isContentBasedFillInTheGap(gItems);
              const isSinglePromptGroup = gItems.length === 1 && (isInfoTransfer || isSummary || isContentGap);

              const firstItem = gItems[0];
              const rawTitle =
                firstItem?.groupTitle ||
                (isInfoTransfer
                  ? "Complete the table below with information from the passage."
                  : isSummary
                    ? "Write a summary of the above passage in your own words."
                    : "Answer the following questions:");
              const cleanTitle = rawTitle.replace(/^\d+[\.\)\s]+/, "").trim();

              const activeGroupIdx = Math.max(0, groupKeys.indexOf(gNum));
              const activeRule = getGroupRule(gItems, activeGroupIdx);
              const groupTotalMarks = activeRule
                ? activeRule.count * activeRule.marksPerItem
                : gItems.reduce((sum, sq) => sum + (Number(sq.marks) || 1), 0);

              const quickPickPresets = Array.from(new Set([5, 7, 10]))
                .filter((n) => n > 0 && n < gItems.length)
                .sort((a, b) => a - b);
              const shuffleCount = selectedInGroup > 0 ? selectedInGroup : Math.min(5, gItems.length);
              const visibleCount = visibleCounts[gNum] ?? DEFAULT_VISIBLE_ITEMS;
              const visibleItems = gItems.slice(0, visibleCount);
              const remainingCount = gItems.length - visibleItems.length;

              return (
                <div className="flex flex-col gap-1.5 p-2 rounded-xl border border-border/70 bg-muted/20">
                  {/* Selection Header */}
                  <div
                    onClick={(e) => handleGroupSelect(e, gItems)}
                    className="flex items-center justify-between gap-2 p-1 rounded-md hover:bg-muted/50 transition-colors cursor-pointer select-none"
                    title="Select / deselect this group"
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

                    <span className="text-[10px] text-muted-foreground font-medium shrink-0">
                      {groupTotalMarks} marks
                    </span>
                  </div>

                  {/* Quick Pick & Shuffle Bar (only for multi-item groups) */}
                  {gItems.length > 1 && !isSinglePromptGroup && onSetSubQuestions && (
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

                  {/* Group Items Preview */}
                  <div className="space-y-1.5 pl-1">
                    {visibleItems.map((sq: any, sIdx: number) => {
                      const label = sq.itemLabel || String.fromCharCode(97 + sIdx);
                      const checked = isSubSelected(sq.id);
                      const isAssignedElsewhere = assignedSubIds.includes(sq.id);
                      const options = isMcq ? parseMcqOptions(sq.options) : [];
                      const infoTable = isInfoTransfer ? parseInfoTransferTable(sq.options) : null;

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
                            <div className="min-w-0 flex-1 space-y-1.5">
                              {/* Table preview for INFORMATION_TRANSFER */}
                              {infoTable ? (
                                <div className="w-full overflow-x-auto">
                                  <table className="w-full border-collapse border border-border text-[11px]">
                                    {infoTable.headers.length > 0 && (
                                      <thead>
                                        <tr className="bg-muted/50">
                                          {infoTable.headers.map((h, hIdx) => (
                                            <th
                                              key={hIdx}
                                              className="border border-border px-1.5 py-1 text-center font-semibold text-foreground"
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
                                              className="border border-border px-1.5 py-1 text-left text-foreground/90"
                                            >
                                              <RenderMath text={cell} />
                                            </td>
                                          ))}
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              ) : (
                                <div className="flex items-baseline gap-1.5 flex-wrap">
                                  {!isSinglePromptGroup && (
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
                              )}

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

                          {isAssignedElsewhere && (
                            <span className="text-[9px] bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 px-1 py-0.2 rounded font-medium shrink-0">
                              Used
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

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
