export interface ElementStyle {
  fontSize?: number;
  fontFamily?: string;
  textAlign?: "left" | "center" | "right" | "justify";
  fontWeight?: string | number;
  height?: number;
}

export type PaperItemType = "MCQ" | "CQ" | "CS" | "PBQ" | "HEADER";

export interface BasePaperItem {
  id: string;
  type: PaperItemType;
  orderIndex: number;
}

export interface HeaderStyles {
  institutionName?: ElementStyle;
  className?: ElementStyle;
  subjectName?: ElementStyle;
  chapterName?: ElementStyle;
  setCode?: ElementStyle;
  examName?: ElementStyle;
  time?: ElementStyle;
  totalMarks?: ElementStyle;
  instructions?: ElementStyle;
}

export interface PaperHeaderItem extends BasePaperItem {
  type: "HEADER";
  institutionName: string;
  showClassName: boolean;
  className: string;
  showSubjectName: boolean;
  subjectName: string;
  showExamName: boolean;
  examName: string;
  showInstructions: boolean;
  instructions: string;
  showTime: boolean;
  time: string;
  showTotalMarks: boolean;
  totalMarks: number;
  showSetCode: boolean;
  setCode: string;
  styles: HeaderStyles;
}

export interface MCQOption {
  label: string;
  text: string;
  style?: ElementStyle;
}

export interface MCQItem extends BasePaperItem {
  type: "MCQ";
  number: number;
  question: string;
  questionStyle?: ElementStyle;
  options: MCQOption[];
  correctAnswer?: string;
  context?: string;
  contextStyle?: ElementStyle;
  statements?: string[];
  statementStyles?: ElementStyle[];
  optionsColumns?: 1 | 2;
  mcqType: "single" | "multiple" | "contextual";
}

export interface CQSubQuestion {
  label: string;
  text: string;
  marks: number;
  style?: ElementStyle;
}

export interface CQItem extends BasePaperItem {
  type: "CQ";
  number: number;
  question: string;
  questionStyle?: ElementStyle;
  context?: string;
  contextStyle?: ElementStyle;
  subQuestions: CQSubQuestion[];
}

export interface CSItem extends BasePaperItem {
  type: "CS";
  number: number;
  questionA: string;
  questionB: string;
  subQuestions: CQSubQuestion[];
}

export type PaperItem = PaperHeaderItem | MCQItem | CQItem | CSItem;

export interface MarginSettings {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export type BlockBreakType = "page" | "column" | "page-after" | "column-after" | "none";

export interface PaperSettings {
  paperSize: "A4" | "Letter" | "Legal" | "A5";
  paperOrientation: "portrait" | "landscape";
  margins: MarginSettings;
  columns: 1 | 2 | 3;
  columnGap?: number;
  showColumnDivider: boolean;
  bookletMode: boolean;
  bookFoldLayout: boolean;
  twoPagesPerSheet?: boolean;
  duplicateSinglePage?: boolean;

  headerTemplate: "classic" | "modern" | "minimal" | "left-aligned";

  optionStyle: "parentheses" | "dot" | "circle" | "round";
  isAnswerMode?: boolean;
  fontFamily: string;
  fontSize: number;
  fontWeight: "normal" | "medium" | "semibold" | "bold";
  lineHeight: number;
  questionGap?: number;
  textAlign: "left" | "center" | "right" | "justify";

  showLogo: boolean;
  logoUrl?: string;
  showAddress: boolean;
  address?: string;
  showWatermark: boolean;
  watermark?: string;
  showAppBranding?: boolean;

  // Header Visibility
  showClassName: boolean;
  showSubjectName: boolean;
  showChapterName: boolean;
  showSetCode: boolean;
  showExamName: boolean;
  showTime: boolean;
  showTotalMarks: boolean;
  showInstructions: boolean;
  showNoMarkingNote: boolean;
  showReference: boolean;
  blocks?: PaperBlock[];
  blockBreaks?: Record<string, BlockBreakType>;

  // Header Texts
  institutionName: string;
  className: string;
  subjectName: string;
  chapterName: string;
  setCode: string;
  examName: string;
  time: string;
  totalMarks: string | number;
  instructions: string;

  mcqOptionLayouts?: Record<string, number>;
  mcqOptionColumns?: 1 | 2 | 4;
  mcqStatementLayouts?: Record<string, number>;
  mcqStatementColumns?: 1 | 2 | 4;
  itemStyles?: Record<string, ElementStyle>;
  itemTexts?: Record<string, string>;

  // Dismissed Sections & SubSections
  dismissedSectionIds?: string[];
  dismissedSubSectionIds?: string[];
  hiddenSectionTitleIds?: string[];
  hiddenSectionInstructionIds?: string[];
  shownSectionInstructionIds?: string[];

