"use client";

import React, { useState, useMemo } from "react";
import { RenderMath } from "@workspace/ui/components/render-math";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { ArrowUpDown, Trash2, Check, Loader2 } from "lucide-react";
import {
  useRemoveAlternativeQuestion,
  useSwapAlternativeQuestion,
  useUpdateAlternativeQuestion,
  useQuestionPaperById,
} from "@/modules/question-paper/services/use-question-paper";
import { useBuilderStore } from "../../../store/use-builder-store";
import { toast } from "@workspace/ui/components/sonner";
import { RenderPartsOfSpeechContent } from "./parts-of-speech-block";
import { RenderPunctuationContent } from "./punctuation-block";
import { RenderRightFormOfVerbContent } from "./right-form-of-verb-block";
import { RenderChangingSentenceContent } from "./changing-sentence-block";
import { RenderTagQuestionContent } from "./tag-question-block";
import { RenderSuffixPrefixContent } from "./suffix-prefix-block";
import { RenderAppropriatePrepositionContent } from "./appropriate-preposition-block";
import { RenderConnectorContent } from "./connector-block";
import { RenderEmailContent } from "./email-block";
import { RenderFillInTheBlanksContent, RenderCluesTable } from "./fill-in-the-blanks-with-clues-block";
import { RenderSubstitutionTable } from "./substitution-table-block";
import { RenderDanBamMilkoronTable } from "./dan-bam-milkoron-block";
import { RenderRearrangeOptions } from "./rearrange-block";
import { formatShortCompositionPrompt } from "./short-composition-block";
import { isResourceEnglish } from "@workspace/utils";
import { cn } from "@workspace/ui/lib/utils";
import { useBuilderRenderMode } from "./mcq-option-label";

const toBengaliDigits = (num?: number | string | null): string => {
  if (num === null || num === undefined || num === "") return "";
  const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return num
    .toString()
    .split("")
    .map((digit) => (/\d/.test(digit) ? bengaliDigits[parseInt(digit)] : digit))
    .join("");
};

const findMatchingDistribution = (
  distributions: any[],
  questionTypeId?: string | null,
  nameMatcher?: (d: any) => boolean
) => {
  if (!distributions || distributions.length === 0) return undefined;
  if (questionTypeId) {
    return distributions.find((d: any) => d.questionTypeId === questionTypeId);
  }
  return nameMatcher ? distributions.find(nameMatcher) : undefined;
};

const formatAltLabel = (rawLabel?: string | null, fallback: string | null = null): string | null => {
  const trimmed = rawLabel?.trim();
  if (trimmed) {
    return trimmed.endsWith(":") || trimmed.endsWith("।") ? trimmed : `${trimmed}:`;
  }
  return fallback;
};

interface AlternativeQuestionRendererProps {
  paperId: string;
  parentQuestionId: string;
  alternatives: any[];
  settings?: any;
  masterNumber?: number;
  primaryMarks?: number | null;
}

