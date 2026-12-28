import React, { useState, useRef, useEffect } from "react";
import { Check, X, Pencil, Loader2, AlignLeft, AlignCenter, AlignRight, AlignJustify, Bold, RotateCcw } from "lucide-react";
import { useUpdateDistributionLabel } from "@/modules/question-paper/services/use-question-paper";
import { useBuilderStore } from "../../../store/use-builder-store";
import { toast } from "sonner";

const toBengaliDigits = (num?: number | string | null): string => {
  if (num === null || num === undefined || num === "") return "";
  const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return num
    .toString()
    .split("")
    .map((digit) => (/\d/.test(digit) ? bengaliDigits[parseInt(digit)] : digit))
    .join("");
};

interface EditableSectionLabelProps {
  distributionId?: string;
  initialLabel?: string | null;
  fallbackLabel: string;
  questionType?: string;
  questionCount?: number | null;
  questionsToAttempt?: number | null;
  hideTrailingColon?: boolean;
  className?: string;
  style?: React.CSSProperties;
  readOnly?: boolean;
}

const isMismatchedLabel = (label: string | null | undefined, questionType?: string): boolean => {
  if (!label) return false;
  const l = label.toLowerCase();
  if (
    questionType !== "POEM" &&
    questionType !== "POEM_ESSENCE" &&
    (l === "poem" || l === "poem:" || l.includes("কবিতা") || l.includes("কবিতাংশ") || l.includes("পদ্য"))
  ) {
    return true;
  }
  if ((questionType === "AMPLIFICATION" || questionType === "THOUGHT_EXPANSION") && (l.includes("অনুচ্ছেদ") || l.includes("প্রবন্ধ") || l.includes("সারাংশ"))) return true;
  if (questionType === "ESSAY" && (l.includes("অনুচ্ছেদ") || l.includes("ভাব-সম্প্রসারণ") || l.includes("সারাংশ"))) return true;
  if (questionType === "PARAGRAPH" && (l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("সারমর্ম"))) return true;
  if (questionType === "SUMMARY" && (l.includes("সারমর্ম") || l.includes("অনুচ্ছেদ") || l.includes("ভাব-সম্প্রসারণ"))) return true;
  if (questionType === "ESSENCE" && (l.includes("সারাংশ") || l.includes("অনুচ্ছেদ") || l.includes("ভাব-সম্প্রসারণ"))) return true;
  if (questionType === "POEM_ESSENCE" && !l.includes("মূলভাব") && !l.includes("কবিতা") && !l.includes("পদ্য") && (l.includes("সারাংশ") || l.includes("অনুচ্ছেদ") || l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ"))) return true;
  if (questionType === "PROSE_ESSENCE" && !l.includes("মূলভাব") && !l.includes("গদ্য") && (l.includes("সারমর্ম") || l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("কবিতা"))) return true;
  if (questionType === "POEM" && (l === "poem" || l === "poem:" || l === "কবিতা" || l === "কবিতা:" || l.includes("সারাংশ") || l.includes("অনুচ্ছেদ") || l.includes("ভাব-সম্প্রসারণ"))) return true;
  if (questionType === "LETTER" && (l.includes("প্রতিবেদন") || l.includes("আবেদনপত্র") || l.includes("অনুচ্ছেদ"))) return true;
  if (questionType === "APPLICATION" && (l.includes("সংবাদ প্রতিবেদন") || l.includes("ব্যক্তিগত পত্র") || l.includes("অনুচ্ছেদ"))) return true;
  if (questionType === "EMAIL" && (l.includes("সংবাদ প্রতিবেদন") || l.includes("অনুচ্ছেদ") || l.includes("ভাব-সম্প্রসারণ"))) return true;
  if (questionType === "DIALOGUE" && (l.includes("সংবাদ প্রতিবেদন") || l.includes("অনুচ্ছেদ") || l.includes("ভাব-সম্প্রসারণ") || l.includes("আবেদনপত্র"))) return true;
  if (questionType === "NEWS_REPORT" && (l.includes("আবেদনপত্র") || l.includes("ব্যক্তিগত পত্র") || l.includes("অনুচ্ছেদ"))) return true;
  if (questionType === "PARTS_OF_SPEECH" && (l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("সারমর্ম") || l.includes("আবেদনপত্র") || l.includes("প্রতিবেদন") || l.includes("চিঠি"))) return true;
  if (questionType === "PUNCTUATION" && (l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("সারমর্ম") || l.includes("আবেদনপত্র") || l.includes("প্রতিবেদন") || l.includes("চিঠি"))) return true;
  if (questionType === "RIGHT_FORM_OF_VERBS" && (l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("সারমর্ম") || l.includes("আবেদনপত্র") || l.includes("প্রতিবেদন") || l.includes("চিঠি"))) return true;
  if (questionType === "CHANGING_SENTENCES" && (l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("সারমর্ম") || l.includes("আবেদনপত্র") || l.includes("প্রতিবেদন") || l.includes("চিঠি"))) return true;
  if (questionType === "TAG_QUESTION" && (l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("সারমর্ম") || l.includes("আবেদনপত্র") || l.includes("প্রতিবেদন") || l.includes("চিঠি"))) return true;
  if (questionType === "SUFFIX_PREFIX" && (l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("সারমর্ম") || l.includes("আবেদনপত্র") || l.includes("প্রতিবেদন") || l.includes("চিঠি"))) return true;
  if (questionType === "APPROPRIATE_PREPOSITION" && (l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("সারমর্ম") || l.includes("আবেদনপত্র") || l.includes("প্রতিবেদন") || l.includes("চিঠি"))) return true;
  if (questionType === "CONNECTOR" && (l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("সারমর্ম") || l.includes("আবেদনপত্র") || l.includes("প্রতিবেদন") || l.includes("চিঠি"))) return true;
  if (questionType === "FILL_IN_THE_BLANKS_WITH_CLUES" && (l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("সারমর্ম") || l.includes("আবেদনপত্র") || l.includes("প্রতিবেদন") || l.includes("চিঠি"))) return true;
  if (questionType === "SUBSTITUTION_TABLE" && (l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("সারমর্ম") || l.includes("আবেদনপত্র") || l.includes("প্রতিবেদন") || l.includes("চিঠি"))) return true;
  if (questionType === "SHORT_COMPOSITION" && (l.includes("ভাব-সম্প্রসারণ") || l.includes("সারমর্ম") || l.includes("আবেদনপত্র") || l.includes("প্রতিবেদন") || l.includes("চিঠি"))) return true;
  if (questionType === "PBQ" && (l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("সারমর্ম") || l.includes("আবেদনপত্র") || l.includes("প্রতিবেদন") || l.includes("চিঠি"))) return true;
  if (questionType === "DESCRIPTIVE_QUESTION" && (l === "descriptive_question" || l === "descriptive question" || l === "রচনামূলক প্রশ্ন" || l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("সারমর্ম") || l.includes("আবেদনপত্র") || l.includes("প্রতিবেদন") || l.includes("চিঠি"))) return true;
  if (questionType === "SHORT_QUESTION" && (l === "short_question" || l === "short question" || l === "সংক্ষিপ্ত প্রশ্ন" || l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("সারমর্ম") || l.includes("আবেদনপত্র") || l.includes("প্রতিবেদন") || l.includes("চিঠি"))) return true;
  if (questionType === "OPPOSITE_WORD" && (l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("সারমর্ম") || l.includes("আবেদনপত্র") || l.includes("প্রতিবেদন") || l.includes("চিঠি") || l.includes("সমার্থক"))) return true;
  if (questionType === "GENDER_CHANGE" && (l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("সারমর্ম") || l.includes("আবেদনপত্র") || l.includes("প্রতিবেদন") || l.includes("চিঠি") || l.includes("বিপরীত") || l.includes("সমার্থক"))) return true;
  if (questionType === "JUKTOBORNO" && (l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("সারমর্ম") || l.includes("আবেদনপত্র") || l.includes("প্রতিবেদন") || l.includes("চিঠি") || l.includes("সমার্থক") || l.includes("বিপরীত"))) return true;
  if (questionType === "EK_KOTHAY_PROKASH" && (l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("সারমর্ম") || l.includes("আবেদনপত্র") || l.includes("প্রতিবেদন") || l.includes("চিঠি") || l.includes("সমার্থক") || l.includes("বিপরীত") || l.includes("যুক্তবর্ণ"))) return true;
  if (questionType === "SYNONYM" && (l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("সারমর্ম") || l.includes("আবেদনপত্র") || l.includes("প্রতিবেদন") || l.includes("চিঠি") || l.includes("বিপরীত"))) return true;
  if (questionType === "SADHU_TO_CHOLITO" && (l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("সারমর্ম") || l.includes("আবেদনপত্র") || l.includes("প্রতিবেদন") || l.includes("চিঠি") || l.includes("সমার্থক") || l.includes("বিপরীত"))) return true;
  if (questionType === "POD_NIRNOY" && (l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("সারমর্ম") || l.includes("আবেদনপত্র") || l.includes("প্রতিবেদন") || l.includes("চিঠি") || l.includes("সমার্থক") || l.includes("বিপরীত") || l.includes("সাধু") || l.includes("চলিত"))) return true;
  if (questionType === "VERB_TENSE" && (l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("সারমর্ম") || l.includes("আবেদনপত্র") || l.includes("প্রতিবেদন") || l.includes("চিঠি") || l.includes("সমার্থক") || l.includes("বিপরীত") || l.includes("সাধু") || l.includes("চলিত"))) return true;
  if (questionType === "NUMBER_IN_WORDS" && (l.includes("কথায়") || l.includes("কথায়") || l.includes("সংখ্যা") || l.includes("শব্দার্থ") || l.includes("অনুচ্ছেদ"))) return true;
  if (questionType === "MAKE_QUESTION" && (l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("সারমর্ম") || l.includes("আবেদনপত্র") || l.includes("প্রতিবেদন") || l.includes("চিঠি"))) return true;
  if (questionType === "CORRECT_ANSWER" && (l === "correct_answer" || l === "correct answer" || l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("সারমর্ম") || l.includes("আবেদনপত্র") || l.includes("প্রতিবেদন") || l.includes("চিঠি"))) return true;
  if (questionType === "MATH_QUESTION" && (l === "math_question" || l === "math question" || l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("সারমর্ম") || l.includes("আবেদনপত্র") || l.includes("প্রতিবেদন") || l.includes("চিঠি"))) return true;
  if (questionType === "GRAMMAR_QUESTION" && (l === "grammar_question" || l === "grammar question" || l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("সারমর্ম") || l.includes("আবেদনপত্র") || l.includes("প্রতিবেদন") || l.includes("চিঠি"))) return true;
  if (questionType === "POEM_QUESTION" && (l === "poem_question" || l === "poem question" || l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("সারমর্ম") || l.includes("আবেদনপত্র") || l.includes("প্রতিবেদন") || l.includes("চিঠি"))) return true;
  if (questionType === "STORY_QUESTION" && (l === "story_question" || l === "story question" || l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("সারমর্ম") || l.includes("আবেদনপত্র") || l.includes("প্রতিবেদন") || l.includes("চিঠি"))) return true;
  if (questionType === "STORY" && (l === "story" || l === "completing story" || l === "completing_story" || l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("সারমর্ম") || l.includes("আবেদনপত্র") || l.includes("প্রতিবেদন") || l.includes("চিঠি"))) return true;
  if (
    (questionType === "SEEN_COMPREHENSION_1" || questionType === "SEEN_COMPREHENSION_2" || questionType === "SEEN_COMPREHENSION" || questionType === "UNSEEN_COMPREHENSION") &&
    (l.includes("seen comprehension") || l.includes("unseen comprehension") || l.includes("সীন কম্প্রিহেনশন") || l.includes("আনসিন") || l.includes("seen_comprehension") || l.includes("unseen_comprehension") || l.includes("ভাব-সম্প্রসারণ") || l.includes("প্রবন্ধ") || l.includes("সারমর্ম"))
  ) return true;
  return false;
};

export const EditableSectionLabel = ({
  distributionId,
  initialLabel,
  fallbackLabel,
  questionType,
  questionCount,
  questionsToAttempt,
  hideTrailingColon = false,
  className = "",
  style = {},
  readOnly = false,
}: EditableSectionLabelProps) => {
  const paperId = useBuilderStore((state) => state.paperId);
  const itemTexts = useBuilderStore((state) => state.settings.itemTexts);
  const itemStyles = useBuilderStore((state) => state.settings.itemStyles);
  const defaultFontSize = useBuilderStore((state) => state.settings.fontSize);
  const setItemText = useBuilderStore((state) => state.setItemText);
  const clearItemText = useBuilderStore((state) => state.clearItemText);
  const setItemStyle = useBuilderStore((state) => state.setItemStyle);
  const { mutateAsync: updateLabel, isPending } = useUpdateDistributionLabel();

  // Resolve active label text
  const cleanInitial = initialLabel && initialLabel.trim() !== "" ? initialLabel.trim() : null;
  const isLanguageMismatch = cleanInitial ? (
    (!/[\u0980-\u09FF]/.test(fallbackLabel) && (
      cleanInitial.includes("বিরাম চিহ্ন") || 
      cleanInitial.includes("যতিচিহ্ন") || 
      cleanInitial.includes("কথায় লেখ") || 
      cleanInitial.includes("কথায় লেখ")
    )) ||
    (/[\u0980-\u09FF]/.test(fallbackLabel) && (
      cleanInitial.toLowerCase().includes("punctuation") || 
      cleanInitial.toLowerCase().includes("capitalization")
    ))
  ) : false;

  const baseEffectiveLabel =
    cleanInitial && !isMismatchedLabel(cleanInitial, questionType) && !isLanguageMismatch
      ? cleanInitial
      : fallbackLabel;

  const labelKey = `section-label-${distributionId || questionType || fallbackLabel.slice(0, 40)}`;
  const hasLocalOverride =
    itemTexts !== undefined &&
    Object.prototype.hasOwnProperty.call(itemTexts, labelKey) &&
    itemTexts[labelKey] !== undefined;
  const effectiveLabel: string = hasLocalOverride
    ? (itemTexts![labelKey] ?? baseEffectiveLabel)
    : baseEffectiveLabel;

  const [isActive, setIsActive] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [value, setValue] = useState(effectiveLabel);
  const inputRef = useRef<HTMLInputElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  const customStyle = itemStyles?.[labelKey] || {};
  const mergedStyle: React.CSSProperties = {
    ...style,
    ...customStyle,
    fontSize:
      customStyle.fontSize !== undefined
        ? typeof customStyle.fontSize === "number"
          ? `${customStyle.fontSize}pt`
          : customStyle.fontSize
        : style.fontSize,
  };

  useEffect(() => {
    if (!isActive) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (toolbarRef.current?.contains(e.target as Node)) return;
      if (labelRef.current?.contains(e.target as Node)) return;
      setIsActive(false);
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [isActive]);

  const toggleBold = () => {
    const currentWeight = customStyle.fontWeight ?? style.fontWeight ?? "bold";
    const isBold = currentWeight === "bold" || currentWeight === 700 || currentWeight === 600;
    setItemStyle(labelKey, { fontWeight: isBold ? "normal" : "bold" });
  };

  const changeSize = (delta: number) => {
    const rawSize = customStyle.fontSize ?? style.fontSize ?? defaultFontSize ?? 15;
    const currentRaw =
      typeof rawSize === "number" ? rawSize : parseFloat(String(rawSize)) || 15;
    const currentDisplay = Math.max(6, Math.round((currentRaw - 2) * 100) / 100);
    const nextDisplay = Math.max(6, Math.min(36, Math.round((currentDisplay + delta) * 100) / 100));
    setItemStyle(labelKey, { fontSize: Math.round((nextDisplay + 2) * 100) / 100 });
  };

  const changeAlign = (align: "left" | "center" | "right" | "justify") => {
    setItemStyle(labelKey, { textAlign: align });
  };

  const isCurrentlyBold =
    (customStyle.fontWeight ?? style.fontWeight ?? "bold") === "bold" ||
    (customStyle.fontWeight ?? style.fontWeight) === 700;
  const rawLabelFontSize =
    parseFloat(String(customStyle.fontSize ?? style.fontSize ?? defaultFontSize ?? 15)) || 15;
  const displayFontSize = Math.max(6, Math.round((rawLabelFontSize - 2) * 100) / 100);

  useEffect(() => {
    if (!isEditing) {
      setValue(effectiveLabel);
    }
  }, [effectiveLabel, isEditing]);

  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isEditing]);

  const isLocalOnlyMode = readOnly || !distributionId || !paperId;

  const handleSave = async () => {
    const trimmed = value.trim();
    if (!trimmed) {
      if (isLocalOnlyMode) {
        setValue(effectiveLabel);
        setIsEditing(false);
        return;
      }
      toast.error("লেবেল খালি রাখা যাবে না");
      return;
    }

    if (isLocalOnlyMode) {
      if (trimmed === baseEffectiveLabel) {
        if (hasLocalOverride) clearItemText(labelKey);
      } else if (trimmed !== effectiveLabel) {
        setItemText(labelKey, trimmed);
      }
      setIsEditing(false);
      return;
    }

    try {
      await updateLabel({
        questionPaperId: paperId!,
        id: distributionId!,
        questionTypeLabel: trimmed,
      });
      if (hasLocalOverride) clearItemText(labelKey);
      toast.success("নির্দেশিকা লেবেল আপডেট হয়েছে");
      setIsEditing(false);
    } catch (err: any) {
      toast.error(err?.message || "লেবেল আপডেট করা যায়নি");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSave();
    } else if (e.key === "Escape") {
      setValue(effectiveLabel);
      setIsEditing(false);
    }
  };

  const hasAttemptDiff =
    questionCount != null &&
    questionsToAttempt != null &&
    questionCount > 0 &&
    questionsToAttempt > 0 &&
    questionCount > questionsToAttempt;

  const isEnglishQuestion = !/[\u0980-\u09FF]/.test(value);

  const attemptSuffix = hasAttemptDiff && !value.includes("যেকোনো") && !value.toLowerCase().includes("any")
    ? isEnglishQuestion
      ? ` (any ${questionsToAttempt})`
      : ` (যেকোনো ${toBengaliDigits(questionsToAttempt)}টি)`
    : "";

  const baseLabel = value.replace(/[:।]$/, "").trim();
  const isSeenComp =
    questionType === "SEEN_COMPREHENSION_1" ||
    questionType === "SEEN_COMPREHENSION_2" ||
    questionType === "SEEN_COMPREHENSION" ||
    questionType === "UNSEEN_COMPREHENSION";
  const trailingChar = hideTrailingColon || isSeenComp ? "" : value.endsWith("।") ? "।" : ":";
  const formattedDisplay = `${baseLabel}${trailingChar}${attemptSuffix}`;

  if (isEditing) {
    if (isLocalOnlyMode) {
      return (
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onBlur={handleSave}
          onKeyDown={handleKeyDown}
          onClick={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
          className={`w-full px-1 -mx-1 bg-background/95 ring-1 ring-primary/60 rounded-sm focus:outline-none ${className}`}
          style={mergedStyle}
        />
      );
    }
    return (
      <div className="inline-flex items-center gap-1 z-20 print:hidden" onClick={(e) => e.stopPropagation()}>
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isPending}
          className="px-2 py-0.5 text-xs font-bold border border-primary rounded bg-background focus:outline-none focus:ring-1 focus:ring-primary min-w-[200px]"
          style={mergedStyle}
        />
        <button
          type="button"
          onClick={handleSave}
          disabled={isPending}
          className="p-1 text-primary hover:bg-primary/10 rounded transition-colors"
          title="সেভ করুন"
        >
          {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => {
            setValue(effectiveLabel);
            setIsEditing(false);
          }}
          disabled={isPending}
          className="p-1 text-muted-foreground hover:bg-muted rounded transition-colors"
          title="বাতিল করুন"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  const styleToolbar = isActive && (
    <div
      ref={toolbarRef}
      onMouseDown={(e) => e.preventDefault()}
      onClick={(e) => e.stopPropagation()}
      className="absolute -top-10 left-0 bg-white border border-border shadow-md rounded-md flex items-center p-1 gap-1 z-50 print:hidden text-xs font-normal text-foreground"
    >
      <button
        type="button"
        onClick={() => changeAlign("left")}
        className={`p-1 rounded hover:bg-muted ${mergedStyle.textAlign === "left" ? "bg-primary/10 text-primary" : ""}`}
        title="Align Left"
      >
        <AlignLeft size={14} />
      </button>
      <button
        type="button"
        onClick={() => changeAlign("center")}
        className={`p-1 rounded hover:bg-muted ${mergedStyle.textAlign === "center" ? "bg-primary/10 text-primary" : ""}`}
        title="Align Center"
      >
        <AlignCenter size={14} />
      </button>
      <button
        type="button"
        onClick={() => changeAlign("right")}
        className={`p-1 rounded hover:bg-muted ${mergedStyle.textAlign === "right" ? "bg-primary/10 text-primary" : ""}`}
        title="Align Right"
      >
        <AlignRight size={14} />
      </button>
      <button
        type="button"
        onClick={() => changeAlign("justify")}
        className={`p-1 rounded hover:bg-muted ${mergedStyle.textAlign === "justify" ? "bg-primary/10 text-primary" : ""}`}
        title="Justify"
      >
        <AlignJustify size={14} />
      </button>

      <div className="w-px h-4 bg-border mx-1"></div>

      <button
        type="button"
        onClick={toggleBold}
        className={`p-1 rounded hover:bg-muted ${isCurrentlyBold ? "bg-primary/10 text-primary" : ""}`}
        title="Toggle Bold"
      >
        <Bold size={14} />
      </button>

      <div className="w-px h-4 bg-border mx-1"></div>

      <button
        type="button"
        onClick={() => changeSize(-0.5)}
        className="p-1 px-2 rounded hover:bg-muted font-mono leading-none"
        title="Decrease Font Size (-0.5 pt)"
      >
        -
      </button>
      <span className="text-[10px] min-w-[2.2rem] text-center font-medium tabular-nums">
        {displayFontSize}pt
      </span>
      <button
        type="button"
        onClick={() => changeSize(0.5)}
        className="p-1 px-2 rounded hover:bg-muted font-mono leading-none"
        title="Increase Font Size (+0.5 pt)"
      >
        +
      </button>

      {hasLocalOverride && (
        <>
          <div className="w-px h-4 bg-border mx-1"></div>
          <button
            type="button"
            onClick={() => clearItemText(labelKey)}
            className="p-1 rounded hover:bg-muted text-amber-600 hover:text-amber-700"
            title="মূল টেক্সটে ফিরে যান"
          >
            <RotateCcw size={13} />
          </button>
        </>
      )}
    </div>
  );

  if (readOnly || !distributionId) {
    return (
      <span
        ref={labelRef}
        onClick={(e) => {
          e.stopPropagation();
          setIsActive(true);
        }}
        onDoubleClick={(e) => {
          e.stopPropagation();
          setIsActive(false);
          setValue(effectiveLabel);
          setIsEditing(true);
        }}
        className={`relative inline-block cursor-pointer rounded-sm transition-colors ${
          mergedStyle.textAlign ? "w-full" : ""
        } ${isActive ? "bg-primary/5 ring-1 ring-primary/20" : "hover:bg-muted/30"} ${className}`}
        style={mergedStyle}
        title="স্টাইল করতে ক্লিক, এডিট করতে ডাবল-ক্লিক করুন"
      >
        {styleToolbar}
        <span>{formattedDisplay}</span>
      </span>
    );
  }

  return (
    <span
      ref={labelRef}
      onClick={(e) => {
        e.stopPropagation();
        setIsActive(true);
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        setIsActive(false);
        setValue(effectiveLabel);
        setIsEditing(true);
      }}
      className={`group/label relative inline-flex items-center gap-1 cursor-pointer rounded px-1 -mx-1 transition-colors ${
        mergedStyle.textAlign ? "w-full" : ""
      } ${isActive ? "bg-primary/5 ring-1 ring-primary/20" : "hover:bg-primary/10"} ${className}`}
      style={mergedStyle}
      title="স্টাইল করতে ক্লিক, এডিট করতে ডাবল-ক্লিক করুন"
    >
      {styleToolbar}
      <span className={mergedStyle.textAlign ? "w-full" : undefined}>{formattedDisplay}</span>
      {distributionId && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsActive(false);
            setValue(effectiveLabel);
            setIsEditing(true);
          }}
          className="text-muted-foreground opacity-70 xl:opacity-0 xl:group-hover/label:opacity-100 hover:text-primary transition-opacity print:hidden shrink-0"
          title="লেবেল এডিট করুন"
        >
          <Pencil className="w-3 h-3" />
        </button>
      )}
    </span>
  );
};