  // OMR Settings
  showOMRSheet: boolean;
  omrSettings: {
    columns: 2 | 3 | 4;
    autoColumns?: boolean;
    includeRollNumber: boolean;
    includeSetCode?: boolean;
  };
}

export interface SectionSlotMoveInfo {
  sectionId: string;
  targetType: "DISTRIBUTION" | "SUB_SECTION";
  targetId: string;
  canMoveUp: boolean;
  canMoveDown: boolean;
  siblings: Array<{ id: string; orderIndex: number }>;
}

export interface PaperBlock {
  id: string;
  type: string;
  data: any;
  gap?: number;
}

export function isSingleEnglishSubjectPaper(paperData?: { subjects?: any[] } | null): boolean {
  if (!paperData?.subjects || paperData.subjects.length !== 1) return false;
  const singleSubject = paperData.subjects[0];
  return [
    singleSubject?.subject?.nameEn,
    singleSubject?.subjectName,
    singleSubject?.subject?.nameBn,
  ].some((name) => {
    const trimmed = typeof name === "string" ? name.trim() : "";
    return /^english/i.test(trimmed) || /^ইংরেজ[িী]/.test(trimmed);
  });
}

export function toEnglishDigitsText(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return String(value).replace(/[০-৯]/g, (d) => {
    const idx = bengaliDigits.indexOf(d);
    return idx >= 0 ? String(idx) : d;
  });
}

export function formatPaperDuration(timeInMinutes?: number | null, english = false): string {
  if (!timeInMinutes || timeInMinutes <= 0) return "";
  const hrs = Math.floor(timeInMinutes / 60);
  const mins = timeInMinutes % 60;
  if (english) {
    const parts: string[] = [];
    if (hrs > 0) parts.push(`${hrs} ${hrs === 1 ? "hour" : "hours"}`);
    if (mins > 0) parts.push(`${mins} ${mins === 1 ? "minute" : "minutes"}`);
    return parts.join(" ");
  }
  const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  const toBn = (num: number) =>
    num.toString().replace(/\d/g, (m) => bengaliDigits[Number(m)] || m);
  let timeStr = "";
  if (hrs > 0) timeStr += `${toBn(hrs)} ঘণ্টা `;
  if (mins > 0) timeStr += `${toBn(mins)} মিনিট`;
  return timeStr.trim();
}

export function convertBengaliTimeToEnglish(timeText?: string | null): string {
  if (!timeText) return "";
  return toEnglishDigitsText(timeText)
    .replace(/ঘণ্টা|ঘন্টা/g, (_match, offset: number, str: string) => {
      const prevToken = str.slice(0, offset).trim().split(/\s+/).pop();
      return prevToken === "1" ? "hour" : "hours";
    })
    .replace(/মিনিট/g, (_match, offset: number, str: string) => {
      const prevToken = str.slice(0, offset).trim().split(/\s+/).pop();
      return prevToken === "1" ? "minute" : "minutes";
    })
    .replace(/\s+/g, " ")
    .trim();
}

export function splitPassageForPagination(
  text: string,
  bodyHeightPx: number,
  availableBodyPx: number
): { part1: string; part2: string; part1Ratio: number } | null {
  if (!text || typeof text !== "string" || bodyHeightPx <= 0 || availableBodyPx <= 24) {
    return null;
  }

  const trimmed = text.trim();
  const len = trimmed.length;
  if (len < 60) return null;

  const isInsideProtectedSpan = (index: number): boolean => {
    const before = trimmed.slice(0, index);
    const openU = (before.match(/<u>/gi) || []).length;
    const closeU = (before.match(/<\/u>/gi) || []).length;
    if (openU > closeU) return true;
    const unescapedDollars = (before.match(/(?<!\\)\$/g) || []).length;
    return unescapedDollars % 2 === 1;
  };

  // Candidate sentence / newline break offsets
  const sentenceOffsets: number[] = [];
  const sentenceBreakRegex = /(?:[.!?।]+|\r?\n+)\s+/g;
  const abbrRegex = /(?:^|[\s(])(?:Mr|Mrs|Ms|Dr|Prof|St|No|vs|etc|e\.g|i\.e)\.\s*$/i;

  let m: RegExpExecArray | null;
  while ((m = sentenceBreakRegex.exec(trimmed)) !== null) {
    const splitAt = m.index + m[0].length;
    if (splitAt <= 0 || splitAt >= len) continue;
    const preceding = trimmed.slice(0, m.index + (m[0].trimEnd().length));
    if (abbrRegex.test(preceding)) continue;
    if (isInsideProtectedSpan(splitAt)) continue;
    sentenceOffsets.push(splitAt);
  }

  // Fallback to word-group chunks when passage has very few sentences
  let candidateOffsets = sentenceOffsets;
  if (candidateOffsets.length < 2) {
    const wordOffsets: number[] = [];
    const wordBreakRegex = /\s+/g;
    let wordCount = 0;
    let wm: RegExpExecArray | null;
    while ((wm = wordBreakRegex.exec(trimmed)) !== null) {
      wordCount++;
      if (wordCount % 10 === 0) {
        const splitAt = wm.index + wm[0].length;
        if (splitAt > 0 && splitAt < len && !isInsideProtectedSpan(splitAt)) {
          wordOffsets.push(splitAt);
        }
      }
    }
    if (wordOffsets.length > candidateOffsets.length) {
      candidateOffsets = wordOffsets;
    }
  }

  if (candidateOffsets.length === 0) return null;

  // Leave a small safety margin so justified text wrapping doesn't clip page bottom
  const safeAvailablePx = availableBodyPx - 14;
  const minPart1BodyPx = Math.min(36, Math.round(bodyHeightPx * 0.25));

  let bestOffset = -1;
  let bestRatio = 0;

  for (const offset of candidateOffsets) {
    const ratio = offset / len;
    const estimatedPart1H = bodyHeightPx * ratio;
    if (estimatedPart1H <= safeAvailablePx) {
      bestOffset = offset;
      bestRatio = ratio;
    } else {
      break;
    }
  }

  if (bestOffset <= 0 || bestOffset >= len) return null;
  if (bodyHeightPx * bestRatio < minPart1BodyPx) return null;

  const part1 = trimmed.slice(0, bestOffset).trimEnd();
  const part2 = trimmed.slice(bestOffset).trimStart();
  if (!part1 || !part2) return null;

  return { part1, part2, part1Ratio: bestRatio };
}

export function resolveSectionTitle(data?: {
  title?: string | null;
  titleBn?: string | null;
  preferEnglishTitle?: boolean;
} | null): string {
  const titleEn = typeof data?.title === "string" ? data.title.trim() : "";
  const titleBn = typeof data?.titleBn === "string" ? data.titleBn.trim() : "";
  return data?.preferEnglishTitle ? titleEn || titleBn : titleBn || titleEn;
}

export function isBlockCompletelyHidden(b: PaperBlock, settings?: Partial<PaperSettings> | null): boolean {
  if (!b || !settings) return false;

  if (b.type === "section-title") {
    const secId = b.data?.id || b.data?.sectionId;
    const rawTitle = resolveSectionTitle(b.data);
    const isGenericSection = rawTitle.toLowerCase() === "section";
    const hasTitle = Boolean(rawTitle && !isGenericSection);
    const hasInstruction = Boolean(b.data?.instructions && typeof b.data.instructions === "string" && b.data.instructions.trim().length > 0);

    const isTitleHidden = !hasTitle || Boolean(secId && settings.hiddenSectionTitleIds?.includes(secId));
    const isInstructionHidden =
      !hasInstruction ||
      (secId && settings.shownSectionInstructionIds?.includes(secId)
        ? false
        : Boolean((secId && settings.hiddenSectionInstructionIds?.includes(secId)) || b.data?.defaultHideInstruction));

    return Boolean(isTitleHidden && isInstructionHidden);
  }

  if (b.type === "sub-section-title") {
    const subId = b.data?.id || b.data?.subSectionId;
    const rawSubTitle = (b.data?.titleBn || b.data?.title)?.trim() || "";
    const isGenericSub = !rawSubTitle || rawSubTitle.toLowerCase() === "sub-section" || rawSubTitle.toLowerCase() === "subsection";
    const displayTitle = !isGenericSub ? rawSubTitle : (b.data?.isSharedQuestionType ? "" : (b.data?.distName?.trim() || ""));
    const hasSubTitle = Boolean(displayTitle && !b.data?.hideTitle);
    const hasSubInstruction = Boolean(!b.data?.isSharedQuestionType && b.data?.instructions && typeof b.data.instructions === "string" && b.data.instructions.trim().length > 0);

    const marks = b.data?.marksPerQuestion ? Number(b.data.marksPerQuestion) : 0;
    const attempts = b.data?.attemptCount ? Number(b.data.attemptCount) : 0;
    const canShowMarkFormula = !b.data?.isSharedQuestionType && b.data?.showMarkDistribution !== false && marks > 0 && attempts > 0;

    const isSubTitleHidden = !hasSubTitle || Boolean(subId && settings.hiddenSectionTitleIds?.includes(subId));
    const isSubInstructionHidden =
      !hasSubInstruction ||
      (subId && settings.shownSectionInstructionIds?.includes(subId)
        ? false
        : Boolean((subId && settings.hiddenSectionInstructionIds?.includes(subId)) || b.data?.defaultHideInstruction));

    return Boolean(isSubTitleHidden && isSubInstructionHidden && !canShowMarkFormula);
  }

  return false;
}