export const AlternativeQuestionRenderer: React.FC<AlternativeQuestionRendererProps> = ({
  paperId,
  parentQuestionId,
  alternatives,
  settings,
  masterNumber,
  primaryMarks,
}) => {
  const { data: paper } = useQuestionPaperById(paperId || "");
  const { mutateAsync: removeAlternative, isPending: isRemoving } = useRemoveAlternativeQuestion();
  const { mutateAsync: swapAlternative, isPending: isSwapping } = useSwapAlternativeQuestion();
  const { mutateAsync: updateAlternative } = useUpdateAlternativeQuestion();

  const [editingLabelId, setEditingLabelId] = useState<string | null>(null);
  const [labelValue, setLabelValue] = useState("");

  const allDistributions = useMemo(() => {
    return paper?.subjects?.flatMap((s: any) => s.distributions || []) || [];
  }, [paper]);

  const storeSettings = useBuilderStore((state) => state.settings);
  const isPublished = useBuilderStore((state) => state.isPublished);
  const isFlowMode = useBuilderRenderMode() === "flow";

  if (!alternatives || alternatives.length === 0) return null;

  const activeSettings = settings || storeSettings;

  const questionStyle = {
    fontSize: activeSettings?.fontSize ? `${activeSettings.fontSize}pt` : undefined,
    fontFamily: activeSettings?.fontFamily,
    lineHeight: activeSettings?.lineHeight,
    fontWeight: activeSettings?.fontWeight || "normal",
  };

  const handleRemove = async (alternativeQuestionId: string) => {
    try {
      await removeAlternative({
        questionPaperId: paperId,
        alternativeQuestionId,
      });
      toast.success("বিকল্প প্রশ্ন ডিলিট করা হয়েছে");
    } catch (err: any) {
      toast.error(err?.message || "ডিলিট করা যায়নি");
    }
  };

  const handleSwap = async (alternativeQuestionId: string) => {
    try {
      await swapAlternative({
        questionPaperId: paperId,
        parentQuestionId,
        alternativeQuestionId,
      });
      toast.success("মূল প্রশ্ন ও বিকল্প প্রশ্নের স্থান পরিবর্তন করা হয়েছে");
    } catch (err: any) {
      toast.error(err?.message || "পরিবর্তন করতে ব্যর্থ হয়েছে");
    }
  };

  const handleSaveLabel = async (alternativeQuestionId: string) => {
    if (!labelValue.trim()) {
      setEditingLabelId(null);
      return;
    }
    try {
      await updateAlternative({
        questionPaperId: paperId,
        alternativeQuestionId,
        orLabel: labelValue.trim(),
      });
      setEditingLabelId(null);
    } catch (err: any) {
      toast.error(err?.message || "লেবেল আপডেট করতে ব্যর্থ হয়েছে");
    }
  };

  const renderNumberSpacer = () => (
    <span
      className="font-bold shrink-0 min-w-[1.8em] invisible select-none pointer-events-none"
      style={{
        fontSize: questionStyle.fontSize,
        fontFamily: questionStyle.fontFamily,
      }}
      aria-hidden="true"
    >
      {toBengaliDigits(masterNumber || 1)}।
    </span>
  );

  const renderSubQuestionLabel = (label: string) => {
    const cleanLabel = (label || "").replace(/^\(+|\)+$/g, "").trim();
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
    <div className="w-full flex flex-col mt-0">
      {alternatives.map((alt) => {
        const cq = alt.cq;
        const pbq = alt.pbq;
        const sa = alt.shortAnswer;
        const paragraph = alt.paragraph;
        const essence = alt.essence;
        const poemEssence = alt.poemEssence;
        const proseEssence = alt.proseEssence;
        const poem = alt.poem;
        const summary = alt.summary;
        const amplification = alt.thoughtExpansion;
        const letter = alt.letter;
        const application = alt.application;
        const email = alt.email;
        const newsReport = alt.newsReport;
        const essay = alt.essay;
        const partsOfSpeech = alt.partsOfSpeech;
        const punctuation = alt.punctuation;
        const rightFormOfVerb = alt.rightFormOfVerb;
        const changingSentence = alt.changingSentence;
        const tagQuestion = alt.tagQuestion;
        const suffixPrefix = alt.suffixPrefix;
        const appropriatePreposition = alt.appropriatePreposition;
        const connector = alt.connector;
        const fillInTheBlanksWithClues = alt.fillInTheBlanksWithClues;
        const fillInTheBlanksWithoutClues = alt.fillInTheBlanksWithoutClues;
        const substitutionTable = alt.substitutionTable;
        const shortComposition = alt.shortComposition;
        const cs = alt.cs;
        const mcq = alt.mcq;
        const descriptiveQuestion = alt.descriptiveQuestion;
        const shortQuestion = alt.shortQuestion;
        const numberInWords = alt.numberInWords;
        const wordMeaning = alt.wordMeaning;
        const makeSentences = alt.makeSentences;
        const oppositeWord = alt.oppositeWord;
        const synonym = alt.synonym;
        const sadhuToCholito = alt.sadhuToCholito;
        const podNirnoy = alt.podNirnoy;
        const verbTense = alt.verbTense;
        const shuddhoAshuddho = alt.shuddhoAshuddho;
        const danBamMilkoron = alt.danBamMilkoron;
        const rearrange = alt.rearrange;
        const mathQuestion = alt.mathQuestion;
        const grammarQuestion = alt.grammarQuestion;
        const seenComprehension = alt.seenComprehension || alt.unseenComprehension;

        return (
          <div key={alt.id} className="w-full flex flex-col group/alt relative">
            {/* ── OR DIVIDER ── */}
            <div className="py-0 my-0 flex items-center justify-center w-full relative">
              {editingLabelId === alt.id ? (
                <div className="flex items-center gap-1 z-10 print:hidden">
                  <Input
                    value={labelValue}
                    onChange={(e) => setLabelValue(e.target.value)}
                    className="h-5 w-16 text-xs text-center font-bold px-1 py-0"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSaveLabel(alt.id);
                      if (e.key === "Escape") setEditingLabelId(null);
                    }}
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleSaveLabel(alt.id)}
                    className="h-5 w-5 p-0 text-primary"
                  >
                    <Check className="w-3 h-3" />
                  </Button>
                </div>
              ) : (
                <div
                  onClick={() => {
                    setEditingLabelId(alt.id);
                    setLabelValue(alt.orLabel || "অথবা");
                  }}
                  className="font-bold text-center text-foreground cursor-pointer hover:text-primary transition-colors select-none leading-none py-0.5"
                  style={{
                    fontSize: questionStyle.fontSize,
                    fontFamily: questionStyle.fontFamily,
                  }}
                  title="লেবেল সম্পাদনা করতে ক্লিক করুন (যেমন: অথবা, বা, OR)"
                >
                  {alt.orLabel || "অথবা"}
                </div>
              )}
            </div>

            {/* ── ALTERNATIVE QUESTION CONTENT (EXACT BLOCK REPRESENTATION WITH NUMBER ALIGNMENT) ── */}
            <div className="relative rounded-lg hover:bg-muted/15 transition-colors py-0 w-full">
              {/* Hover actions */}
              {!isPublished && (
                <div
                  className={cn(
                    "transition-opacity bg-white border shadow-sm rounded-md overflow-hidden z-20 print:hidden text-[11px]",
                    isFlowMode
                      ? "flex w-fit ml-auto mb-1"
                      : "hidden xl:flex absolute top-0 right-1 opacity-0 group-hover/alt:opacity-100"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => handleSwap(alt.id)}
                    disabled={isSwapping}
                    className="px-2 py-0.5 hover:bg-primary/10 text-primary flex items-center gap-1 transition-colors border-r font-medium"
                    title="মূল প্রশ্ন ও বিকল্প প্রশ্ন অদলবদল করুন"
                  >
                    <ArrowUpDown className="w-3 h-3" />
                    মূল প্রশ্ন বানান
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(alt.id)}
                    disabled={isRemoving}
                    className="px-2 py-0.5 hover:bg-destructive/10 text-destructive flex items-center gap-1 transition-colors font-medium"
                    title="বিকল্প প্রশ্ন ডিলিট করুন"
                  >
                    {isRemoving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
                    ডিলিট
                  </button>
                </div>
              )}

              {/* 0.85 EXACT SHORT COMPOSITION BLOCK REPRESENTATION */}
              {shortComposition && (() => {
                const scDist = findMatchingDistribution(
                  allDistributions,
                  shortComposition.questionTypeId,
                  (d: any) => d.questionTypeName?.toLowerCase().includes("composition")
                );

                const rawLabel = scDist?.questionTypeLabel || shortComposition.questionType?.label;
                const formattedPrompt = formatShortCompositionPrompt(
                  rawLabel,
                  shortComposition.title || shortComposition.name || "",
                  shortComposition.wordLimit
                );

                return (
                  <div className="w-full flex flex-col">
                    <div className="flex justify-between items-start gap-2 w-full">
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {renderNumberSpacer()}
                        <div className="flex-1 w-full min-w-0">
                          <div
                            className="m-0 w-full whitespace-pre-wrap font-bold text-foreground"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                              lineHeight: questionStyle.lineHeight,
                              fontWeight: "bold",
                            }}
                          >
                            <RenderMath text={formattedPrompt} className="font-bold" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 0.9 EXACT ESSAY BLOCK REPRESENTATION */}
              {essay && (() => {
                const essayDist = findMatchingDistribution(
                  allDistributions,
                  essay.questionTypeId,
                  (d: any) =>
                    d.questionTypeName?.includes("রচনা") ||
                    d.questionTypeName?.includes("প্রবন্ধ") ||
                    d.questionTypeName?.toLowerCase().includes("essay")
                );

                const altRenderMethod = Number(
                  essayDist?.renderMethod ??
                  alt.distribution?.renderMethod ??
                  1
                );

                const rawTitle = essay.title || essay.name || "";
                const isEnglish = isResourceEnglish({
                  subjectName: essayDist?.subjectName || alt.distribution?.subjectName,
                  questionTypeLabel: essayDist?.questionTypeLabel || essay.questionType?.label,
                  content: rawTitle,
                });

                if (altRenderMethod === 1) {
                  const formatDirectEssayPrompt = (title: string, english: boolean) => {
                    if (!title || !title.trim()) return "";
                    const cleanTitle = title.trim();
                    if (english) {
                      if (/write\s+(an\s+)?essay/i.test(cleanTitle) || /composition/i.test(cleanTitle)) {
                        return cleanTitle;
                      }
                      const unquoted = cleanTitle.replace(/^['"‘’“]+|['"‘’”]+$/g, "").trim();
                      return `Write an essay on '${unquoted}'.`;
                    } else {
                      if (cleanTitle.includes("রচনা করো") || cleanTitle.includes("রচনা লেখ") || cleanTitle.includes("প্রবন্ধ রচনা")) {
                        return cleanTitle;
                      }
                      const unquoted = cleanTitle.replace(/^['"‘’“]+|['"‘’”]+$/g, "").trim();
                      return `’${unquoted}’ বিষয়ে একটি প্রবন্ধ রচনা করো।`;
                    }
                  };

                  const formattedText = formatDirectEssayPrompt(rawTitle, isEnglish);

                  return (
                    <div className="flex justify-between items-start gap-2 w-full">
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {renderNumberSpacer()}
                        <div className="flex-1 w-full min-w-0">
                          <div
                            className="m-0 w-full whitespace-pre-wrap font-bold text-foreground"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                              lineHeight: questionStyle.lineHeight,
                            }}
                          >
                            <RenderMath text={formattedText} />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

                const rawLabel = essayDist?.questionTypeLabel || essay.questionType?.label;
                const esLabel = formatAltLabel(
                  rawLabel,
                  isEnglish ? "Write an essay on the following:" : "প্রবন্ধ রচনা করো:"
                );

                return (
                  <div className="w-full flex flex-col">
                    {esLabel && (
                      <div className="flex justify-between items-start w-full mb-0.5">
                        <div
                          className="font-bold ml-[0px] flex items-baseline gap-2"
                          style={{
                            fontSize: questionStyle.fontSize,
                            fontFamily: questionStyle.fontFamily,
                          }}
                        >
                          {renderNumberSpacer()}
                          <span>{esLabel}</span>
                        </div>
                      </div>
                    )}
                    <div className="flex justify-between items-start gap-2 w-full">
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {renderNumberSpacer()}
                        {renderSubQuestionLabel(isEnglish ? "b" : "খ")}
                        <div className="flex-1 w-full min-w-0">
                          <div
                            className="m-0 w-full whitespace-pre-wrap font-bold text-foreground"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                              lineHeight: questionStyle.lineHeight,
                            }}
                          >
                            <RenderMath text={rawTitle} />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 1. EXACT PARAGRAPH BLOCK REPRESENTATION */}
              {paragraph && (() => {
                const paragraphDist = findMatchingDistribution(
                  allDistributions,
                  paragraph.questionTypeId,
                  (d: any) =>
                    (d.questionTypeName?.includes("অনুচ্ছেদ") && !d.questionTypeName?.includes("অনুচ্ছেদভিত্তিক")) ||
                    d.questionTypeName?.toLowerCase().includes("paragraph")
                );

                const altRenderMethod = Number(
                  paragraphDist?.renderMethod ??
                  alt.distribution?.renderMethod ??
                  1
                );

                const rawTitle = paragraph.name || paragraph.title || "";
                const isEnglish = isResourceEnglish({
                  subjectName: paragraphDist?.subjectName || alt.distribution?.subjectName,
                  questionTypeLabel: paragraphDist?.questionTypeLabel || paragraph.questionType?.label,
                  content: rawTitle,
                });

                if (altRenderMethod === 1) {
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

                  const formattedText = formatDirectParagraphPrompt(rawTitle, isEnglish);

                  return (
                    <div className="flex justify-between items-start gap-2 w-full">
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {renderNumberSpacer()}
                        <div className="flex-1 w-full min-w-0">
                          <div
                            className="m-0 w-full whitespace-pre-wrap font-bold text-foreground"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                              lineHeight: questionStyle.lineHeight,
                            }}
                          >
                            <RenderMath text={formattedText} />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

                const rawLabel = paragraphDist?.questionTypeLabel || paragraph.questionType?.label;
                const pLabel = formatAltLabel(
                  rawLabel,
                  isEnglish ? "Write a paragraph on the following:" : "অনুচ্ছেদ রচনা করো:"
                );

                return (
                  <div className="w-full flex flex-col">
                    {/* Header row: Keeps number spacer so label aligns with primary block */}
                    {pLabel && (
                      <div className="flex justify-between items-start w-full mb-0.5">
                        <div
                          className="font-bold ml-[0px] flex items-baseline gap-2"
                          style={{
                            fontSize: questionStyle.fontSize,
                            fontFamily: questionStyle.fontFamily,
                          }}
                        >
                          {renderNumberSpacer()}
                          <span>{pLabel}</span>
                        </div>
                      </div>
                    )}

                    {/* Body: aligned with renderNumberSpacer and subquestion label */}
                    <div className="flex justify-between items-start gap-2 w-full">
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {renderNumberSpacer()}
                        {renderSubQuestionLabel(isEnglish ? "b" : "খ")}
                        <div className="flex-1 w-full min-w-0">
                          <div
                            className="m-0 w-full whitespace-pre-wrap font-medium text-foreground"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                              lineHeight: questionStyle.lineHeight,
                            }}
                          >
                            <RenderMath text={rawTitle} />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 1.1 EXACT ESSENCE BLOCK REPRESENTATION */}
              {essence && (() => {
                const parentQ = paper?.questions?.find((q: any) => q.id === parentQuestionId);
                const essenceDist = findMatchingDistribution(
                  allDistributions,
                  essence.questionTypeId,
                  (d: any) =>
                    d.questionTypeName?.includes("সারমর্ম") ||
                    (d.questionTypeName?.toLowerCase().includes("essence") &&
                      !d.questionTypeName?.toLowerCase().includes("poem") &&
                      !d.questionTypeName?.toLowerCase().includes("prose"))
                );

                const altRenderMethod = Number(
                  essenceDist?.renderMethod ??
                  alt.distribution?.renderMethod ??
                  parentQ?.distribution?.renderMethod ??
                  1
                );

                const rawTitle = essence.title || essence.name || "";
                const isEnglish = isResourceEnglish({
                  subjectName: essenceDist?.subjectName || alt.distribution?.subjectName || parentQ?.distribution?.subjectName,
                  questionTypeLabel: essenceDist?.questionTypeLabel || essence.questionType?.label,
                  content: rawTitle,
                });

                if (altRenderMethod === 1) {
                  const formatDirectEssencePrompt = (title: string, english: boolean) => {
                    if (!title || !title.trim()) return "";
                    const cleanTitle = title.trim();
                    if (english) {
                      if (/write\s+(the\s+)?essence/i.test(cleanTitle) || /substance|gist/i.test(cleanTitle)) {
                        return cleanTitle;
                      }
                      const unquoted = cleanTitle.replace(/^['"‘’“]+|['"‘’”]+$/g, "").trim();
                      return `Write the essence of '${unquoted}'.`;
                    } else {
                      if (cleanTitle.includes("সারমর্ম লেখ") || cleanTitle.includes("সারমর্ম রচনা")) {
                        return cleanTitle;
                      }
                      const unquoted = cleanTitle.replace(/^['"‘’“]+|['"‘’”]+$/g, "").trim();
                      return `’${unquoted}’ — সারমর্ম লেখো।`;
                    }
                  };

                  const formattedText = formatDirectEssencePrompt(rawTitle, isEnglish);

                  return (
                    <div className="flex justify-between items-start gap-2 w-full">
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {renderNumberSpacer()}
                        <div className="flex-1 w-full min-w-0">
                          <div
                            className="m-0 w-full whitespace-pre-wrap font-bold text-foreground"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                              lineHeight: questionStyle.lineHeight,
                            }}
                          >
                            <RenderMath text={formattedText} />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

                const rawLabel = essenceDist?.questionTypeLabel || essence.questionType?.label;
                const eLabel = formatAltLabel(
                  rawLabel,
                  isEnglish ? "Write the essence of the following:" : "সারমর্ম লেখো:"
                );

                return (
                  <div className="w-full flex flex-col">
                    {/* Header row: Question label without global numbering and mark distribution */}
                    {eLabel && (
                      <div className="flex justify-between items-start w-full mb-0.5">
                        <div
                          className="font-bold ml-[0px] flex items-baseline gap-2"
                          style={{
                            fontSize: questionStyle.fontSize,
                            fontFamily: questionStyle.fontFamily,
                          }}
                        >
                          {renderNumberSpacer()}
                          <span>{eLabel}</span>
                        </div>
                      </div>
                    )}

                    {/* Question Content Row: Aligned with number spacer */}
                    <div className="flex justify-between items-start gap-2 w-full">
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {renderNumberSpacer()}
                        <div className="flex-1 w-full min-w-0">
                          <div
                            className="m-0 w-full whitespace-pre-wrap font-medium text-foreground"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                              lineHeight: questionStyle.lineHeight,
                            }}
                          >
                            <RenderMath text={rawTitle} />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 1.1.1 EXACT POEM BLOCK REPRESENTATION */}
              {poem && (() => {
                const poemDist = findMatchingDistribution(
                  allDistributions,
                  poem.questionTypeId,
                  (d: any) =>
                    !d.questionTypeName?.includes("মূলভাব") &&
                    (d.questionTypeName?.includes("কবিতা") ||
                      (d.questionTypeName?.toLowerCase().includes("poem") &&
                        !d.questionTypeName?.toLowerCase().includes("essence")))
                );

                const rawLabel = poemDist?.questionTypeLabel || poem.questionType?.label;
                const pLabel = formatAltLabel(rawLabel);

                return (
                  <div className="flex justify-between items-start gap-2 w-full">
                    <div className="flex gap-2 items-start flex-1 min-w-0">
                      {renderNumberSpacer()}
                      <div className="flex-1 w-full min-w-0">
                        <span
                          className="font-bold mr-1.5"
                          style={{
                            fontSize: questionStyle.fontSize,
                            fontFamily: questionStyle.fontFamily,
                          }}
                        >
                          {pLabel || `কবি ও কবিতার নামসহ '${poem.title || poem.name || ""}' কবিতাটি লেখো।`}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 1.2 EXACT SUMMARY BLOCK REPRESENTATION */}
              {summary && (() => {
                const parentQ = paper?.questions?.find((q: any) => q.id === parentQuestionId);
                const summaryDist = findMatchingDistribution(
                  allDistributions,
                  summary.questionTypeId,
                  (d: any) =>
                    d.questionTypeName?.includes("সারাংশ") ||
                    d.questionTypeName?.toLowerCase().includes("summary")
                );

                const altRenderMethod = Number(
                  summaryDist?.renderMethod ??
                  alt.distribution?.renderMethod ??
                  parentQ?.distribution?.renderMethod ??
                  1
                );

                const rawTitle = summary.title || summary.name || "";
                const isEnglish = isResourceEnglish({
                  subjectName: summaryDist?.subjectName || alt.distribution?.subjectName || parentQ?.distribution?.subjectName,
                  questionTypeLabel: summaryDist?.questionTypeLabel || summary.questionType?.label,
                  content: rawTitle,
                });

                if (altRenderMethod === 1) {
                  const formatDirectSummaryPrompt = (title: string, english: boolean) => {
                    if (!title || !title.trim()) return "";
                    const cleanTitle = title.trim();
                    if (english) {
                      if (/write\s+(a\s+)?summary/i.test(cleanTitle)) {
                        return cleanTitle;
                      }
                      const unquoted = cleanTitle.replace(/^['"‘’“]+|['"‘’”]+$/g, "").trim();
                      return `Write a summary of '${unquoted}'.`;
                    } else {
                      if (cleanTitle.includes("সারাংশ লেখ") || cleanTitle.includes("সারাংশ রচনা")) {
                        return cleanTitle;
                      }
                      const unquoted = cleanTitle.replace(/^['"‘’“]+|['"‘’”]+$/g, "").trim();
                      return `’${unquoted}’ — সারাংশ লেখো।`;
                    }
                  };

                  const formattedText = formatDirectSummaryPrompt(rawTitle, isEnglish);

                  return (
                    <div className="flex justify-between items-start gap-2 w-full">
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {renderNumberSpacer()}
                        <div className="flex-1 w-full min-w-0">
                          <div
                            className="m-0 w-full whitespace-pre-wrap font-bold text-foreground"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                              lineHeight: questionStyle.lineHeight,
                            }}
                          >
                            <RenderMath text={formattedText} />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

                const rawLabel = summaryDist?.questionTypeLabel || summary.questionType?.label;
                const sLabel = formatAltLabel(
                  rawLabel,
                  isEnglish ? "Write a summary of the following:" : "সারাংশ লেখো:"
                );

                return (
                  <div className="w-full flex flex-col">
                    {/* Header row: Question label without global numbering and mark distribution */}
                    {sLabel && (
                      <div className="flex justify-between items-start w-full mb-0.5">
                        <div
                          className="font-bold ml-[0px] flex items-baseline gap-2"
                          style={{
                            fontSize: questionStyle.fontSize,
                            fontFamily: questionStyle.fontFamily,
                          }}
                        >
                          {renderNumberSpacer()}
                          <span>{sLabel}</span>
                        </div>
                      </div>
                    )}

                    {/* Question Content Row: Aligned with number spacer */}
                    <div className="flex justify-between items-start gap-2 w-full">
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {renderNumberSpacer()}
                        <div className="flex-1 w-full min-w-0">
                          <div
                            className="m-0 w-full whitespace-pre-wrap font-medium text-foreground"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                              lineHeight: questionStyle.lineHeight,
                            }}
                          >
                            <RenderMath text={rawTitle} />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 1.3 EXACT POEM ESSENCE BLOCK REPRESENTATION */}
              {poemEssence && (() => {
                const poemDist = findMatchingDistribution(
                  allDistributions,
                  poemEssence.questionTypeId,
                  (d: any) =>
                    d.questionTypeName?.includes("কবিতার মূলভাব") ||
                    d.questionTypeName?.toLowerCase().includes("poem essence") ||
                    d.questionTypeName?.toLowerCase().includes("poem_essence")
                );

                const altRenderMethod = Number(
                  poemDist?.renderMethod ??
                  alt.distribution?.renderMethod ??
                  1
                );

                const hasStanza = Boolean(poemEssence.poemStanza && poemEssence.poemStanza.trim().length > 0);
                const poemTitle = poemEssence.title || poemEssence.name || "";

                const rawLabel = poemDist?.questionTypeLabel || poemEssence.questionType?.label || poemDist?.questionTypeName;
                const isEnglish = isResourceEnglish({
                  subjectName: poemDist?.subjectName || alt.distribution?.subjectName,
                  questionTypeLabel: rawLabel,
                  content: poemTitle || poemEssence.poemStanza || "",
                });

                const pLabel = formatAltLabel(
                  rawLabel,
                  isEnglish ? "Write the main theme of the poem:" : "কবিতার মূলভাব লেখো:"
                );

                const formatDirectPoemEssencePrompt = (title: string, english: boolean) => {
                  if (!title || !title.trim()) return "";
                  const cleanTitle = title.trim();
                  if (english) {
                    if (/write\s+(the\s+)?(main\s+theme|essence)/i.test(cleanTitle)) {
                      return cleanTitle;
                    }
                    const unquoted = cleanTitle.replace(/^['"‘’“]+|['"‘’”]+$/g, "").trim();
                    return `Write the main theme of the poem '${unquoted}'.`;
                  } else {
                    if (cleanTitle.includes("মূলভাব লেখ") || cleanTitle.includes("মূলভাব রচনা")) {
                      return cleanTitle;
                    }
                    const unquoted = cleanTitle.replace(/^['"‘’“]+|['"‘’”]+$/g, "").trim();
                    return `’${unquoted}’ কবিতার মূলভাব লেখো।`;
                  }
                };

                const directPrompt = formatDirectPoemEssencePrompt(poemTitle, isEnglish);

                return (
                  <div className="flex justify-between items-start gap-2 w-full">
                    <div className="flex gap-2 items-start flex-1 min-w-0">
                      {renderNumberSpacer()}
                      <div className="flex-1 w-full min-w-0">
                        {hasStanza ? (
                          <div className="w-full">
                            <span
                              className="font-bold mb-1 block"
                              style={{
                                fontSize: questionStyle.fontSize,
                                fontFamily: questionStyle.fontFamily,
                              }}
                            >
                              {pLabel}
                            </span>
                            <div
                              className="whitespace-pre-line text-foreground"
                              style={{
                                fontSize: questionStyle.fontSize,
                                fontFamily: questionStyle.fontFamily,
                                lineHeight: questionStyle.lineHeight,
                              }}
                            >
                              <RenderMath text={poemEssence.poemStanza || ""} />
                            </div>
                          </div>
                        ) : (
                          <div
                            className="font-bold text-foreground"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                            }}
                          >
                            <RenderMath text={altRenderMethod === 1 ? (directPrompt || pLabel) : (poemTitle || pLabel)} />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 1.4 EXACT PROSE ESSENCE BLOCK REPRESENTATION */}
              {proseEssence && (() => {
                const proseDist = findMatchingDistribution(
                  allDistributions,
                  proseEssence.questionTypeId,
                  (d: any) =>
                    d.questionTypeName?.includes("গদ্য") ||
                    d.questionTypeName?.toLowerCase().includes("prose essence") ||
                    d.questionTypeName?.toLowerCase().includes("prose_essence")
                );

                const altRenderMethod = Number(
                  proseDist?.renderMethod ??
                  alt.distribution?.renderMethod ??
                  1
                );

                const hasPassage = Boolean(proseEssence.prosePassage && proseEssence.prosePassage.trim().length > 0);
                const proseTitle = proseEssence.title || proseEssence.name || "";

                const rawLabel = proseDist?.questionTypeLabel || proseEssence.questionType?.label || proseDist?.questionTypeName;
                const isEnglish = isResourceEnglish({
                  subjectName: proseDist?.subjectName || alt.distribution?.subjectName,
                  questionTypeLabel: rawLabel,
                  content: proseTitle || proseEssence.prosePassage || "",
                });

                const pLabel = formatAltLabel(
                  rawLabel,
                  isEnglish ? "Write the main theme of the prose:" : "গদ্যাংশের মূলভাব লেখো:"
                );

                const formatDirectProseEssencePrompt = (title: string, english: boolean) => {
                  if (!title || !title.trim()) return "";
                  const cleanTitle = title.trim();
                  if (english) {
                    if (/write\s+(the\s+)?(main\s+theme|essence)/i.test(cleanTitle)) {
                      return cleanTitle;
                    }
                    const unquoted = cleanTitle.replace(/^['"‘’“]+|['"‘’”]+$/g, "").trim();
                    return `Write the main theme of the prose '${unquoted}'.`;
                  } else {
                    if (cleanTitle.includes("মূলভাব লেখ") || cleanTitle.includes("মূলভাব রচনা")) {
                      return cleanTitle;
                    }
                    const unquoted = cleanTitle.replace(/^['"‘’“]+|['"‘’”]+$/g, "").trim();
                    return `’${unquoted}’ গদ্যাংশের মূলভাব লেখো।`;
                  }
                };

                const directPrompt = formatDirectProseEssencePrompt(proseTitle, isEnglish);

                return (
                  <div className="flex justify-between items-start gap-2 w-full">
                    <div className="flex gap-2 items-start flex-1 min-w-0">
                      {renderNumberSpacer()}
                      <div className="flex-1 w-full min-w-0">
                        {hasPassage ? (
                          <div className="w-full">
                            <span
                              className="font-bold mb-1 block"
                              style={{
                                fontSize: questionStyle.fontSize,
                                fontFamily: questionStyle.fontFamily,
                              }}
                            >
                              {pLabel}
                            </span>
                            <div
                              className="whitespace-pre-line text-foreground text-justify"
                              style={{
                                fontSize: questionStyle.fontSize,
                                fontFamily: questionStyle.fontFamily,
                                lineHeight: questionStyle.lineHeight,
                                textAlign: "justify",
                              }}
                            >
                              <RenderMath text={proseEssence.prosePassage || ""} />
                            </div>
                          </div>
                        ) : (
                          <div
                            className="font-bold text-foreground"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                            }}
                          >
                            <RenderMath text={altRenderMethod === 1 ? (directPrompt || pLabel) : (proseTitle || pLabel)} />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* EXACT POD NIRNOY BLOCK REPRESENTATION */}
              {podNirnoy && (() => {
                const podDist = findMatchingDistribution(
                  allDistributions,
                  podNirnoy.questionTypeId,
                  (d: any) =>
                    d.questionTypeName?.includes("পদ নির্ণয়") ||
                    d.questionTypeName?.includes("পদ নির্ণয়") ||
                    d.questionTypeName?.toLowerCase().includes("pod nirnoy") ||
                    d.questionTypeName?.toLowerCase().includes("pod_nirnoy")
                );

                const rawLabel = podDist?.questionTypeLabel || podNirnoy.questionType?.label || podDist?.questionTypeName;
                const pLabel = formatAltLabel(rawLabel, "নিচের বাক্যগুলো থেকে পদ নির্ণয় করো:");

                const wordsList = Array.isArray(podNirnoy.words)
                  ? podNirnoy.words.filter(Boolean)
                  : typeof podNirnoy.words === "string" && podNirnoy.words.trim()
                  ? [podNirnoy.words.trim()]
                  : [];

                const hasContent = Boolean(podNirnoy.content && podNirnoy.content.trim().length > 0);

                return (
                  <div className="flex justify-between items-start gap-2 w-full">
                    <div className="flex gap-2 items-start flex-1 min-w-0">
                      {renderNumberSpacer()}
                      <div className="flex-1 w-full min-w-0">
                        <div className="w-full">
                          <span
                            className="font-bold mb-1 block"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                            }}
                          >
                            {pLabel}
                          </span>

                          {hasContent && (
                            <div
                              className="whitespace-pre-line text-foreground text-justify mb-1"
                              style={{
                                fontSize: questionStyle.fontSize,
                                fontFamily: questionStyle.fontFamily,
                                lineHeight: questionStyle.lineHeight,
                                textAlign: "justify",
                              }}
                            >
                              <RenderMath text={podNirnoy.content || ""} />
                            </div>
                          )}

                          {wordsList.length > 0 && (
                            <div className="flex flex-col gap-0.5 mt-1">
                              {wordsList.map((w: string, wIdx: number) => {
                                const cleanW = w.trim().replace(/^-+\s*|\s*-+$/g, "").trim();
                                return (
                                  <div
                                    key={wIdx}
                                    className="font-bold text-foreground whitespace-pre-wrap"
                                    style={{
                                      fontSize: questionStyle.fontSize,
                                      fontFamily: questionStyle.fontFamily,
                                      lineHeight: questionStyle.lineHeight,
                                    }}
                                  >
                                    {cleanW} -
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 2. EXACT LETTER BLOCK REPRESENTATION */}
              {letter && (() => {
                const letterDist = findMatchingDistribution(
                  allDistributions,
                  letter.questionTypeId,
                  (d: any) =>
                    d.questionTypeName?.includes("চিঠি") ||
                    (d.questionTypeName?.includes("পত্র") && !d.questionTypeName?.includes("আবেদনপত্র")) ||
                    d.questionTypeName?.toLowerCase().includes("letter")
                );

                const altRenderMethod = Number(
                  letterDist?.renderMethod ??
                  alt.distribution?.renderMethod ??
                  1
                );

                const rawTitle = letter.title || letter.name || "";
                const isEnglish = isResourceEnglish({
                  subjectName: letterDist?.subjectName || alt.distribution?.subjectName,
                  questionTypeLabel: letterDist?.questionTypeLabel || letter.questionType?.label,
                  content: rawTitle,
                });

                if (altRenderMethod === 1) {
                  const formatDirectLetterPrompt = (title: string, english: boolean) => {
                    if (!title || !title.trim()) return "";
                    const cleanTitle = title.trim();
                    if (english) {
                      if (/write\s+(a\s+)?letter/i.test(cleanTitle)) {
                        return cleanTitle;
                      }
                      const unquoted = cleanTitle.replace(/^['"‘’“]+|['"‘’”]+$/g, "").trim();
                      return `Write a letter on '${unquoted}'.`;
                    } else {
                      if (cleanTitle.includes("পত্র লেখ") || cleanTitle.includes("চিঠি লেখ") || cleanTitle.includes("চিঠি পাঠাও") || cleanTitle.includes("একটি পত্র")) {
                        return cleanTitle;
                      }
                      const unquoted = cleanTitle.replace(/^['"‘’“]+|['"‘’”]+$/g, "").trim();
                      return `’${unquoted}’ বিষয়ে একটি পত্র লেখো।`;
                    }
                  };

                  const formattedText = formatDirectLetterPrompt(rawTitle, isEnglish);

                  return (
                    <div className="flex justify-between items-start gap-2 w-full">
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {renderNumberSpacer()}
                        <div className="flex-1 w-full min-w-0">
                          <div
                            className="m-0 w-full whitespace-pre-wrap font-bold text-foreground"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                              lineHeight: questionStyle.lineHeight,
                            }}
                          >
                            <RenderMath text={formattedText} />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

                const rawLabel = letterDist?.questionTypeLabel || letter.questionType?.label;
                const lLabel = formatAltLabel(
                  rawLabel,
                  isEnglish ? "Write a letter on the following:" : "পত্র লেখো:"
                );

                return (
                  <div className="w-full flex flex-col">
                    {lLabel && (
                      <div className="flex justify-between items-start w-full mb-0.5">
                        <div
                          className="font-bold ml-[0px] flex items-baseline gap-2"
                          style={{
                            fontSize: questionStyle.fontSize,
                            fontFamily: questionStyle.fontFamily,
                          }}
                        >
                          {renderNumberSpacer()}
                          <span>{lLabel}</span>
                        </div>
                      </div>
                    )}
                    <div className="flex justify-between items-start gap-2 w-full">
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {renderNumberSpacer()}
                        {renderSubQuestionLabel(isEnglish ? "b" : "খ")}
                        <div className="flex-1 w-full min-w-0">
                          <div
                            className="m-0 w-full whitespace-pre-wrap font-medium text-foreground"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                              lineHeight: questionStyle.lineHeight,
                            }}
                          >
                            <RenderMath text={rawTitle} />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 3. EXACT APPLICATION BLOCK REPRESENTATION */}
              {application && (() => {
                const appDist = findMatchingDistribution(
                  allDistributions,
                  application.questionTypeId,
                  (d: any) =>
                    d.questionTypeName?.includes("দরখাস্ত") ||
                    d.questionTypeName?.includes("আবেদন") ||
                    d.questionTypeName?.toLowerCase().includes("application")
                );

                const altRenderMethod = Number(
                  appDist?.renderMethod ??
                  alt.distribution?.renderMethod ??
                  1
                );

                const rawTitle = application.title || application.name || "";
                const isEnglish = isResourceEnglish({
                  subjectName: appDist?.subjectName || alt.distribution?.subjectName || (paper as any)?.subject?.name,
                  questionTypeLabel: appDist?.questionTypeLabel || application.questionType?.label,
                  content: rawTitle,
                });

                if (altRenderMethod === 1) {
                  const formatDirectApplicationPrompt = (title: string, english: boolean) => {
                    if (!title || !title.trim()) return "";
                    const cleanTitle = title.trim();
                    if (english) {
                      if (/write\s+(an?\s+)?application/i.test(cleanTitle)) {
                        return cleanTitle;
                      }
                      const unquoted = cleanTitle.replace(/^['"‘’“]+|['"‘’”]+$/g, "").trim();
                      return `Write an application for '${unquoted}'.`;
                    } else {
                      if (cleanTitle.includes("দরখাস্ত লেখ") || cleanTitle.includes("আবেদনপত্র লেখ") || cleanTitle.includes("আবেদন করো") || cleanTitle.includes("একটি আবেদনপত্র") || cleanTitle.includes("দরখাস্ত রচনা")) {
                        return cleanTitle;
                      }
                      const unquoted = cleanTitle.replace(/^['"‘’“]+|['"‘’”]+$/g, "").trim();
                      return `’${unquoted}’ বিষয়ে একটি আবেদনপত্র লেখো।`;
                    }
                  };

                  const formattedText = formatDirectApplicationPrompt(rawTitle, isEnglish);

                  return (
                    <div className="flex justify-between items-start gap-2 w-full">
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {renderNumberSpacer()}
                        <div className="flex-1 w-full min-w-0">
                          <div
                            className="m-0 w-full whitespace-pre-wrap font-bold text-foreground"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                              lineHeight: questionStyle.lineHeight,
                            }}
                          >
                            <RenderMath text={formattedText} />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

                const rawLabel = appDist?.questionTypeLabel || application.questionType?.label;
                const aLabel = formatAltLabel(
                  rawLabel,
                  isEnglish ? "Write an application on the following:" : "আবেদনপত্র লেখো:"
                );

                return (
                  <div className="w-full flex flex-col">
                    {aLabel && (
                      <div className="flex justify-between items-start w-full mb-0.5">
                        <div
                          className="font-bold ml-[0px] flex items-baseline gap-2"
                          style={{
                            fontSize: questionStyle.fontSize,
                            fontFamily: questionStyle.fontFamily,
                          }}
                        >
                          {renderNumberSpacer()}
                          <span>{aLabel}</span>
                        </div>
                      </div>
                    )}
                    <div className="flex justify-between items-start gap-2 w-full">
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {renderNumberSpacer()}
                        {renderSubQuestionLabel(isEnglish ? "b" : "খ")}
                        <div className="flex-1 w-full min-w-0">
                          <div
                            className="m-0 w-full whitespace-pre-wrap font-medium text-foreground"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                              lineHeight: questionStyle.lineHeight,
                            }}
                          >
                            <RenderMath text={rawTitle} />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 3.1 EXACT NEWS REPORT BLOCK REPRESENTATION */}
              {newsReport && (() => {
                const newsDist = findMatchingDistribution(
                  allDistributions,
                  newsReport.questionTypeId,
                  (d: any) =>
                    d.questionTypeName?.includes("প্রতিবেদন") ||
                    d.questionTypeName?.toLowerCase().includes("report")
                );

                const altRenderMethod = Number(
                  newsDist?.renderMethod ??
                  alt.distribution?.renderMethod ??
                  1
                );

                const rawTitle = newsReport.title || newsReport.name || "";
                const isEnglish = isResourceEnglish({
                  subjectName: newsDist?.subjectName || alt.distribution?.subjectName,
                  questionTypeLabel: newsDist?.questionTypeLabel || newsReport.questionType?.label,
                  content: rawTitle,
                });

                if (altRenderMethod === 1) {
                  const formatDirectNewsReportPrompt = (title: string, english: boolean) => {
                    if (!title || !title.trim()) return "";
                    const cleanTitle = title.trim();
                    if (english) {
                      if (/write\s+(a\s+)?(news\s+)?report/i.test(cleanTitle)) {
                        return cleanTitle;
                      }
                      const unquoted = cleanTitle.replace(/^['"‘’“]+|['"‘’”]+$/g, "").trim();
                      return `Write a news report on '${unquoted}'.`;
                    } else {
                      if (cleanTitle.includes("প্রতিবেদন রচনা") || cleanTitle.includes("প্রতিবেদন লেখ") || cleanTitle.includes("সংবাদ প্রতিবেদন")) {
                        return cleanTitle;
                      }
                      const unquoted = cleanTitle.replace(/^['"‘’“]+|['"‘’”]+$/g, "").trim();
                      return `’${unquoted}’ বিষয়ে একটি সংবাদ প্রতিবেদন রচনা করো।`;
                    }
                  };

                  const formattedText = formatDirectNewsReportPrompt(rawTitle, isEnglish);

                  return (
                    <div className="flex justify-between items-start gap-2 w-full">
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {renderNumberSpacer()}
                        <div className="flex-1 w-full min-w-0">
                          <div
                            className="m-0 w-full whitespace-pre-wrap font-bold text-foreground"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                              lineHeight: questionStyle.lineHeight,
                            }}
                          >
                            <RenderMath text={formattedText} />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

                const rawLabel = newsDist?.questionTypeLabel || newsReport.questionType?.label;
                const nrLabel = formatAltLabel(
                  rawLabel,
                  isEnglish ? "Write a news report on the following:" : "সংবাদ প্রতিবেদন রচনা করো:"
                );

                return (
                  <div className="w-full flex flex-col">
                    {nrLabel && (
                      <div className="flex justify-between items-start w-full mb-0.5">
                        <div
                          className="font-bold ml-[0px] flex items-baseline gap-2"
                          style={{
                            fontSize: questionStyle.fontSize,
                            fontFamily: questionStyle.fontFamily,
                          }}
                        >
                          {renderNumberSpacer()}
                          <span>{nrLabel}</span>
                        </div>
                      </div>
                    )}
                    <div className="flex justify-between items-start gap-2 w-full">
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {renderNumberSpacer()}
                        {renderSubQuestionLabel(isEnglish ? "b" : "খ")}
                        <div className="flex-1 w-full min-w-0">
                          <div
                            className="m-0 w-full whitespace-pre-wrap font-medium text-foreground"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                              lineHeight: questionStyle.lineHeight,
                            }}
                          >
                            <RenderMath text={rawTitle} />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 4. EXACT AMPLIFICATION BLOCK REPRESENTATION */}
              {amplification && (() => {
                const ampDist = findMatchingDistribution(
                  allDistributions,
                  amplification.questionTypeId,
                  (d: any) =>
                    d.questionTypeName?.includes("ভাব-সম্প্রসারণ") ||
                    d.questionTypeName?.includes("ভাব সম্প্রসারণ") ||
                    d.questionTypeName?.toLowerCase().includes("thought expansion") ||
                    d.questionTypeName?.toLowerCase().includes("amplification")
                );

                const altRenderMethod = Number(
                  ampDist?.renderMethod ??
                  alt.distribution?.renderMethod ??
                  1
                );

                const rawTitle = amplification.title || amplification.name || "";
                const isEnglish = isResourceEnglish({
                  subjectName: ampDist?.subjectName || alt.distribution?.subjectName,
                  questionTypeLabel: ampDist?.questionTypeLabel || amplification.questionType?.label,
                  content: rawTitle,
                });

                if (altRenderMethod === 1) {
                  const formatDirectAmplificationPrompt = (title: string, english: boolean) => {
                    if (!title || !title.trim()) return "";
                    const cleanTitle = title.trim();
                    if (english) {
                      if (/expand\s+(the\s+idea)?/i.test(cleanTitle) || /amplify/i.test(cleanTitle)) {
                        return cleanTitle;
                      }
                      const unquoted = cleanTitle.replace(/^['"‘’“]+|['"‘’”]+$/g, "").trim();
                      return `Amplify the idea: '${unquoted}'.`;
                    } else {
                      if (cleanTitle.includes("ভাব-সম্প্রসারণ") || cleanTitle.includes("ভাব সম্প্রসারণ")) {
                        return cleanTitle;
                      }
                      const unquoted = cleanTitle.replace(/^['"‘’“]+|['"‘’”]+$/g, "").trim();
                      return `’${unquoted}’ ভাব-সম্প্রসারণ করো।`;
                    }
                  };

                  const formattedText = formatDirectAmplificationPrompt(rawTitle, isEnglish);

                  return (
                    <div className="flex justify-between items-start gap-2 w-full">
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {renderNumberSpacer()}
                        <div className="flex-1 w-full min-w-0">
                          <div
                            className="m-0 w-full whitespace-pre-wrap font-bold text-foreground"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                              lineHeight: questionStyle.lineHeight,
                            }}
                          >
                            <RenderMath text={formattedText} />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

                const rawLabel = ampDist?.questionTypeLabel || amplification.questionType?.label;
                const ampLabel = formatAltLabel(
                  rawLabel,
                  isEnglish ? "Amplify the following idea:" : "ভাব-সম্প্রসারণ করো:"
                );

                return (
                  <div className="w-full flex flex-col">
                    {ampLabel && (
                      <div className="flex justify-between items-start w-full mb-0.5">
                        <div
                          className="font-bold ml-[0px] flex items-baseline gap-1"
                          style={{
                            fontSize: questionStyle.fontSize,
                            fontFamily: questionStyle.fontFamily,
                          }}
                        >
                          {renderNumberSpacer()}
                          <span>{ampLabel}</span>
                        </div>
                      </div>
                    )}
                    <div className={`flex justify-between items-start gap-2 ${ampLabel ? "pl-4 mt-0.5" : "w-full"}`}>
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {!ampLabel && renderNumberSpacer()}
                        {renderSubQuestionLabel(isEnglish ? "b" : "খ")}
                        <div className="flex-1 w-full min-w-0">
                          <div
                            className="m-0 w-full whitespace-pre-wrap font-medium text-foreground"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                              lineHeight: questionStyle.lineHeight,
                            }}
                          >
                            <RenderMath text={rawTitle} />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 5. EXACT CQ BLOCK REPRESENTATION */}
              {cq && (() => {
                const cqDist = findMatchingDistribution(
                  allDistributions,
                  cq.questionTypeId,
                  (d: any) =>
                    d.questionTypeName?.includes("সৃজনশীল") ||
                    d.questionTypeName?.toLowerCase().includes("cq")
                );

                const rawLabel = cqDist?.questionTypeLabel || cq.questionType?.label;
                const cqLabel = formatAltLabel(rawLabel);

                const subQuestions = [
                  { id: "A", label: "ক", text: cq.questionA, marks: cq.markA || 1 },
                  { id: "B", label: "খ", text: cq.questionB, marks: cq.markB || 2 },
                  { id: "C", label: "গ", text: cq.questionC, marks: cq.markC || 3 },
                  { id: "D", label: "ঘ", text: cq.questionD, marks: cq.markD || 4 },
                ].filter((sq) => sq.text);

                return (
                  <div className="w-full flex flex-col">
                    {cqLabel && (
                      <div
                        className="font-bold ml-[0px] mb-0.5 flex items-baseline gap-1"
                        style={{
                          fontSize: questionStyle.fontSize,
                          fontFamily: questionStyle.fontFamily,
                        }}
                      >
                        {renderNumberSpacer()}
                        <span>{cqLabel}</span>
                      </div>
                    )}
                    <div className="flex gap-2 items-start w-full">
                      {!cqLabel && renderNumberSpacer()}
                      <div className="flex-1 w-full min-w-0">
                        {cq.context && (
                          <div
                            className="m-0 text-foreground whitespace-pre-wrap w-full mb-1 leading-relaxed"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                              lineHeight: questionStyle.lineHeight,
                            }}
                          >
                            <RenderMath text={cq.context} />
                          </div>
                        )}
                        {subQuestions.length > 0 && (
                          <div className="mt-1 space-y-0.5">
                            {subQuestions.map((sq, idx) => (
                              <div key={idx} className="flex gap-2 items-start w-full">
                                {renderSubQuestionLabel(sq.label)}
                                <div
                                  className="m-0 w-full flex-1 min-w-0"
                                  style={{
                                    fontSize: questionStyle.fontSize,
                                    fontFamily: questionStyle.fontFamily,
                                    lineHeight: questionStyle.lineHeight,
                                  }}
                                >
                                  <RenderMath text={sq.text} />
                                </div>
                                <span
                                  className="font-bold ml-2 shrink-0"
                                  style={{
                                    fontSize: questionStyle.fontSize,
                                    fontFamily: questionStyle.fontFamily,
                                  }}
                                >
                                  {toBengaliDigits(sq.marks)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 5.1 EXACT PBQ BLOCK REPRESENTATION */}
              {pbq && (() => {
                const pbqDist = findMatchingDistribution(
                  allDistributions,
                  pbq.questionTypeId,
                  (d: any) =>
                    d.questionTypeName?.includes("অনুচ্ছেদভিত্তিক") ||
                    d.questionTypeName?.toLowerCase().includes("pbq")
                );

                const rawLabel = pbqDist?.questionTypeLabel || pbq.questionType?.label;
                const pbqLabel = formatAltLabel(rawLabel);

                const getSubQuestionMark = (id: string, index: number, defaultMark: number) => {
                  if (pbq.marks && typeof pbq.marks === "object") {
                    const keyLower = id.toLowerCase();
                    if (pbq.marks[keyLower] !== undefined && !isNaN(Number(pbq.marks[keyLower]))) {
                      return Number(pbq.marks[keyLower]);
                    }
                    if (pbq.marks[id] !== undefined && !isNaN(Number(pbq.marks[id]))) {
                      return Number(pbq.marks[id]);
                    }
                  }
                  return defaultMark;
                };

                const subQuestions = [
                  { id: "A", label: "ক", text: pbq.questionA, marks: getSubQuestionMark("A", 0, 2) },
                  { id: "B", label: "খ", text: pbq.questionB, marks: getSubQuestionMark("B", 1, 2) },
                  { id: "C", label: "গ", text: pbq.questionC, marks: getSubQuestionMark("C", 2, 2) },
                  { id: "D", label: "ঘ", text: pbq.questionD, marks: getSubQuestionMark("D", 3, 2) },
                  { id: "E", label: "ঙ", text: pbq.questionE, marks: getSubQuestionMark("E", 4, 2) },
                ].filter((sq) => sq.text);

                return (
                  <div className="w-full flex flex-col">
                    {pbqLabel && (
                      <div
                        className="font-bold ml-[0px] mb-0.5 flex items-baseline gap-1"
                        style={{
                          fontSize: questionStyle.fontSize,
                          fontFamily: questionStyle.fontFamily,
                        }}
                      >
                        {renderNumberSpacer()}
                        <span>{pbqLabel}</span>
                      </div>
                    )}
                    <div className="flex gap-2 items-start w-full">
                      {!pbqLabel && renderNumberSpacer()}
                      <div className="flex-1 w-full min-w-0">
                        {pbq.context && (
                          <div
                            className="m-0 text-foreground whitespace-pre-wrap w-full mb-1 leading-relaxed"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                              lineHeight: questionStyle.lineHeight,
                            }}
                          >
                            <RenderMath text={pbq.context} />
                          </div>
                        )}
                        {subQuestions.length > 0 && (
                          <div className="mt-1 space-y-0.5">
                            {subQuestions.map((sq, idx) => (
                              <div key={idx} className="flex gap-2 items-start w-full">
                                {renderSubQuestionLabel(sq.label)}
                                <div
                                  className="m-0 w-full flex-1 min-w-0"
                                  style={{
                                    fontSize: questionStyle.fontSize,
                                    fontFamily: questionStyle.fontFamily,
                                    lineHeight: questionStyle.lineHeight,
                                  }}
                                >
                                  <RenderMath text={sq.text} />
                                </div>
                                <span
                                  className="font-bold ml-2 shrink-0"
                                  style={{
                                    fontSize: questionStyle.fontSize,
                                    fontFamily: questionStyle.fontFamily,
                                  }}
                                >
                                  {toBengaliDigits(sq.marks)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 5.2 EXACT SEEN COMPREHENSION BLOCK REPRESENTATION */}
              {seenComprehension && (() => {
                const questions: any[] = Array.isArray(seenComprehension.questions) ? seenComprehension.questions : [];
                const groupedQuestions = questions.reduce((acc: Record<number, any[]>, q: any) => {
                  const gNum = q.groupNumber || 1;
                  if (!acc[gNum]) acc[gNum] = [];
                  acc[gNum].push(q);
                  return acc;
                }, {});
                const groupKeys = Object.keys(groupedQuestions).map(Number).sort((a, b) => a - b);
                const baseNum = masterNumber || 1;
                const altGroupNumbers = groupKeys.map((_, idx) => baseNum + idx);
                const compLabel =
                  altGroupNumbers.length === 0
                    ? "Read the passage carefully and answer the questions following it."
                    : altGroupNumbers.length === 1
                    ? `Read the passage carefully and answer the question ${altGroupNumbers[0]}.`
                    : altGroupNumbers.length === 2
                    ? `Read the passage carefully and answer the questions ${altGroupNumbers[0]} and ${altGroupNumbers[1]}.`
                    : `Read the passage carefully and answer the questions ${altGroupNumbers.slice(0, -1).join(", ")} and ${altGroupNumbers[altGroupNumbers.length - 1]}.`;

                return (
                  <div className="w-full flex flex-col">
                    {compLabel && (
                      <div
                        className="font-bold ml-[0px] mb-0.5 flex items-baseline gap-1"
                        style={{
                          fontSize: questionStyle.fontSize,
                          fontFamily: questionStyle.fontFamily,
                        }}
                      >
                        {renderNumberSpacer()}
                        <span>{compLabel}</span>
                      </div>
                    )}
                    <div className="flex gap-2 items-start w-full">
                      {!compLabel && renderNumberSpacer()}
                      <div className="flex-1 w-full min-w-0">
                        {seenComprehension.passage && (
                          <div className="my-1.5">
                            <div
                              className="m-0 text-foreground whitespace-pre-wrap w-full mb-1 leading-relaxed text-justify"
                              style={{
                                fontSize: questionStyle.fontSize,
                                fontFamily: questionStyle.fontFamily,
                                lineHeight: questionStyle.lineHeight,
                              }}
                            >
                              <RenderMath text={seenComprehension.passage} />
                            </div>
                          </div>
                        )}

                        {groupKeys.length > 0 && (
                          <div className="flex flex-col gap-2.5 mt-1">
                            {groupKeys.map((gNum, gIdx) => {
                              const groupItems = groupedQuestions[gNum] || [];
                              const groupTitle = groupItems[0]?.groupTitle;
                              const assignedNum = baseNum + gIdx;
                              const cleanTitle = groupTitle ? groupTitle.replace(/^\d+[\.\)\s]+/, "").trim() : "";

                              return (
                                <div key={gNum} className="flex flex-col gap-1.5">
                                  {cleanTitle && (
                                    <div
                                      className="font-bold text-on-surface mt-1 flex items-start gap-2"
                                      style={{
                                        fontSize: questionStyle.fontSize,
                                        fontFamily: questionStyle.fontFamily,
                                      }}
                                    >
                                      <span className="shrink-0">{assignedNum}.</span>
                                      <span className="flex-1 text-justify"><RenderMath text={cleanTitle} /></span>
                                    </div>
                                  )}

                                  <div className="flex flex-col gap-1.5 pl-2">
                                    {groupItems.map((sq: any, sIdx: number) => {
                                      const subLabel = sq.itemLabel || String.fromCharCode(97 + sIdx);
                                      const rawOptions = typeof sq.options === "string" ? JSON.parse(sq.options || "[]") : sq.options || [];
                                      const optionsList = Array.isArray(rawOptions) ? rawOptions : [];

                                      return (
                                        <div key={sq.id || sIdx} className="flex flex-col gap-1">
                                          <div className="flex justify-between items-baseline gap-2">
                                            <div
                                              className="flex items-baseline gap-1.5 flex-1"
                                              style={{
                                                fontSize: questionStyle.fontSize,
                                                fontFamily: questionStyle.fontFamily,
                                                lineHeight: questionStyle.lineHeight,
                                              }}
                                            >
                                              <span className="font-bold shrink-0 min-w-[1.6em]">
                                                ({subLabel})
                                              </span>
                                              <span className="flex-1 font-body">
                                                <RenderMath text={sq.question} />
                                              </span>
                                            </div>

                                            {sq.marks !== undefined && sq.marks !== null && (
                                              <span
                                                className="text-muted-foreground font-semibold shrink-0"
                                                style={{
                                                  fontSize: questionStyle.fontSize,
                                                  fontFamily: questionStyle.fontFamily,
                                                }}
                                              >
                                                [{sq.marks}]
                                              </span>
                                            )}
                                          </div>

                                          {optionsList.length > 0 && (
                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 pl-6 text-xs text-on-surface-variant">
                                              {optionsList.map((opt: any, oIdx: number) => {
                                                const optText = typeof opt === "string" ? opt : opt.text || opt.label || "";
                                                const optKey = opt.key || String.fromCharCode(105 + oIdx);
                                                return (
                                                  <div key={oIdx} className="flex gap-1 items-baseline">
                                                    <span className="font-bold text-primary">({optKey})</span>
                                                    <span><RenderMath text={optText} /></span>
                                                  </div>
                                                );
                                              })}
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 6. EXACT SHORT ANSWER BLOCK REPRESENTATION */}
              {sa && (() => {
                const saDist = findMatchingDistribution(
                  allDistributions,
                  sa.questionTypeId,
                  (d: any) =>
                    d.questionTypeName?.includes("সংক্ষিপ্ত") ||
                    (d.questionTypeName?.toLowerCase().includes("short") &&
                      !d.questionTypeName?.toLowerCase().includes("composition"))
                );

                const rawLabel = saDist?.questionTypeLabel || sa.questionType?.label;
                const saLabel = formatAltLabel(rawLabel);

                return (
                  <div className="w-full flex flex-col">
                    {saLabel && (
                      <div className="flex justify-between items-start w-full mb-0.5">
                        <div
                          className="font-bold ml-[0px] flex items-baseline gap-1"
                          style={{
                            fontSize: questionStyle.fontSize,
                            fontFamily: questionStyle.fontFamily,
                          }}
                        >
                          {renderNumberSpacer()}
                          <span>{saLabel}</span>
                        </div>
                      </div>
                    )}
                    <div className={`flex justify-between items-start gap-2 ${saLabel ? "pl-4" : "w-full"}`}>
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {!saLabel && renderNumberSpacer()}
                        {saLabel && renderSubQuestionLabel("ক")}
                        <div className="flex-1 w-full min-w-0">
                          <div
                            className="m-0 w-full whitespace-pre-wrap font-medium text-foreground"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                              lineHeight: questionStyle.lineHeight,
                            }}
                          >
                            <RenderMath text={sa.question || ""} isMath={sa.isMath} />
                            {Array.isArray(sa.options) && sa.options.length > 0 && (
                              <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 mt-1 font-normal">
                                {sa.options.map((opt: string, i: number) => {
                                  const optLabels = ["(ক)", "(খ)", "(গ)", "(ঘ)", "(ঙ)", "(চ)"];
                                  return (
                                    <div key={i} className="flex gap-1.5 items-start text-xs">
                                      <span className="shrink-0 font-medium">{optLabels[i] || `(${i + 1})`}</span>
                                      <RenderMath text={opt} isMath={sa.isMath} />
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 6.5 EXACT PARTS OF SPEECH BLOCK REPRESENTATION */}
              {partsOfSpeech && (() => {
                const posDist = findMatchingDistribution(
                  allDistributions,
                  partsOfSpeech.questionTypeId,
                  (d: any) =>
                    d.questionTypeName?.toLowerCase().includes("parts of speech") ||
                    d.questionTypeName?.toLowerCase().includes("part of speech")
                );

                const rawLabel = posDist?.questionTypeLabel || partsOfSpeech.questionType?.label;
                const posLabel = formatAltLabel(rawLabel);

                return (
                  <div className="w-full flex flex-col">
                    {posLabel && (
                      <div className="flex justify-between items-start w-full mb-0.5">
                        <div
                          className="font-bold ml-[0px] flex items-baseline gap-2"
                          style={{
                            fontSize: questionStyle.fontSize,
                            fontFamily: questionStyle.fontFamily,
                          }}
                        >
                          {renderNumberSpacer()}
                          <span>{posLabel}</span>
                        </div>
                      </div>
                    )}
                    <div className="flex justify-between items-start gap-2 w-full">
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {renderNumberSpacer()}
                        {renderSubQuestionLabel("b")}
                        <div className="flex-1 w-full min-w-0">
                          <div
                            className="m-0 w-full whitespace-pre-wrap font-medium text-foreground leading-relaxed"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                              lineHeight: questionStyle.lineHeight,
                            }}
                          >
                            <RenderPartsOfSpeechContent text={partsOfSpeech.content || ""} />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 6.51 EXACT PUNCTUATION BLOCK REPRESENTATION */}
              {punctuation && (() => {
                const puncDist = findMatchingDistribution(
                  allDistributions,
                  punctuation.questionTypeId,
                  (d: any) =>
                    d.questionTypeName?.toLowerCase().includes("punctuation") ||
                    d.questionTypeName?.toLowerCase().includes("capitalization") ||
                    d.questionTypeName?.includes("বিরাম চিহ্ন") ||
                    d.questionTypeName?.includes("যতিচিহ্ন")
                );

                const rawLabel = puncDist?.questionTypeLabel || punctuation.questionType?.label;
                const puncLabel = formatAltLabel(rawLabel);
                const hasOptions = Array.isArray(punctuation.options) && punctuation.options.length > 0;
                const puncText = punctuation.content || punctuation.rawText || punctuation.prompt || "";

                return (
                  <div className="w-full flex flex-col">
                    {puncLabel && (
                      <div className="flex justify-between items-start w-full mb-0.5">
                        <div
                          className="font-bold ml-[0px] flex items-baseline gap-2"
                          style={{
                            fontSize: questionStyle.fontSize,
                            fontFamily: questionStyle.fontFamily,
                          }}
                        >
                          {renderNumberSpacer()}
                          <span>{puncLabel}</span>
                        </div>
                      </div>
                    )}
                    <div className="flex justify-between items-start gap-2 w-full">
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {renderNumberSpacer()}
                        {renderSubQuestionLabel("b")}
                        <div className="flex-1 w-full min-w-0">
                          {hasOptions && !puncText.trim() ? (
                            <div
                              className="flex flex-col gap-1.5 w-full font-medium text-foreground"
                              style={{
                                fontSize: questionStyle.fontSize,
                                fontFamily: questionStyle.fontFamily,
                                lineHeight: questionStyle.lineHeight,
                              }}
                            >
                              {punctuation.options.map((option: string, optIdx: number) => {
                                const match = option.match(/^\s*\(?([a-zA-Z0-9]+)\)[\s.:-]*(.*)$/);
                                const optLabel = match ? match[1] : (["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"][optIdx] || String(optIdx + 1));
                                const optText = match ? match[2] : option;

                                return (
                                  <div key={optIdx} className="flex gap-2 items-start w-full leading-relaxed">
                                    <span
                                      className="font-bold shrink-0 min-w-[1.6em]"
                                      style={{
                                        fontSize: questionStyle.fontSize,
                                        fontFamily: questionStyle.fontFamily,
                                      }}
                                    >
                                      ({optLabel})
                                    </span>
                                    <div className="flex-1 min-w-0">
                                      <RenderPunctuationContent text={optText || ""} />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <div
                              className="m-0 w-full whitespace-pre-wrap font-medium text-foreground leading-relaxed"
                              style={{
                                fontSize: questionStyle.fontSize,
                                fontFamily: questionStyle.fontFamily,
                                lineHeight: questionStyle.lineHeight,
                              }}
                            >
                              <RenderPunctuationContent text={puncText} />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 6.55 EXACT RIGHT FORM OF VERBS BLOCK REPRESENTATION */}
              {rightFormOfVerb && (() => {
                const rfvDist = findMatchingDistribution(
                  allDistributions,
                  rightFormOfVerb.questionTypeId,
                  (d: any) =>
                    d.questionTypeName?.toLowerCase().includes("right form") ||
                    d.questionTypeName?.toLowerCase().includes("verbs in brackets") ||
                    d.questionTypeName?.includes("ভার্ব")
                );

                const rawLabel = rfvDist?.questionTypeLabel || rightFormOfVerb.questionType?.label;
                const rfvLabel = formatAltLabel(rawLabel);

                return (
                  <div className="w-full flex flex-col">
                    {rfvLabel && (
                      <div className="flex justify-between items-start w-full mb-0.5">
                        <div
                          className="font-bold ml-[0px] flex items-baseline gap-2"
                          style={{
                            fontSize: questionStyle.fontSize,
                            fontFamily: questionStyle.fontFamily,
                          }}
                        >
                          {renderNumberSpacer()}
                          <span>{rfvLabel}</span>
                        </div>
                      </div>
                    )}
                    <div className="flex justify-between items-start gap-2 w-full">
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {renderNumberSpacer()}
                        {renderSubQuestionLabel("b")}
                        <div className="flex-1 w-full min-w-0 flex flex-col items-center">
                          {Array.isArray(rightFormOfVerb.words) && rightFormOfVerb.words.length > 0 && (
                            <RenderCluesTable clues={rightFormOfVerb.words} />
                          )}
                          <div
                            className="m-0 w-full whitespace-pre-wrap font-medium text-foreground leading-relaxed"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                              lineHeight: questionStyle.lineHeight,
                            }}
                          >
                            <RenderRightFormOfVerbContent text={rightFormOfVerb.content || ""} />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 6.6 EXACT FILL IN THE BLANKS WITH CLUES BLOCK REPRESENTATION */}
              {fillInTheBlanksWithClues && (() => {
                const fitbDist = findMatchingDistribution(
                  allDistributions,
                  fillInTheBlanksWithClues.questionTypeId,
                  (d: any) =>
                    !d.questionTypeName?.toLowerCase().includes("without") &&
                    !d.questionTypeName?.includes("ছাড়া") &&
                    !d.questionTypeName?.includes("ছাড়া") &&
                    (d.questionTypeName?.toLowerCase().includes("with clues") ||
                      d.questionTypeName?.includes("ক্লুসহ") ||
                      d.questionTypeName?.toLowerCase().includes("fill in the blanks"))
                );

                const rawLabel = fitbDist?.questionTypeLabel || fillInTheBlanksWithClues.questionType?.label;
                const fitbLabel = formatAltLabel(rawLabel);

                return (
                  <div className="w-full flex flex-col">
                    {fitbLabel && (
                      <div className="flex justify-between items-start w-full mb-0.5">
                        <div
                          className="font-bold ml-[0px] flex items-baseline gap-2"
                          style={{
                            fontSize: questionStyle.fontSize,
                            fontFamily: questionStyle.fontFamily,
                          }}
                        >
                          {renderNumberSpacer()}
                          <span>{fitbLabel}</span>
                        </div>
                      </div>
                    )}
                    <div className="flex justify-between items-start gap-2 w-full">
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {renderNumberSpacer()}
                        {renderSubQuestionLabel("b")}
                        <div className="flex-1 w-full min-w-0 flex flex-col items-center">
                          {fillInTheBlanksWithClues.clues && fillInTheBlanksWithClues.clues.length > 0 && (
                            <RenderCluesTable clues={fillInTheBlanksWithClues.clues} />
                          )}
                          <div
                            className="m-0 w-full whitespace-pre-wrap font-medium text-foreground leading-relaxed"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                              lineHeight: questionStyle.lineHeight,
                            }}
                          >
                            <RenderFillInTheBlanksContent text={fillInTheBlanksWithClues.content || ""} />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 6.6b EXACT FILL IN THE BLANKS WITHOUT CLUES BLOCK REPRESENTATION */}
              {fillInTheBlanksWithoutClues && (() => {
                const fitbDist = findMatchingDistribution(
                  allDistributions,
                  fillInTheBlanksWithoutClues.questionTypeId,
                  (d: any) =>
                    d.questionTypeName?.toLowerCase().includes("without clues") ||
                    d.questionTypeName?.toLowerCase().includes("without clue") ||
                    d.questionTypeName?.includes("ক্লু ছাড়া") ||
                    d.questionTypeName?.includes("ক্লু ছাড়া")
                );

                const rawLabel = fitbDist?.questionTypeLabel || fillInTheBlanksWithoutClues.questionType?.label;
                const fitbLabel = formatAltLabel(rawLabel);

                return (
                  <div className="w-full flex flex-col">
                    {fitbLabel && (
                      <div className="flex justify-between items-start w-full mb-0.5">
                        <div
                          className="font-bold ml-[0px] flex items-baseline gap-2"
                          style={{
                            fontSize: questionStyle.fontSize,
                            fontFamily: questionStyle.fontFamily,
                          }}
                        >
                          {renderNumberSpacer()}
                          <span>{fitbLabel}</span>
                        </div>
                      </div>
                    )}
                    <div className="flex justify-between items-start gap-2 w-full">
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {renderNumberSpacer()}
                        {renderSubQuestionLabel("b")}
                        <div className="flex-1 w-full min-w-0">
                          <div
                            className="m-0 w-full whitespace-pre-wrap font-medium text-foreground leading-relaxed"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                              lineHeight: questionStyle.lineHeight,
                            }}
                          >
                            <RenderFillInTheBlanksContent 
                              text={fillInTheBlanksWithoutClues.content || ""} 
                              isMath={Boolean(alt.contentSnapshot?.isMath ?? fillInTheBlanksWithoutClues.isMath)}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 6.7 EXACT SUBSTITUTION TABLE BLOCK REPRESENTATION */}
              {substitutionTable && (() => {
                const subTableDist = findMatchingDistribution(
                  allDistributions,
                  substitutionTable.questionTypeId,
                  (d: any) =>
                    d.questionTypeName?.toLowerCase().includes("substitution table") ||
                    d.questionTypeName?.includes("সাবস্টিটিউশন টেবিল")
                );

                const rawLabel = subTableDist?.questionTypeLabel || substitutionTable.questionType?.label;
                const subTableLabel = formatAltLabel(rawLabel);

                return (
                  <div className="w-full flex flex-col">
                    {subTableLabel && (
                      <div className="flex justify-between items-start w-full mb-0.5">
                        <div
                          className="font-bold ml-[0px] flex items-baseline gap-2"
                          style={{
                            fontSize: questionStyle.fontSize,
                            fontFamily: questionStyle.fontFamily,
                          }}
                        >
                          {renderNumberSpacer()}
                          <span>{subTableLabel}</span>
                        </div>
                      </div>
                    )}
                    <div className="flex justify-between items-start gap-2 w-full">
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {renderNumberSpacer()}
                        {renderSubQuestionLabel("b")}
                        <div className="flex-1 w-full min-w-0 flex flex-col items-center">
                          <RenderSubstitutionTable
                            columnA={substitutionTable.columnA || []}
                            columnB={substitutionTable.columnB || []}
                            columnC={substitutionTable.columnC || []}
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
                );
              })()}

              {/* 6.8 EXACT CHANGING SENTENCE BLOCK REPRESENTATION */}
              {changingSentence && (() => {
                const csDist = findMatchingDistribution(
                  allDistributions,
                  changingSentence.questionTypeId,
                  (d: any) =>
                    d.questionTypeName?.toLowerCase().includes("changing sentence") ||
                    d.questionTypeName?.includes("বাক্য পরিবর্তন")
                );

                const rawLabel = csDist?.questionTypeLabel || changingSentence.questionType?.label;
                const csLabel = formatAltLabel(rawLabel);

                const hasOptions = Array.isArray(changingSentence.options) && changingSentence.options.length > 0;

                return (
                  <div className="w-full flex flex-col">
                    {csLabel && (
                      <div className="flex justify-between items-start w-full mb-0.5">
                        <div
                          className="font-bold ml-[0px] flex items-baseline gap-2"
                          style={{
                            fontSize: questionStyle.fontSize,
                            fontFamily: questionStyle.fontFamily,
                          }}
                        >
                          {renderNumberSpacer()}
                          <span>{csLabel}</span>
                        </div>
                      </div>
                    )}
                    <div className="flex justify-between items-start gap-2 w-full">
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {renderNumberSpacer()}
                        {renderSubQuestionLabel("b")}
                        <div className="flex-1 w-full min-w-0">
                          {hasOptions ? (
                            <div
                              className="flex flex-col gap-1.5 w-full font-medium text-foreground"
                              style={{
                                fontSize: questionStyle.fontSize,
                                fontFamily: questionStyle.fontFamily,
                                lineHeight: questionStyle.lineHeight,
                              }}
                            >
                              {changingSentence.options.map((option: string, optIdx: number) => {
                                const match = option.match(/^\s*\(?([a-zA-Z0-9]+)\)[\s.:-]*(.*)$/);
                                const optLabel = match ? match[1] : (["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"][optIdx] || String(optIdx + 1));
                                const optText = match ? match[2] : option;

                                return (
                                  <div key={optIdx} className="flex gap-2 items-start w-full leading-relaxed">
                                    <span
                                      className="font-bold shrink-0 min-w-[1.6em]"
                                      style={{
                                        fontSize: questionStyle.fontSize,
                                        fontFamily: questionStyle.fontFamily,
                                      }}
                                    >
                                      ({optLabel})
                                    </span>
                                    <div className="flex-1 min-w-0">
                                      <RenderChangingSentenceContent text={optText || ""} />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <div
                              className="m-0 w-full whitespace-pre-wrap font-medium text-foreground leading-relaxed"
                              style={{
                                fontSize: questionStyle.fontSize,
                                fontFamily: questionStyle.fontFamily,
                                lineHeight: questionStyle.lineHeight,
                              }}
                            >
                              <RenderChangingSentenceContent text={changingSentence.content || ""} />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 6.85 EXACT TAG QUESTION BLOCK REPRESENTATION */}
              {tagQuestion && (() => {
                const tqDist = findMatchingDistribution(
                  allDistributions,
                  tagQuestion.questionTypeId,
                  (d: any) =>
                    d.questionTypeName?.toLowerCase().includes("tag question") ||
                    d.questionTypeName?.includes("ট্যাগ কোয়েশ্চন") ||
                    d.questionTypeName?.includes("ট্যাগ কোয়েশ্চন")
                );

                const rawLabel = tqDist?.questionTypeLabel || tagQuestion.questionType?.label;
                const tqLabel = formatAltLabel(rawLabel);

                const hasOptions = Array.isArray(tagQuestion.options) && tagQuestion.options.length > 0;

                return (
                  <div className="w-full flex flex-col">
                    {tqLabel && (
                      <div className="flex justify-between items-start w-full mb-0.5">
                        <div
                          className="font-bold ml-[0px] flex items-baseline gap-2"
                          style={{
                            fontSize: questionStyle.fontSize,
                            fontFamily: questionStyle.fontFamily,
                          }}
                        >
                          {renderNumberSpacer()}
                          <span>{tqLabel}</span>
                        </div>
                      </div>
                    )}
                    <div className="flex justify-between items-start gap-2 w-full">
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {renderNumberSpacer()}
                        {renderSubQuestionLabel("b")}
                        <div className="flex-1 w-full min-w-0">
                          {hasOptions ? (
                            <div
                              className="flex flex-col gap-1.5 w-full font-medium text-foreground"
                              style={{
                                fontSize: questionStyle.fontSize,
                                fontFamily: questionStyle.fontFamily,
                                lineHeight: questionStyle.lineHeight,
                              }}
                            >
                              {tagQuestion.options.map((option: string, optIdx: number) => {
                                const match = option.match(/^\s*\(?([a-zA-Z0-9]+)\)[\s.:-]*(.*)$/);
                                const optLabel = match ? match[1] : (["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"][optIdx] || String(optIdx + 1));
                                const optText = match ? match[2] : option;

                                return (
                                  <div key={optIdx} className="flex gap-2 items-start w-full leading-relaxed">
                                    <span
                                      className="font-bold shrink-0 min-w-[1.6em]"
                                      style={{
                                        fontSize: questionStyle.fontSize,
                                        fontFamily: questionStyle.fontFamily,
                                      }}
                                    >
                                      ({optLabel})
                                    </span>
                                    <div className="flex-1 min-w-0">
                                      <RenderTagQuestionContent text={optText || ""} />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <div
                              className="m-0 w-full whitespace-pre-wrap font-medium text-foreground leading-relaxed"
                              style={{
                                fontSize: questionStyle.fontSize,
                                fontFamily: questionStyle.fontFamily,
                                lineHeight: questionStyle.lineHeight,
                              }}
                            >
                              <RenderTagQuestionContent text={tagQuestion.content || ""} />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 6.86 EXACT SUFFIX PREFIX BLOCK REPRESENTATION */}
              {suffixPrefix && (() => {
                const spDist = findMatchingDistribution(
                  allDistributions,
                  suffixPrefix.questionTypeId,
                  (d: any) =>
                    d.questionTypeName?.toLowerCase().includes("suffix") ||
                    d.questionTypeName?.toLowerCase().includes("prefix") ||
                    d.questionTypeName?.includes("সাফিক্স") ||
                    d.questionTypeName?.includes("প্রিফিক্স")
                );

                const rawLabel = spDist?.questionTypeLabel || suffixPrefix.questionType?.label;
                const spLabel = formatAltLabel(rawLabel);

                const hasOptions = Array.isArray(suffixPrefix.options) && suffixPrefix.options.length > 0;

                return (
                  <div className="w-full flex flex-col">
                    {spLabel && (
                      <div className="flex justify-between items-start w-full mb-0.5">
                        <div
                          className="font-bold ml-[0px] flex items-baseline gap-2"
                          style={{
                            fontSize: questionStyle.fontSize,
                            fontFamily: questionStyle.fontFamily,
                          }}
                        >
                          {renderNumberSpacer()}
                          <span>{spLabel}</span>
                        </div>
                      </div>
                    )}
                    <div className="flex justify-between items-start gap-2 w-full">
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {renderNumberSpacer()}
                        {renderSubQuestionLabel("b")}
                        <div className="flex-1 w-full min-w-0">
                          {hasOptions ? (
                            <div
                              className="flex flex-col gap-1.5 w-full font-medium text-foreground"
                              style={{
                                fontSize: questionStyle.fontSize,
                                fontFamily: questionStyle.fontFamily,
                                lineHeight: questionStyle.lineHeight,
                              }}
                            >
                              {suffixPrefix.options.map((option: string, optIdx: number) => {
                                const match = option.match(/^\s*\(?([a-zA-Z0-9]+)\)[\s.:-]*(.*)$/);
                                const optLabel = match ? match[1] : (["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"][optIdx] || String(optIdx + 1));
                                const optText = match ? match[2] : option;

                                return (
                                  <div key={optIdx} className="flex gap-2 items-start w-full leading-relaxed">
                                    <span
                                      className="font-bold shrink-0 min-w-[1.6em]"
                                      style={{
                                        fontSize: questionStyle.fontSize,
                                        fontFamily: questionStyle.fontFamily,
                                      }}
                                    >
                                      ({optLabel})
                                    </span>
                                    <div className="flex-1 min-w-0">
                                      <RenderSuffixPrefixContent text={optText || ""} />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <div
                              className="m-0 w-full whitespace-pre-wrap font-medium text-foreground leading-relaxed"
                              style={{
                                fontSize: questionStyle.fontSize,
                                fontFamily: questionStyle.fontFamily,
                                lineHeight: questionStyle.lineHeight,
                              }}
                            >
                              <RenderSuffixPrefixContent text={suffixPrefix.content || ""} />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 6.87 EXACT APPROPRIATE PREPOSITION BLOCK REPRESENTATION */}
              {appropriatePreposition && (() => {
                const apDist = findMatchingDistribution(
                  allDistributions,
                  appropriatePreposition.questionTypeId,
                  (d: any) =>
                    d.questionTypeName?.toLowerCase().includes("preposition") ||
                    d.questionTypeName?.includes("প্রিপজিশন")
                );

                const rawLabel = apDist?.questionTypeLabel || appropriatePreposition.questionType?.label;
                const apLabel = formatAltLabel(rawLabel);

                const hasOptions = Array.isArray(appropriatePreposition.options) && appropriatePreposition.options.length > 0;

                return (
                  <div className="w-full flex flex-col">
                    {apLabel && (
                      <div className="flex justify-between items-start w-full mb-0.5">
                        <div
                          className="font-bold ml-[0px] flex items-baseline gap-2"
                          style={{
                            fontSize: questionStyle.fontSize,
                            fontFamily: questionStyle.fontFamily,
                          }}
                        >
                          {renderNumberSpacer()}
                          <span>{apLabel}</span>
                        </div>
                      </div>
                    )}
                    <div className="flex justify-between items-start gap-2 w-full">
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {renderNumberSpacer()}
                        {renderSubQuestionLabel("b")}
                        <div className="flex-1 w-full min-w-0">
                          {hasOptions ? (
                            <div
                              className="flex flex-col gap-1.5 w-full font-medium text-foreground"
                              style={{
                                fontSize: questionStyle.fontSize,
                                fontFamily: questionStyle.fontFamily,
                                lineHeight: questionStyle.lineHeight,
                              }}
                            >
                              {appropriatePreposition.options.map((option: string, optIdx: number) => {
                                const match = option.match(/^\s*\(?([a-zA-Z0-9]+)\)[\s.:-]*(.*)$/);
                                const optLabel = match ? match[1] : (["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"][optIdx] || String(optIdx + 1));
                                const optText = match ? match[2] : option;

                                return (
                                  <div key={optIdx} className="flex gap-2 items-start w-full leading-relaxed">
                                    <span
                                      className="font-bold shrink-0 min-w-[1.6em]"
                                      style={{
                                        fontSize: questionStyle.fontSize,
                                        fontFamily: questionStyle.fontFamily,
                                      }}
                                    >
                                      ({optLabel})
                                    </span>
                                    <div className="flex-1 min-w-0">
                                      <RenderAppropriatePrepositionContent text={optText || ""} />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <div
                              className="m-0 w-full whitespace-pre-wrap font-medium text-foreground leading-relaxed"
                              style={{
                                fontSize: questionStyle.fontSize,
                                fontFamily: questionStyle.fontFamily,
                                lineHeight: questionStyle.lineHeight,
                              }}
                            >
                              <RenderAppropriatePrepositionContent text={appropriatePreposition.content || ""} />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 6.88 EXACT CONNECTOR BLOCK REPRESENTATION */}
              {connector && (() => {
                const connDist = findMatchingDistribution(
                  allDistributions,
                  connector.questionTypeId,
                  (d: any) =>
                    d.questionTypeName?.toLowerCase().includes("connector") ||
                    d.questionTypeName?.includes("কানেক্টর") ||
                    d.questionTypeName?.includes("বাক্য সংযোজক")
                );

                const rawLabel = connDist?.questionTypeLabel || connector.questionType?.label;
                const connLabel = formatAltLabel(rawLabel);

                const hasOptions = Array.isArray(connector.options) && connector.options.length > 0;

                return (
                  <div className="w-full flex flex-col">
                    {connLabel && (
                      <div className="flex justify-between items-start w-full mb-0.5">
                        <div
                          className="font-bold ml-[0px] flex items-baseline gap-2"
                          style={{
                            fontSize: questionStyle.fontSize,
                            fontFamily: questionStyle.fontFamily,
                          }}
                        >
                          {renderNumberSpacer()}
                          <span>{connLabel}</span>
                        </div>
                      </div>
                    )}
                    <div className="flex justify-between items-start gap-2 w-full">
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {renderNumberSpacer()}
                        {renderSubQuestionLabel("b")}
                        <div className="flex-1 w-full min-w-0">
                          {hasOptions ? (
                            <div
                              className="flex flex-col gap-1.5 w-full font-medium text-foreground"
                              style={{
                                fontSize: questionStyle.fontSize,
                                fontFamily: questionStyle.fontFamily,
                                lineHeight: questionStyle.lineHeight,
                              }}
                            >
                              {connector.options.map((option: string, optIdx: number) => {
                                const match = option.match(/^\s*\(?([a-zA-Z0-9]+)\)[\s.:-]*(.*)$/);
                                const optLabel = match ? match[1] : (["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"][optIdx] || String(optIdx + 1));
                                const optText = match ? match[2] : option;

                                return (
                                  <div key={optIdx} className="flex gap-2 items-start w-full leading-relaxed">
                                    <span
                                      className="font-bold shrink-0 min-w-[1.6em]"
                                      style={{
                                        fontSize: questionStyle.fontSize,
                                        fontFamily: questionStyle.fontFamily,
                                      }}
                                    >
                                      ({optLabel})
                                    </span>
                                    <div className="flex-1 min-w-0">
                                      <RenderConnectorContent text={optText || ""} />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <div
                              className="m-0 w-full whitespace-pre-wrap font-medium text-foreground leading-relaxed"
                              style={{
                                fontSize: questionStyle.fontSize,
                                fontFamily: questionStyle.fontFamily,
                                lineHeight: questionStyle.lineHeight,
                              }}
                            >
                              <RenderConnectorContent text={connector.content || ""} />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 6.89 EXACT EMAIL BLOCK REPRESENTATION */}
              {email && (() => {
                const emailDist = findMatchingDistribution(
                  allDistributions,
                  email.questionTypeId,
                  (d: any) =>
                    d.questionTypeName?.toLowerCase().includes("email") ||
                    d.questionTypeName?.toLowerCase().includes("e-mail") ||
                    d.questionTypeName?.includes("ইমেইল") ||
                    d.questionTypeName?.includes("ই-মেইল")
                );

                const altRenderMethod = Number(
                  emailDist?.renderMethod ??
                  alt.distribution?.renderMethod ??
                  1
                );

                const rawTitle = email.title || email.name || "";
                const isEnglish = isResourceEnglish({
                  subjectName: emailDist?.subjectName || alt.distribution?.subjectName,
                  questionTypeLabel: emailDist?.questionTypeLabel || email.questionType?.label,
                  content: rawTitle,
                });

                if (altRenderMethod === 1) {
                  const cleanTitle = rawTitle.trim();
                  const formattedText = isEnglish
                    ? /write\s+(an?\s+)?e-?mail/i.test(cleanTitle) || /^suppose\b/i.test(cleanTitle) || /^imagine\b/i.test(cleanTitle)
                      ? cleanTitle
                      : `Write an e-mail on "${cleanTitle.replace(/^['"‘’“”]+|['"‘’“”]+$/g, "").trim()}".`
                    : cleanTitle.includes("ই-মেইল") || cleanTitle.includes("ইমেইল")
                      ? cleanTitle
                      : `’${cleanTitle.replace(/^['"‘’“”]+|['"‘’“”]+$/g, "").trim()}’ বিষয়ে একটি ই-মেইল লেখো।`;

                  return (
                    <div className="flex justify-between items-start gap-2 w-full">
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {renderNumberSpacer()}
                        <div className="flex-1 w-full min-w-0">
                          <div
                            className="m-0 w-full whitespace-pre-wrap leading-relaxed font-bold text-foreground text-justify"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                              lineHeight: questionStyle.lineHeight,
                            }}
                          >
                            <RenderEmailContent text={formattedText} />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

                const rawLabel = emailDist?.questionTypeLabel || email.questionType?.label;
                const emailLabel = formatAltLabel(
                  rawLabel,
                  isEnglish ? "Write an e-mail on the following:" : "ই-মেইল লেখো:"
                );

                return (
                  <div className="w-full flex flex-col">
                    {emailLabel && (
                      <div className="flex justify-between items-start w-full mb-0.5">
                        <div
                          className="font-bold ml-[0px] flex items-baseline gap-2"
                          style={{
                            fontSize: questionStyle.fontSize,
                            fontFamily: questionStyle.fontFamily,
                          }}
                        >
                          {renderNumberSpacer()}
                          <span>{emailLabel}</span>
                        </div>
                      </div>
                    )}
                    <div className="flex justify-between items-start gap-2 w-full">
                      <div className="flex gap-2 items-start flex-1 min-w-0">
                        {renderNumberSpacer()}
                        {renderSubQuestionLabel(isEnglish ? "b" : "খ")}
                        <div className="flex-1 w-full min-w-0">
                          <div
                            className="m-0 w-full whitespace-pre-wrap leading-relaxed font-bold text-foreground text-justify"
                            style={{
                              fontSize: questionStyle.fontSize,
                              fontFamily: questionStyle.fontFamily,
                              lineHeight: questionStyle.lineHeight,
                            }}
                          >
                            <RenderEmailContent text={rawTitle} />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 6.9 DESCRIPTIVE QUESTION BLOCK REPRESENTATION */}
              {descriptiveQuestion && (() => {
                const text = descriptiveQuestion.question || descriptiveQuestion.content || "";
                return (
                  <div className="w-full flex justify-between items-start gap-2">
                    <div className="flex gap-2 items-start flex-1 min-w-0">
                      {renderNumberSpacer()}
                      <div className="flex-1 w-full min-w-0">
                        <div
                          className="m-0 w-full whitespace-pre-wrap font-medium text-foreground leading-relaxed"
                          style={{
                            fontSize: questionStyle.fontSize,
                            fontFamily: questionStyle.fontFamily,
                            lineHeight: questionStyle.lineHeight,
                          }}
                        >
                          <RenderMath text={text} />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 6.10 SHORT QUESTION BLOCK REPRESENTATION */}
              {shortQuestion && (() => {
                const text = shortQuestion.question || shortQuestion.content || "";
                return (
                  <div className="w-full flex justify-between items-start gap-2">
                    <div className="flex gap-2 items-start flex-1 min-w-0">
                      {renderNumberSpacer()}
                      <div className="flex-1 w-full min-w-0">
                        <div
                          className="m-0 w-full whitespace-pre-wrap font-medium text-foreground leading-relaxed"
                          style={{
                            fontSize: questionStyle.fontSize,
                            fontFamily: questionStyle.fontFamily,
                            lineHeight: questionStyle.lineHeight,
                          }}
                        >
                          <RenderMath text={text} />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 6.10.5 SHUDDHO ASHUDDHO BLOCK REPRESENTATION */}
              {shuddhoAshuddho && (() => {
                const text = shuddhoAshuddho.sentence || shuddhoAshuddho.question || shuddhoAshuddho.text || "";
                return (
                  <div className="w-full flex justify-between items-start gap-2">
                    <div className="flex gap-2 items-start flex-1 min-w-0">
                      {renderNumberSpacer()}
                      <div className="flex-1 w-full min-w-0">
                        <div
                          className="m-0 w-full whitespace-pre-wrap font-medium text-foreground leading-relaxed"
                          style={{
                            fontSize: questionStyle.fontSize,
                            fontFamily: questionStyle.fontFamily,
                            lineHeight: questionStyle.lineHeight,
                          }}
                        >
                          <RenderMath text={text} />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 6.10.6 DAN BAM MILKORON BLOCK REPRESENTATION */}
              {danBamMilkoron && (() => {
                return (
                  <div className="w-full flex justify-between items-start gap-2">
                    <div className="flex gap-2 items-start flex-1 min-w-0">
                      {renderNumberSpacer()}
                      <div className="flex-1 w-full min-w-0 flex flex-col items-center">
                        <RenderDanBamMilkoronTable
                          leftColumn={danBamMilkoron.leftColumn || []}
                          rightColumn={danBamMilkoron.rightColumn || []}
                          style={{
                            fontSize: questionStyle.fontSize,
                            fontFamily: questionStyle.fontFamily,
                            lineHeight: questionStyle.lineHeight,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 6.11 NUMBER IN WORDS / SYNONYM / OPPOSITE WORD / SADHU TO CHOLITO / VERB TENSE / MAKE SENTENCE / WORD MEANING REPRESENTATION */}
              {(numberInWords || synonym || oppositeWord || sadhuToCholito || verbTense || makeSentences || wordMeaning) && (() => {
                const wordText = numberInWords?.number || verbTense?.verb || sadhuToCholito?.sadhuText || sadhuToCholito?.word || synonym?.word || oppositeWord?.word || makeSentences?.word || wordMeaning?.word || "";
                return (
                  <div className="w-full flex justify-between items-start gap-2">
                    <div className="flex gap-2 items-start flex-1 min-w-0">
                      {renderNumberSpacer()}
                      <div className="flex-1 w-full min-w-0">
                        <span
                          className="font-medium text-foreground"
                          style={{
                            fontSize: questionStyle.fontSize,
                            fontFamily: questionStyle.fontFamily,
                            lineHeight: questionStyle.lineHeight,
                          }}
                        >
                          <RenderMath text={wordText} />
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 6.5 MATH / GRAMMAR QUESTION */}
              {(mathQuestion || grammarQuestion) && (
                <div className="flex justify-between items-start gap-2 w-full">
                  <div className="flex gap-2 items-start flex-1 min-w-0">
                    {renderNumberSpacer()}
                    <div className="flex-1 w-full min-w-0">
                      <div
                        className="m-0 w-full whitespace-pre-wrap font-bold text-foreground"
                        style={{
                          fontSize: questionStyle.fontSize,
                          fontFamily: questionStyle.fontFamily,
                          lineHeight: questionStyle.lineHeight,
                          fontWeight: questionStyle.fontWeight || "bold",
                        }}
                      >
                        <RenderMath text={mathQuestion?.question || grammarQuestion?.question || alt.contentSnapshot?.question || ""} className="font-bold" />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 6.10.7 REARRANGE BLOCK REPRESENTATION */}
              {rearrange && (() => {
                const options: string[] = Array.isArray(rearrange.options) ? rearrange.options : [];
                const isEnglish = isResourceEnglish({
                  subjectName: (paper as any)?.subject?.name,
                  content: options.join(" "),
                });
                return (
                  <div className="w-full flex justify-between items-start gap-2">
                    <div className="flex gap-2 items-start flex-1 min-w-0">
                      {renderNumberSpacer()}
                      <div className="flex-1 w-full min-w-0">
                        <RenderRearrangeOptions
                          options={options}
                          isEnglish={isEnglish}
                          style={{
                            fontSize: questionStyle.fontSize,
                            fontFamily: questionStyle.fontFamily,
                            lineHeight: questionStyle.lineHeight,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 7. FALLBACK / MCQ */}
              {!paragraph && !essence && !poem && !summary && !letter && !application && !email && !amplification && !cq && !pbq && !seenComprehension && !sa && !newsReport && !essay && !partsOfSpeech && !punctuation && !rightFormOfVerb && !changingSentence && !tagQuestion && !suffixPrefix && !appropriatePreposition && !connector && !fillInTheBlanksWithClues && !fillInTheBlanksWithoutClues && !substitutionTable && !shortComposition && !descriptiveQuestion && !shortQuestion && !shuddhoAshuddho && !danBamMilkoron && !rearrange && !mathQuestion && !grammarQuestion && !numberInWords && !wordMeaning && !makeSentences && !oppositeWord && !synonym && !sadhuToCholito && !podNirnoy && !verbTense && (
                <div className="flex justify-between items-start gap-2 w-full">
                  <div className="flex gap-2 items-start flex-1 min-w-0">
                    {renderNumberSpacer()}
                    <div className="flex-1 w-full min-w-0">
                      <div
                        className="m-0 w-full whitespace-pre-wrap font-medium text-foreground"
                        style={{
                          fontSize: questionStyle.fontSize,
                          fontFamily: questionStyle.fontFamily,
                          lineHeight: questionStyle.lineHeight,
                        }}
                      >
                        <RenderMath text={cs?.questionA || mcq?.question || alt.contentSnapshot?.question || ""} />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
