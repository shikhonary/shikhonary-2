export interface ElementStyle {
  fontSize?: number;
  fontFamily?: string;
  textAlign?: "left" | "center" | "right" | "justify";
  fontWeight?: string | number;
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

  // OMR Settings
  showOMRSheet: boolean;
  omrSettings: {
    columns: 2 | 3 | 4;
    autoColumns?: boolean;
    includeRollNumber: boolean;
    includeSetCode?: boolean;
  };
}

export interface PaperBlock {
  id: string;
  type: string;
  data: any;
  gap?: number;
}

export function isBlockCompletelyHidden(b: PaperBlock, settings?: Partial<PaperSettings> | null): boolean {
  if (!b || !settings) return false;

  if (b.type === "section-title") {
    const secId = b.data?.id || b.data?.sectionId;
    const rawTitle = (b.data?.titleBn || b.data?.title)?.trim() || "";
    const isGenericSection = rawTitle.toLowerCase() === "section";
    const hasTitle = Boolean(rawTitle && !isGenericSection);
    const hasInstruction = Boolean(b.data?.instructions && typeof b.data.instructions === "string" && b.data.instructions.trim().length > 0);

    const isTitleHidden = !hasTitle || Boolean(secId && settings.hiddenSectionTitleIds?.includes(secId));
    const isInstructionHidden = !hasInstruction || Boolean(secId && settings.hiddenSectionInstructionIds?.includes(secId));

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
    const isSubInstructionHidden = !hasSubInstruction || Boolean(subId && settings.hiddenSectionInstructionIds?.includes(subId));

    return Boolean(isSubTitleHidden && isSubInstructionHidden && !canShowMarkFormula);
  }

  return false;
}
