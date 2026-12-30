import React, { useEffect, useLayoutEffect, useState, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useBuilderStore } from "../../../store/use-builder-store";
import { BlockRenderer } from "./block-renderer";
import { BuilderRenderModeProvider } from "../blocks/mcq-option-label";
import { OMRBlock } from "../blocks/omr-block";
import { BlockBreakButton, BlockBreakIndicator, LastItemBreakControl } from "../blocks/block-break-control";
import { QuestionPositionControl } from "../blocks/question-position-control";
import { 
  useQuestionPaperById, 
  useQuestionPaperDistributionStatuses,
  useRemoveQuestion 
} from "@/modules/question-paper/services/use-question-paper";
import { LayoutList, FileText, ZoomIn, Eye, Sparkles, ArrowLeftRight, Trash2, Scissors, Lock, Unlock, Split, ListFilter } from "lucide-react";
import { cn } from "@workspace/ui/lib/utils";
import {
  normalizeTableData,
  QuestionAttachmentTextRendererContext,
  type QuestionAttachmentTextRenderer,
  QuestionAttachmentImageRendererContext,
  type QuestionAttachmentImageRenderer,
} from "@workspace/ui/components/question-attachments";
import { InlineEditableText } from "../blocks/inline-editable-text";
import { ResizableAttachmentImage } from "../blocks/resizable-attachment-image";
import { buildOmrSheetPages, getPaperMcqSummary, resolveEffectiveOmrColumns, toBengaliDigits, resolvePaperSlots, type ResolvedSlot, type QuestionTypeCode } from "@workspace/utils";
import { 
  getQuestionCategoryFromBlockType, 
  getQuestionTypeBengaliName,
  supportsAlternativeForBlockType,
} from "./block-action-utils";
import { AddAlternativeModal } from "../modals/add-alternative-modal";

const PAPER_DIMENSIONS = {
  A4: { w: 210, h: 297 },
  Letter: { w: 216, h: 279 },
  Legal: { w: 216, h: 356 },
  A5: { w: 148, h: 210 },
};

/**
 * Normalizes an image URL or identifier into a canonical key.
 */
function normalizeImageUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed === "text-context") return null;

  if (trimmed.startsWith("data:")) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed, "https://placeholder.internal");
    const utfsMatch = parsed.pathname.match(/\/f\/([a-zA-Z0-9_-]+)/);
    if (utfsMatch && utfsMatch[1]) {
      return `utfs:${utfsMatch[1].toLowerCase()}`;
    }

    const host = parsed.hostname.toLowerCase();
    const pathname = parsed.pathname.toLowerCase().replace(/\/+$/, "");
    return `${host}${pathname}`;
  } catch {
    return trimmed.toLowerCase().replace(/[?#].*$/, "").replace(/\/+$/, "");
  }
}

/**
 * Checks if an attachment is an image.
 */
function isImageAttachment(a: any): boolean {
  if (!a || typeof a !== "object") return false;
  const rawType = (a.type || "").toLowerCase();
  const url = a.url && a.url !== "text-context" ? String(a.url).trim() : null;

  if (rawType === "image" || rawType === "img") return true;
  if (url) {
    if (rawType === "table" || a.table) return false;
    if (rawType === "text" || rawType === "passage") return false;
    return true;
  }
  return false;
}

/**
 * Checks if an attachment is a table.
 */
function isTableAttachment(a: any): boolean {
  if (!a || typeof a !== "object") return false;
  const rawType = (a.type || "").toLowerCase();
  if (rawType === "table") return true;
  if (a.table && !isImageAttachment(a)) return true;
  return false;
}

/**
 * Checks if an attachment is text.
 */
function isTextAttachment(a: any): boolean {
  if (!a || typeof a !== "object") return false;
  if (isImageAttachment(a) || isTableAttachment(a)) return false;
  const rawType = (a.type || "").toLowerCase();
  return rawType === "text" || rawType === "passage" || rawType === "context" || Boolean(a.content || a.caption);
}

/**
 * Checks if a caption is a specific, non-generic caption.
 */
function isMeaningfulCaption(caption: string | null | undefined): boolean {
  if (!caption) return false;
  const norm = caption.trim().replace(/\s+/g, " ");
  if (norm.length < 3) return false;
  const genericCaptions = new Set(["উদ্দীপক", "অনুচ্ছেদ", "চিত্র", "image", "stimulus", "context", "ছবি"]);
  return !genericCaptions.has(norm.toLowerCase());
}

/**
 * Returns true if the MCQ has any stimulus (attachment, context, or COMBINED type).
 */
function hasMcqStimulus(mcq: any): boolean {
  if (!mcq || typeof mcq !== "object") return false;
  if ((mcq.type || "").toUpperCase() === "COMBINED") return true;
  if (mcq.questionContext?.text?.trim() || mcq.context?.trim()) return true;
  if (mcq.questionUrl?.trim()) return true;
  if (Array.isArray(mcq.attachments) && mcq.attachments.length > 0) {
    return mcq.attachments.some((a: any) =>
      isImageAttachment(a) || isTableAttachment(a) || Boolean(a.content?.trim() || a.caption?.trim())
    );
  }
  return false;
}

/**
 * Normalizes an attachment into a canonical signature for grouping shared stimuli in COMBINED MCQs.
 * Handles text, image, and table attachment types uniformly.
 */
function getAttachmentSignature(a: any): string | null {
  if (!a || typeof a !== "object") return null;

  const url = a.url && a.url !== "text-context" ? String(a.url).trim() : null;
  const isImage = isImageAttachment(a);
  const isTable = isTableAttachment(a);
  const isText = isTextAttachment(a);

  if (isImage) {
    if (url) {
      const norm = normalizeImageUrl(url);
      if (norm) return `img:${norm}`;
    }
    const desc = (a.caption || a.content || "").trim().replace(/\s+/g, " ");
    return desc ? `img_desc:${desc}` : null;
  }

  if (isTable) {
    const tableData = a.table ? normalizeTableData(a.table) : null;
    if (tableData && (tableData.headers.length > 0 || tableData.rows.length > 0)) {
      const norm = (s: any) => String(s ?? "").trim().replace(/\s+/g, " ");
      const hStr = tableData.headers.map(norm).join("|");
      const rStr = tableData.rows
        .map((row: string[]) => row.map(norm).join(","))
        .join(";");
      return `tbl:h[${hStr}]r[${rStr}]`;
    }
    const content = (a.content || "").trim().replace(/\s+/g, " ");
    if (content) return `tbl_content:${content}`;
    const caption = (a.caption || "").trim().replace(/\s+/g, " ");
    if (caption) return `tbl_caption:${caption}`;
    return null;
  }

  if (isText) {
    const text = (a.content || a.caption || "").trim().replace(/\s+/g, " ");
    return text ? `txt:${text}` : null;
  }

  return null;
}

/**
 * Determines whether two MCQs share the exact same stimulus (image, table, text, or context).
 */
function areMcqStimuliMatching(mcq1: any, mcq2: any): boolean {
  if (!mcq1 || !mcq2) return false;

  // 1. Direct text context matching
  const ctx1 = (mcq1.questionContext?.text || mcq1.context || "").trim().replace(/\s+/g, " ");
  const ctx2 = (mcq2.questionContext?.text || mcq2.context || "").trim().replace(/\s+/g, " ");
  const hasMatchingCtx = Boolean(ctx1 && ctx2 && ctx1 === ctx2);

  // 2. Extract image signatures from both MCQs
  const getImages = (mcq: any) => {
    const urls = new Set<string>();
    const captions = new Set<string>();

    if (mcq.questionUrl) {
      const norm = normalizeImageUrl(mcq.questionUrl);
      if (norm) urls.add(norm);
    }

    if (Array.isArray(mcq.attachments)) {
      for (const a of mcq.attachments) {
        if (isImageAttachment(a)) {
          const norm = normalizeImageUrl(a.url);
          if (norm) urls.add(norm);
          const cap = (a.caption || a.content || "").trim().replace(/\s+/g, " ");
          if (isMeaningfulCaption(cap)) captions.add(cap);
        }
      }
    }
    return { urls, captions };
  };

  const img1 = getImages(mcq1);
  const img2 = getImages(mcq2);

  // Check image URL match (any overlap in normalized URLs)
  for (const u of img1.urls) {
    if (img2.urls.has(u)) return true;
  }

  // Check image caption match (any overlap in meaningful captions)
  for (const c of img1.captions) {
    if (img2.captions.has(c)) return true;
  }

  // 3. Extract table signatures from both MCQs
  const getTables = (mcq: any) => {
    const tables: string[] = [];
    if (Array.isArray(mcq.attachments)) {
      for (const a of mcq.attachments) {
        if (isTableAttachment(a)) {
          const tData = a.table ? normalizeTableData(a.table) : null;
          if (tData && (tData.headers.length > 0 || tData.rows.length > 0)) {
            const norm = (s: any) => String(s ?? "").trim().replace(/\s+/g, " ");
            const hStr = tData.headers.map(norm).join("|");
            const rStr = tData.rows.map((row: string[]) => row.map(norm).join(",")).join(";");
            tables.push(`tbl:h[${hStr}]r[${rStr}]`);
          } else if (a.content?.trim()) {
            tables.push(`tbl_content:${a.content.trim().replace(/\s+/g, " ")}`);
          }
        }
      }
    }
    return tables;
  };

  const tbl1 = getTables(mcq1);
  const tbl2 = getTables(mcq2);
  for (const t of tbl1) {
    if (tbl2.includes(t)) return true;
  }

  // 4. Extract text attachments from both MCQs
  const getTexts = (mcq: any) => {
    const texts: string[] = [];
    if (Array.isArray(mcq.attachments)) {
      for (const a of mcq.attachments) {
        if (isTextAttachment(a)) {
          const text = (a.content || a.caption || "").trim().replace(/\s+/g, " ");
          if (text) texts.push(text);
        }
      }
    }
    return texts;
  };

  const txt1 = getTexts(mcq1);
  const txt2 = getTexts(mcq2);
  for (const t of txt1) {
    if (txt2.includes(t)) return true;
  }

  // 5. If direct contexts match and are non-empty
  if (hasMatchingCtx && ctx1.length > 0) {
    return true;
  }

  return false;
}

/**
 * Computes a composite stimulus key for a COMBINED MCQ.
 */
function getMcqStimulusKey(mcqItem: any): string | null {
  if (!mcqItem) return null;

  const directContext = (mcqItem.questionContext?.text || mcqItem.context || "").trim().replace(/\s+/g, " ");

  const attSignatures: string[] = [];
  if (Array.isArray(mcqItem.attachments) && mcqItem.attachments.length > 0) {
    for (const a of mcqItem.attachments) {
      const sig = getAttachmentSignature(a);
      if (sig) {
        attSignatures.push(sig);
      }
    }
    attSignatures.sort();
  }

  if (attSignatures.length > 0 && directContext) {
    return `ctx:${directContext}&&att:${attSignatures.join("||")}`;
  }
  if (attSignatures.length > 0) {
    return `att:${attSignatures.join("||")}`;
  }
  if (directContext) {
    return `ctx:${directContext}`;
  }

  return null;
}

import { PaperBlock, isBlockCompletelyHidden, isSingleEnglishSubjectPaper, splitPassageForPagination, type SectionSlotMoveInfo } from "../../../types";

interface BuilderCanvasProps {
  paperId?: string;
  paper?: any;
}

export const BuilderCanvas: React.FC<BuilderCanvasProps> = ({ paperId: propPaperId, paper: propPaper }) => {
  const storePaperId = useBuilderStore((state) => state.paperId);
  const paperId = propPaperId || storePaperId;
  const zoom = useBuilderStore((state) => state.zoom);
  const settings = useBuilderStore((state) => state.settings);
  const canRemoveFooterBranding = useBuilderStore((state) => state.canRemoveFooterBranding);
  const effectiveShowAppBranding = canRemoveFooterBranding ? (settings.showAppBranding ?? true) : true;
  const activeSectionId = useBuilderStore((state) => state.activeSectionId);
  const activeSubSectionId = useBuilderStore((state) => state.activeSubSectionId);
  const isExporting = useBuilderStore((state) => state.isExporting);
  const dismissedSectionIds = useBuilderStore((state) => state.dismissedSectionIds || state.settings?.dismissedSectionIds || []);
  const dismissedSubSectionIds = useBuilderStore((state) => state.dismissedSubSectionIds || state.settings?.dismissedSubSectionIds || []);

  const { data: fetchedPaper } = useQuestionPaperById(paperId || "");
  const paperQuery = propPaper || fetchedPaper;
  const isPublished = (paperQuery?.status || (paperQuery as any)?.status) === "Published";
  const { data: statuses } = useQuestionPaperDistributionStatuses(paperId || "");

  const [measuredHeights, setMeasuredHeights] = useState<Record<string, number>>({});
  const [measuredSplitHeaders, setMeasuredSplitHeaders] = useState<Record<string, number>>({});
  const [measuredSeenParts, setMeasuredSeenParts] = useState<Record<string, Record<string, number>>>({});
  const [pageContentHeight, setPageContentHeight] = useState<number>(0);
  const [autoZoom, setAutoZoom] = useState(1);
  const mobileViewMode = useBuilderStore((state) => state.mobileViewMode);
  const setMobileViewMode = useBuilderStore((state) => state.setMobileViewMode);
  const [is100PercentZoom, setIs100PercentZoom] = useState(false);
  const [pinchZoom, setPinchZoom] = useState<number | null>(null);
  const [flowAltTarget, setFlowAltTarget] = useState<{
    primaryQuestionId: string;
    primaryQuestionContentId?: string;
    primaryQuestionType: QuestionTypeCode;
    subjectId: string;
    primaryMarks?: number | null;
    masterNumber?: number;
    distributionId?: string;
  } | null>(null);
  const setMcqOptionLayout = useBuilderStore((state) => state.setMcqOptionLayout);
  const setMcqStatementLayout = useBuilderStore((state) => state.setMcqStatementLayout);
  const { mutate: removeQuestion } = useRemoveQuestion();
  const router = useRouter();

  const initialPinchDistRef = useRef<number | null>(null);
  const initialPinchZoomRef = useRef<number>(1);
  const measureContainerRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const dims = PAPER_DIMENSIONS[settings.paperSize as keyof typeof PAPER_DIMENSIONS] || PAPER_DIMENSIONS.A4;
  const canvasWidth = settings.paperOrientation === "portrait" ? dims.w : dims.h;
  const canvasMinHeight = settings.paperOrientation === "portrait" ? dims.h : dims.w;

  useLayoutEffect(() => {
    if (zoom !== "auto" || !containerRef.current) return;
    
    // The parent element (main tag) dictates the available width
    const parent = containerRef.current.parentElement;
    if (!parent) return;

    const updateZoom = () => {
      if (!containerRef.current) return;
      const width = containerRef.current.clientWidth;
      if (!width) return;
      // 1mm = 3.779527559px
      const canvasPx = canvasWidth * 3.78; 
      // Responsive padding matching container (p-3 sm:p-6 md:p-8)
      const padding = width >= 768 ? 64 : width >= 640 ? 48 : 24;
      const availableWidth = Math.max(100, width - padding - 4); // 4px buffer for subpixel/border rounding
      let calculatedZoom = availableWidth / canvasPx;
      
      // Don't scale up past 100% on huge screens in auto mode
      if (calculatedZoom > 1) calculatedZoom = 1;
      // Allow full down-scaling on mobile so it always fits 100%
      if (calculatedZoom < 0.1) calculatedZoom = 0.1;
      
      setAutoZoom(calculatedZoom);
    };

    // Calculate synchronously on mount to avoid delay/layout flashes
    updateZoom();

    const observer = new ResizeObserver(updateZoom);
    observer.observe(parent);
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }
    return () => observer.disconnect();
  }, [zoom, canvasWidth, mobileViewMode]);

  const effectiveZoom = pinchZoom !== null ? pinchZoom : is100PercentZoom ? 1 : (zoom === "auto" ? autoZoom : zoom);
  const zoomFactor = effectiveZoom;
  const effectiveZoomRef = useRef(effectiveZoom);
  effectiveZoomRef.current = effectiveZoom;

  const setEffectiveZoom = useBuilderStore((state) => state.setEffectiveZoom);
  useEffect(() => {
    setEffectiveZoom(effectiveZoom);
  }, [effectiveZoom, setEffectiveZoom]);

  // Reset pinch zoom when switching between Smart Edit and Print View
  useEffect(() => {
    setPinchZoom(null);
    setIs100PercentZoom(false);
  }, [mobileViewMode]);

  // ── 2-Finger Touch Pinch-to-Zoom Gesture Listener on Print Sheet ──
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        const touch1 = e.touches[0];
        const touch2 = e.touches[1];
        if (touch1 && touch2) {
          const dist = Math.hypot(touch1.clientX - touch2.clientX, touch1.clientY - touch2.clientY);
          initialPinchDistRef.current = dist;
          initialPinchZoomRef.current = effectiveZoomRef.current;
        }
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && initialPinchDistRef.current) {
        if (e.cancelable) e.preventDefault();
        const touch1 = e.touches[0];
        const touch2 = e.touches[1];
        if (touch1 && touch2) {
          const currentDist = Math.hypot(touch1.clientX - touch2.clientX, touch1.clientY - touch2.clientY);
          const scale = currentDist / initialPinchDistRef.current;
          const calculated = Math.min(2.5, Math.max(0.3, initialPinchZoomRef.current * scale));
          setPinchZoom(calculated);
        }
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) {
        initialPinchDistRef.current = null;
      }
    };

    container.addEventListener("touchstart", onTouchStart, { passive: true });
    container.addEventListener("touchmove", onTouchMove, { passive: false });
    container.addEventListener("touchend", onTouchEnd, { passive: true });
    container.addEventListener("touchcancel", onTouchEnd, { passive: true });

    return () => {
      container.removeEventListener("touchstart", onTouchStart);
      container.removeEventListener("touchmove", onTouchMove);
      container.removeEventListener("touchend", onTouchEnd);
      container.removeEventListener("touchcancel", onTouchEnd);
    };
  }, []);

  // ── Ctrl + Mouse Wheel Zoom Listener (Preserves multi-page vertical scroll & focal anchor) ──
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const onWheel = (e: WheelEvent) => {
      // ONLY intercept when Ctrl or Meta key is held.
      // When scrolling normally without Ctrl, regular multi-page vertical scrolling works 100% uninterrupted!
      if (!e.ctrlKey && !e.metaKey) return;

      e.preventDefault();

      const currentScrollTop = container.scrollTop;
      const currentScrollHeight = container.scrollHeight;
      const scrollRatio = currentScrollHeight > 0 ? currentScrollTop / currentScrollHeight : 0;

      const { zoom, setZoom } = useBuilderStore.getState();
      const currentZoom = typeof zoom === "number" ? zoom : autoZoom;

      const delta = e.deltaY < 0 ? 0.08 : -0.08;
      const newZoom = Math.min(2.5, Math.max(0.3, +(currentZoom + delta).toFixed(2)));

      setZoom(newZoom);

      requestAnimationFrame(() => {
        if (container) {
          container.scrollTop = scrollRatio * container.scrollHeight;
        }
      });
    };

    container.addEventListener("wheel", onWheel, { passive: false });
    return () => container.removeEventListener("wheel", onWheel);
  }, [autoZoom]);

  const blocks = useMemo(() => {
    const isSingleEnglishSubject = isSingleEnglishSubjectPaper(paperQuery);

    // 1. If this paper has pre-generated blocks (e.g. Generated Sets), keep MCQ OMR numbering continuous
    if (settings.blocks && settings.blocks.length > 0) {
      let seqMcq = 0;
      return settings.blocks.map((b) => {
        if (b?.type === "header-full" || b?.type === "header-column") {
          return {
            ...b,
            data: {
              ...(b.data || {}),
              isEnglishPaper: isSingleEnglishSubject,
            },
          };
        }
        if (b?.type === "section-title") {
          return {
            ...b,
            data: {
              ...(b.data || {}),
              preferEnglishTitle: isSingleEnglishSubject,
            },
          };
        }
        if (b?.type !== "question-mcq" || !b?.data?.item) return b;
        const seqNum = ++seqMcq;
        return {
          ...b,
          data: {
            ...b.data,
            item: {
              ...b.data.item,
              omrNumber: seqNum,
            },
          },
        };
      });
    }

    // 2. Otherwise, dynamically generate blocks from relations
    if (!paperQuery) return [];
    const newBlocks: PaperBlock[] = [];
    const renderedQuestionIds = new Set<string>();
    const renderedPassageIds = new Map<string, number>();
    let globalWrittenNumber = 0;
    let globalMcqNumber = 0;
    let globalSectionIndex = 0;

    const isColumnHeader = settings.paperOrientation === "landscape" && settings.columns === 2;
    if (!isColumnHeader) {
      newBlocks.push({ id: "header-full", type: "header-full", data: { isEnglishPaper: isSingleEnglishSubject }, gap: 0 });
    } else {
      newBlocks.push({ id: "header-column", type: "header-column", data: { isEnglishPaper: isSingleEnglishSubject }, gap: 0 });
    }

    if (paperQuery.subjects?.length === 0) {
      newBlocks.push({ id: "empty", type: "empty", data: null, gap: 0 });
    }

    const topology = resolvePaperSlots(paperQuery, statuses ?? [], {
      dismissedSectionIds,
      dismissedSubSectionIds,
    });

    topology.subjects.forEach((resolvedSubject, subjectIdx) => {
      const subject = resolvedSubject.subject;
      if (paperQuery.subjects.length > 1) {
        newBlocks.push({
          id: `subj-${subject.id}`,
          type: "subject-title",
          data: {
            nameBn: subject.subject?.nameBn || subject.subjectName,
            nameEn: subject.subject?.nameEn,
            subjectTotal: subject.subjectTotal,
            isFirstSubject: subjectIdx === 0,
          },
          gap: 0,
        });
      }

      const subjectDistIds = new Set(subject.distributions?.map((d: any) => d.id) || []);
      const subjectSectionIds = new Set(
        resolvedSubject.sections.map((s) => s.section.id)
      );
      const subjectSubSectionIds = new Set(
        resolvedSubject.sections.flatMap((s) => s.subSections.map((sub) => sub.subSection.id))
      );

      const subjectQuestions = (paperQuery.questions || []).filter((q: any) => {
        if (q.distributionId) return subjectDistIds.has(q.distributionId);
        if (q.subSectionId && subjectSubSectionIds.has(q.subSectionId)) return true;
        if (q.sectionId && subjectSectionIds.has(q.sectionId)) return true;
        return false;
      });

      const renderSlot = (
        slot: ResolvedSlot,
        nav?: {
          prevSub?: any;
          nextSub?: any;
          subTitle?: string;
          showAction?: boolean;
          sectionSlotMove?: SectionSlotMoveInfo;
        }
      ) => {
        const slotStartIdx = newBlocks.length;
        const dist = slot.dist;
        const statusInfo = statuses?.find((s: any) => s.distributionId === dist.id);
        const questions = subjectQuestions
          .filter((q: any) => {
            if (renderedQuestionIds.has(q.id)) return false;
            if (q.distributionId !== dist.id) return false;

            if (slot.mode === "SUBSECTION_SHARED" && slot.subSectionId) {
              return q.subSectionId === slot.subSectionId;
            }
            if (slot.mode === "SUBSECTION_DEDICATED" && slot.subSectionId) {
              return q.subSectionId === slot.subSectionId || (!q.subSectionId && (!slot.sectionId || q.sectionId === slot.sectionId || !q.sectionId));
            }
            if (slot.sectionId) {
              return (q.sectionId === slot.sectionId && !q.subSectionId) || (!q.sectionId && !q.subSectionId);
            }
            return true;
          })
          .sort((a: any, b: any) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0));

        const siblingQuestions = questions.map((q: any, i: number) => ({
          id: q.id,
          orderIndex: q.orderIndex ?? i,
        }));

        const totalProvided = slot.distTotalQuestions;
        const attemptCount = slot.slotAttemptCount;
        const isCs = slot.isCs;
        const isSa = slot.isSa;
        const isCq = slot.isCq;
        const isMcq = slot.isMcq;

        const subPrefix = slot.subSectionId ? `-sub-${slot.subSectionId}` : (slot.sectionId ? `-sec-${slot.sectionId}` : "");

        if (slot.showDistTitle && questions.length > 0) {
          newBlocks.push({
            id: `dist-${dist.id}${subPrefix}`,
            type: "dist-title",
            data: {
              dist,
              subTitle: nav?.subTitle,
              statusInfo,
              attemptCount,
              totalProvided,
              questionsLen: questions.length,
              isCq,
              isMcq,
              isCs,
              isSa,
              isSharedQuestionType: slot.mode === "SUBSECTION_SHARED",
              showMarks: slot.marksPlacement === "DISTRIBUTION",
              instructionText: slot.distInstruction,
            },
            gap: 0
          });
        }

        let essenceIdx = 0;
        let poemIdx = 0;
        let summaryIdx = 0;
        let paragraphIdx = 0;
        let amplificationIdx = 0;
        let shortAnswerIdx = 0;
        let letterIdx = 0;
        let applicationIdx = 0;
        let newsReportIdx = 0;
        let essayIdx = 0;
        let makeSentencesIdx = 0;
        let numberInWordsIdx = 0;
        let wordMeaningIdx = 0;
        let poemEssenceIdx = 0;
        let formFillupIdx = 0;
        let proseEssenceIdx = 0;
        let juktobornoIdx = 0;
        let ekKothayProkashIdx = 0;
        let oppositeWordIdx = 0;
        let genderChangeIdx = 0;
        let synonymIdx = 0;
        let sadhuToCholitoIdx = 0;
        let podNirnoyIdx = 0;
        let verbTenseIdx = 0;
        let partsOfSpeechIdx = 0;
        let rightFormOfVerbIdx = 0;
        let changingSentenceIdx = 0;
        let tagQuestionIdx = 0;
        let suffixPrefixIdx = 0;
        let appropriatePrepositionIdx = 0;
        let connectorIdx = 0;
        let emailIdx = 0;
        let fillInTheBlanksWithCluesIdx = 0;
        let fillInTheBlanksWithoutCluesIdx = 0;
        let danBamMilkoronIdx = 0;
        let rearrangeIdx = 0;
        let substitutionTableIdx = 0;
        let punctuationIdx = 0;
        let shortCompositionIdx = 0;
        let descriptiveQuestionIdx = 0;
        let shuddhoAshuddhoIdx = 0;
        let shortQuestionIdx = 0;
        let mathQuestionIdx = 0;
        let grammarQuestionIdx = 0;
        let seenComprehensionIdx = 0;
        let unseenComprehensionIdx = 0;
        let poemQuestionIdx = 0;
        let storyQuestionIdx = 0;
        let storyIdx = 0;
        let dialogueIdx = 0;
        let makeQuestionIdx = 0;
        let pbqIdx = 0;
        let mcqIdx = 0;
        const totalMcqs = questions.filter((q: any) => q.mcq).length;
        const totalSeenComprehensions = questions.filter((q: any) => q.seenComprehension).length;
        const totalUnseenComprehensions = questions.filter((q: any) => q.unseenComprehension).length;
        const totalPoemQuestions = questions.filter((q: any) => q.poemQuestion).length;
        const totalStoryQuestions = questions.filter((q: any) => q.storyQuestion).length;
        const totalStories = questions.filter((q: any) => q.story).length;
        const totalDialogues = questions.filter((q: any) => q.dialogue).length;
        const totalMathQuestions = questions.filter((q: any) => q.mathQuestion).length;
        const totalGrammarQuestions = questions.filter((q: any) => q.grammarQuestion).length;
        const totalEssences = questions.filter((q: any) => q.essence).length;
        const totalPoemEssences = questions.filter((q: any) => q.poemEssence).length;
        const totalFormFillups = questions.filter((q: any) => q.formFillup).length;
        const totalShuddhoAshuddhos = questions.filter((q: any) => q.shuddhoAshuddho).length;
        const totalProseEssences = questions.filter((q: any) => q.proseEssence).length;
        const totalPodNirnoys = questions.filter((q: any) => q.podNirnoy).length;
        const totalVerbTenses = questions.filter((q: any) => q.verbTense).length;
        const totalPoems = questions.filter((q: any) => q.poem).length;
        const totalSummaries = questions.filter((q: any) => q.summary).length;
        const totalParagraphs = questions.filter((q: any) => q.paragraph).length;
        const totalAmplifications = questions.filter((q: any) => q.amplification || q.thoughtExpansion).length;
        const totalShortAnswers = questions.filter((q: any) => q.shortAnswer).length;
        const totalDescriptiveQuestions = questions.filter((q: any) => q.descriptiveQuestion).length;
        const totalShortQuestions = questions.filter((q: any) => q.shortQuestion).length;
        const totalMakeQuestions = questions.filter((q: any) => q.makeQuestion).length;
        const totalLetters = questions.filter((q: any) => q.letter).length;
        const totalApplications = questions.filter((q: any) => q.application).length;
        const totalEmails = questions.filter((q: any) => q.email).length;
        const totalNewsReports = questions.filter((q: any) => q.newsReport).length;
        const totalEssays = questions.filter((q: any) => q.essay).length;
        const totalMakeSentences = questions.filter((q: any) => q.makeSentences).length;
        const totalNumberInWords = questions.filter((q: any) => q.numberInWords).length;
        const totalWordMeanings = questions.filter((q: any) => q.wordMeaning).length;
        const totalJuktobornos = questions.filter((q: any) => q.juktoborno).length;
        const totalEkKothayProkash = questions.filter((q: any) => q.ekKothayProkash).length;
        const totalOppositeWords = questions.filter((q: any) => q.oppositeWord).length;
        const totalGenderChanges = questions.filter((q: any) => q.genderChange).length;
        const totalSynonyms = questions.filter((q: any) => q.synonym).length;
        const totalSadhuToCholitos = questions.filter((q: any) => q.sadhuToCholito).length;
        const totalPartsOfSpeech = questions.filter((q: any) => q.partsOfSpeech).length;
        const totalRightFormOfVerbs = questions.filter((q: any) => q.rightFormOfVerb).length;
        const totalChangingSentences = questions.filter((q: any) => q.changingSentence).length;
        const totalTagQuestions = questions.filter((q: any) => q.tagQuestion).length;
        const totalSuffixPrefixes = questions.filter((q: any) => q.suffixPrefix).length;
        const totalAppropriatePrepositions = questions.filter((q: any) => q.appropriatePreposition).length;
        const totalConnectors = questions.filter((q: any) => q.connector).length;
        const totalFillInTheBlanksWithClues = questions.filter((q: any) => q.fillInTheBlanksWithClues).length;
        const totalFillInTheBlanksWithoutClues = questions.filter((q: any) => q.fillInTheBlanksWithoutClues).length;
        const totalDanBamMilkorons = questions.filter((q: any) => q.danBamMilkoron).length;
        const totalRearranges = questions.filter((q: any) => q.rearrange).length;
        const totalSubstitutionTables = questions.filter((q: any) => q.substitutionTable).length;
        const totalPunctuation = questions.filter((q: any) => q.punctuation).length;
        const totalShortCompositions = questions.filter((q: any) => q.shortComposition).length;
        const totalPbqs = questions.filter((q: any) => q.pbq).length;

        questions.forEach((q: any, idx: number) => {
          if (renderedQuestionIds.has(q.id)) return;
          renderedQuestionIds.add(q.id);
          const canMoveUp = idx > 0;
          const canMoveDown = idx < questions.length - 1;

          if (q.mcq) {
            const seqNumber = ++globalMcqNumber;
            let hideContext = false;
            let contextInstruction = "";

            const currMcq = q.mcq as any;
            const hasStimulus = hasMcqStimulus(currMcq);

            if (hasStimulus && idx > 0) {
              const prevMcq = questions[idx - 1]?.mcq as any;
              if (prevMcq && areMcqStimuliMatching(currMcq, prevMcq)) {
                hideContext = true;
              }
            }

            if (hasStimulus && !hideContext) {
              let sharedCount = 1;
              for (let j = idx + 1; j < questions.length; j++) {
                const nextMcq = questions[j]?.mcq as any;
                if (!nextMcq) break;
                if (areMcqStimuliMatching(currMcq, nextMcq)) {
                  sharedCount++;
                } else {
                  break;
                }
              }

              const isCombined = (currMcq?.type || "").toUpperCase() === "COMBINED";
              if (sharedCount > 1 || isCombined) {
                const startNumBn = toBengaliDigits(seqNumber);
                if (sharedCount === 1) {
                  contextInstruction = `নিচের উদ্দীপকের আলোকে ${startNumBn} নং প্রশ্নের উত্তর দাও:`;
                } else if (sharedCount === 2) {
                  const endNumBn = toBengaliDigits(seqNumber + 1);
                  contextInstruction = `নিচের উদ্দীপকের আলোকে ${startNumBn} ও ${endNumBn} নং প্রশ্নগুলোর উত্তর দাও:`;
                } else {
                  const endNumBn = toBengaliDigits(seqNumber + sharedCount - 1);
                  contextInstruction = `নিচের উদ্দীপকের আলোকে ${startNumBn} - ${endNumBn} নং প্রশ্নগুলোর উত্তর দাও:`;
                }
              }
            }

            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-mcq",
              data: {
                item: {
                  id: q.id,
                  type: "MCQ",
                  data: q.mcq,
                  orderIndex: idx,
                  omrNumber: seqNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  distributionId: dist.id,
                  paperId,
                },
                hideContext,
                contextInstruction
              },
              gap: mcqIdx === totalMcqs - 1 ? 4 : 0
            });
            mcqIdx++;
          }
          if (q.cq) {
            globalWrittenNumber++;
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-cq",
              data: {
                item: {
                  id: q.id,
                  type: "CQ",
                  data: q.cq,
                  orderIndex: idx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  distributionId: dist.id,
                  distribution: dist,
                  markDistribution: dist.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: 4
            });
          }
          if (q.cs) {
            globalWrittenNumber++;
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-cs",
              data: {
                item: {
                  id: q.id,
                  type: "CS",
                  data: q.cs,
                  orderIndex: idx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  distributionId: dist.id,
                  distribution: dist,
                  markDistribution: dist.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: 4
            });
          }
          if (q.pbq) {
            if (pbqIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-pbq",
              data: {
                item: {
                  id: q.id,
                  type: "PBQ",
                  data: q.pbq,
                  orderIndex: pbqIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstPbq: pbqIdx === 0,
                  totalQuestions: totalPbqs,
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? statusInfo?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "",
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: pbqIdx === totalPbqs - 1 ? 4 : 0
            });
            pbqIdx++;
          }
          if (q.seenComprehension) {
            const passageId = q.seenComprehension.id;
            const previousOccurrenceNumber = renderedPassageIds.get(passageId);
            const isPassageRepeated = previousOccurrenceNumber !== undefined;

            const itemQuestions = Array.isArray(q.seenComprehension.questions) ? q.seenComprehension.questions : [];
            const distinctGroupCount = new Set(itemQuestions.map((sq: any) => sq.groupNumber || 1)).size || 1;

            const startQuestionNum = globalWrittenNumber + 1;
            globalWrittenNumber += distinctGroupCount;

            if (!isPassageRepeated) {
              renderedPassageIds.set(passageId, startQuestionNum);
            }

            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-seen-comprehension",
              data: {
                item: {
                  id: q.id,
                  type: q.seenComprehension.comprehensionType || "SEEN_COMPREHENSION_1",
                  data: q.seenComprehension,
                  seenComprehension: q.seenComprehension,
                  selectedSubQuestionIds: q.selectedSubQuestionIds || [],
                  orderIndex: seenComprehensionIdx,
                  masterNumber: startQuestionNum,
                  startQuestionNumber: startQuestionNum,
                  distinctGroupCount,
                  isPassageRepeated,
                  firstOccurrenceNumber: previousOccurrenceNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstComprehension: !isPassageRepeated,
                  totalQuestions: totalSeenComprehensions,
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? statusInfo?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "",
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: seenComprehensionIdx === totalSeenComprehensions - 1 ? 4 : 0
            });
            seenComprehensionIdx++;
          }
          if (q.unseenComprehension) {
            const passageId = q.unseenComprehension.id;
            const previousOccurrenceNumber = renderedPassageIds.get(passageId);
            const isPassageRepeated = previousOccurrenceNumber !== undefined;

            const itemQuestions = Array.isArray(q.unseenComprehension.questions) ? q.unseenComprehension.questions : [];
            const distinctGroupCount = new Set(itemQuestions.map((sq: any) => sq.groupNumber || 1)).size || 1;

            const startQuestionNum = globalWrittenNumber + 1;
            globalWrittenNumber += distinctGroupCount;

            if (!isPassageRepeated) {
              renderedPassageIds.set(passageId, startQuestionNum);
            }

            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-unseen-comprehension",
              data: {
                item: {
                  id: q.id,
                  type: "UNSEEN_COMPREHENSION",
                  data: q.unseenComprehension,
                  unseenComprehension: q.unseenComprehension,
                  selectedSubQuestionIds: q.selectedSubQuestionIds || [],
                  orderIndex: unseenComprehensionIdx,
                  masterNumber: startQuestionNum,
                  startQuestionNumber: startQuestionNum,
                  distinctGroupCount,
                  isPassageRepeated,
                  firstOccurrenceNumber: previousOccurrenceNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstComprehension: !isPassageRepeated,
                  totalQuestions: totalUnseenComprehensions,
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? statusInfo?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "",
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: unseenComprehensionIdx === totalUnseenComprehensions - 1 ? 4 : 0,
            });
            unseenComprehensionIdx++;
          }
          if (q.poemQuestion) {
            if (poemQuestionIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-poem-question",
              data: {
                item: {
                  id: q.id,
                  type: "POEM_QUESTION",
                  data: q.poemQuestion,
                  orderIndex: poemQuestionIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstPoemQuestion: poemQuestionIdx === 0,
                  totalQuestions: totalPoemQuestions,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "Answer any 5 of the following questions from poems:",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? statusInfo?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: poemQuestionIdx === totalPoemQuestions - 1 ? 4 : 0,
            });
            poemQuestionIdx++;
          }
          if (q.storyQuestion) {
            if (storyQuestionIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-story-question",
              data: {
                item: {
                  id: q.id,
                  type: "STORY_QUESTION",
                  data: q.storyQuestion,
                  orderIndex: storyQuestionIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstStoryQuestion: storyQuestionIdx === 0,
                  totalQuestions: totalStoryQuestions,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "Answer any 5 of the following questions from stories:",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? statusInfo?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: storyQuestionIdx === totalStoryQuestions - 1 ? 4 : 0,
            });
            storyQuestionIdx++;
          }
          if (q.story) {
            if (storyIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-story",
              data: {
                item: {
                  id: q.id,
                  type: "STORY",
                  data: q.story,
                  orderIndex: storyIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstStory: storyIdx === 0,
                  totalQuestions: totalStories,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "Read the beginning of a story. Add at least ten new sentences to complete the story:",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? statusInfo?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: storyIdx === totalStories - 1 ? 4 : 0,
            });
            storyIdx++;
          }
          if (q.dialogue) {
            if (dialogueIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-dialogue",
              data: {
                item: {
                  id: q.id,
                  type: "DIALOGUE",
                  data: q.dialogue,
                  orderIndex: dialogueIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstDialogue: dialogueIdx === 0,
                  totalQuestions: totalDialogues,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "Write a dialogue on any one of the following:",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? statusInfo?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: dialogueIdx === totalDialogues - 1 ? 4 : 0,
            });
            dialogueIdx++;
          }
          if (q.shortAnswer) {
            if (shortAnswerIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-short",
              data: {
                item: {
                  id: q.id,
                  type: "SA",
                  data: q.shortAnswer,
                  orderIndex: shortAnswerIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstShortAnswer: shortAnswerIdx === 0,
                  totalQuestions: totalShortAnswers,
                  attemptCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? statusInfo?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: shortAnswerIdx === totalShortAnswers - 1 ? 4 : 0
            });
            shortAnswerIdx++;
          }
          if (q.descriptiveQuestion) {
            if (descriptiveQuestionIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-descriptive-question",
              data: {
                item: {
                  id: q.id,
                  type: "DESCRIPTIVE_QUESTION",
                  data: q.descriptiveQuestion,
                  orderIndex: descriptiveQuestionIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstDescriptiveQuestion: descriptiveQuestionIdx === 0,
                  totalQuestions: totalDescriptiveQuestions,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "রচনামূলক প্রশ্ন",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? statusInfo?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: descriptiveQuestionIdx === totalDescriptiveQuestions - 1 ? 4 : 0
            });
            descriptiveQuestionIdx++;
          }
          if (q.shuddhoAshuddho) {
            if (shuddhoAshuddhoIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-shuddho-ashuddho",
              data: {
                item: {
                  id: q.id,
                  type: "SHUDDHO_ASHUDDHO",
                  data: q.shuddhoAshuddho,
                  orderIndex: shuddhoAshuddhoIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstShuddhoAshuddho: shuddhoAshuddhoIdx === 0,
                  totalQuestions: totalShuddhoAshuddhos,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "শুদ্ধ অশুদ্ধ নির্ণয়",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? statusInfo?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: shuddhoAshuddhoIdx === totalShuddhoAshuddhos - 1 ? 4 : 0
            });
            shuddhoAshuddhoIdx++;
          }
          if (q.shortQuestion) {
            if (shortQuestionIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-short-question",
              data: {
                item: {
                  id: q.id,
                  type: "SHORT_QUESTION",
                  data: q.shortQuestion,
                  orderIndex: shortQuestionIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstShortQuestion: shortQuestionIdx === 0,
                  totalQuestions: totalShortQuestions,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "সংক্ষিপ্ত প্রশ্ন",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? statusInfo?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: shortQuestionIdx === totalShortQuestions - 1 ? 4 : 0
            });
            shortQuestionIdx++;
          }
          if (q.makeQuestion) {
            if (makeQuestionIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-make-question",
              data: {
                item: {
                  id: q.id,
                  type: "MAKE_QUESTION",
                  data: q.makeQuestion,
                  orderIndex: makeQuestionIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstMakeQuestion: makeQuestionIdx === 0,
                  totalQuestions: totalMakeQuestions,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "Make WH questions from the following statements:",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? statusInfo?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: makeQuestionIdx === totalMakeQuestions - 1 ? 4 : 0
            });
            makeQuestionIdx++;
          }
          if (q.essence) {
            if (essenceIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-essence",
              data: {
                item: {
                  id: q.id,
                  type: "ESSENCE",
                  data: q.essence,
                  orderIndex: essenceIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstEssence: essenceIdx === 0,
                  totalQuestions: totalEssences,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "সারমর্ম লেখো:",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? (statusInfo as any)?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: essenceIdx === totalEssences - 1 ? 4 : 0,
            });
            essenceIdx++;
          }
          if (q.poem) {
            if (poemIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-poem",
              data: {
                item: {
                  id: q.id,
                  type: "POEM",
                  data: q.poem,
                  orderIndex: poemIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstPoem: poemIdx === 0,
                  totalQuestions: totalPoems,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? (statusInfo as any)?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: poemIdx === totalPoems - 1 ? 4 : 0,
            });
            poemIdx++;
          }
          if (q.summary) {
            if (summaryIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-summary",
              data: {
                item: {
                  id: q.id,
                  type: "SUMMARY",
                  data: q.summary,
                  orderIndex: summaryIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstSummary: summaryIdx === 0,
                  totalQuestions: totalSummaries,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? (statusInfo as any)?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: summaryIdx === totalSummaries - 1 ? 4 : 0,
            });
            summaryIdx++;
          }
          if (q.paragraph) {
            if (paragraphIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-paragraph",
              data: { 
                item: { 
                  id: q.id, 
                  type: "PARAGRAPH", 
                  data: q.paragraph, 
                  orderIndex: paragraphIdx, 
                  masterNumber: globalWrittenNumber, 
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstParagraph: paragraphIdx === 0, 
                  totalQuestions: totalParagraphs, 
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "অনুচ্ছেদ লিখ",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? (statusInfo as any)?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                } 
              },
              gap: paragraphIdx === totalParagraphs - 1 ? 4 : 0
            });
            paragraphIdx++;
          }
          const resolvedThoughtExpansion = q.thoughtExpansion;
          if (resolvedThoughtExpansion) {
            if (amplificationIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-amplification",
              data: {
                item: {
                  id: q.id,
                  type: "THOUGHT_EXPANSION",
                  data: resolvedThoughtExpansion,
                  orderIndex: amplificationIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstAmplification: amplificationIdx === 0,
                  totalQuestions: totalAmplifications,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.nameBn || dist.questionTypeName || "ভাব-সম্প্রসারণ করো",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? (statusInfo as any)?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: amplificationIdx === totalAmplifications - 1 ? 4 : 0
            });
            amplificationIdx++;
          }
          if (q.letter) {
            if (letterIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-letter",
              data: {
                item: {
                  id: q.id,
                  type: "LETTER",
                  data: q.letter,
                  orderIndex: letterIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstLetter: letterIdx === 0,
                  totalQuestions: totalLetters,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? (statusInfo as any)?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: letterIdx === totalLetters - 1 ? 4 : 0,
            });
            letterIdx++;
          }
          if (q.application) {
            if (applicationIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-application",
              data: {
                item: {
                  id: q.id,
                  type: "APPLICATION",
                  data: q.application,
                  orderIndex: applicationIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstApplication: applicationIdx === 0,
                  totalQuestions: totalApplications,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? (statusInfo as any)?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: applicationIdx === totalApplications - 1 ? 4 : 0,
            });
            applicationIdx++;
          }
          if (q.newsReport) {
            if (newsReportIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-news-report",
              data: {
                item: {
                  id: q.id,
                  type: "NEWS_REPORT",
                  data: q.newsReport,
                  orderIndex: newsReportIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstNewsReport: newsReportIdx === 0,
                  totalQuestions: totalNewsReports,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? (statusInfo as any)?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: newsReportIdx === totalNewsReports - 1 ? 4 : 0,
            });
            newsReportIdx++;
          }
          if (q.essay) {
            if (essayIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-essay",
              data: {
                item: {
                  id: q.id,
                  type: "ESSAY",
                  data: q.essay,
                  orderIndex: essayIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstEssay: essayIdx === 0,
                  totalQuestions: totalEssays,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.nameBn || dist.questionTypeName || "প্রবন্ধ রচনা লিখ:",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? (statusInfo as any)?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: essayIdx === totalEssays - 1 ? 4 : 0,
            });
            essayIdx++;
          }
          if (q.makeSentences) {
            if (makeSentencesIdx === 0) {
              globalWrittenNumber++;
              const makeSentencesQuestions = questions.filter((item: any) => item.makeSentences);
              newBlocks.push({
                id: `ms-${dist.id || q.id}`,
                type: "question-make-sentence",
                data: {
                  item: {
                    id: dist.id || q.id,
                    type: "MAKE_SENTENCES",
                    words: makeSentencesQuestions.map((msQ: any, wIdx: number) => {
                      renderedQuestionIds.add(msQ.id);
                      return {
                        id: msQ.id,
                        data: msQ.makeSentences,
                        orderIndex: wIdx,
                        alternatives: msQ.alternatives || [],
                        assignedMarks: msQ.assignedMarks,
                        subjectId: subject.subjectId,
                      };
                    }),
                    masterNumber: globalWrittenNumber,
                    totalQuestions: makeSentencesQuestions.length,
                    attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                    marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                    questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionTypeName || "বাক্য রচনা করো:",
                    distributionId: dist.id,
                    distribution: dist,
                    markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                    subjectId: subject.subjectId,
                    paperId,
                  },
                },
                gap: 4,
              });
            }
            makeSentencesIdx++;
          }
          if (q.poemEssence) {
            if (poemEssenceIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-poem-essence",
              data: {
                item: {
                  id: q.id,
                  type: "POEM_ESSENCE",
                  data: q.poemEssence,
                  orderIndex: poemEssenceIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstPoemEssence: poemEssenceIdx === 0,
                  totalQuestions: totalPoemEssences,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "কবিতার মূলভাব লেখো:",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? (statusInfo as any)?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: poemEssenceIdx === totalPoemEssences - 1 ? 4 : 0,
            });
            poemEssenceIdx++;
          }
          if (q.formFillup) {
            if (formFillupIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-form-fillup",
              data: {
                item: {
                  id: q.id,
                  type: "FORM_FILLUP",
                  data: q.formFillup,
                  orderIndex: formFillupIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstFormFillup: formFillupIdx === 0,
                  totalQuestions: totalFormFillups,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? statusInfo?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: formFillupIdx === totalFormFillups - 1 ? 4 : 0,
            });
            formFillupIdx++;
          }
          if (q.proseEssence) {
            if (proseEssenceIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-prose-essence",
              data: {
                item: {
                  id: q.id,
                  type: "PROSE_ESSENCE",
                  data: q.proseEssence,
                  orderIndex: proseEssenceIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstProseEssence: proseEssenceIdx === 0,
                  totalQuestions: totalProseEssences,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "গদ্যাংশের মূলভাব লেখো:",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? (statusInfo as any)?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: proseEssenceIdx === totalProseEssences - 1 ? 4 : 0,
            });
            proseEssenceIdx++;
          }
          if (q.podNirnoy) {
            if (podNirnoyIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-pod-nirnoy",
              data: {
                item: {
                  id: q.id,
                  type: "POD_NIRNOY",
                  data: q.podNirnoy,
                  orderIndex: podNirnoyIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstPodNirnoy: podNirnoyIdx === 0,
                  totalQuestions: totalPodNirnoys,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "নিচের বাক্যগুলো থেকে পদ নির্ণয় করো:",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? statusInfo?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: podNirnoyIdx === totalPodNirnoys - 1 ? 4 : 0,
            });
            podNirnoyIdx++;
          }
          if (q.numberInWords) {
            if (numberInWordsIdx === 0) {
              globalWrittenNumber++;
              const numberInWordsQuestions = questions.filter((item: any) => item.numberInWords);
              newBlocks.push({
                id: `nw-${dist.id || q.id}`,
                type: "question-number-in-words",
                data: {
                  item: {
                    id: dist.id || q.id,
                    type: "NUMBER_IN_WORDS",
                    numbers: numberInWordsQuestions.map((nwQ: any, nIdx: number) => {
                      renderedQuestionIds.add(nwQ.id);
                      return {
                        id: nwQ.id,
                        data: nwQ.numberInWords,
                        orderIndex: nIdx,
                        alternatives: nwQ.alternatives || [],
                        assignedMarks: nwQ.assignedMarks,
                        subjectId: subject.subjectId,
                      };
                    }),
                    masterNumber: globalWrittenNumber,
                    totalQuestions: numberInWordsQuestions.length,
                    attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                    marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                    questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameEn || dist.questionTypeName || "Write the following numbers in words:",
                    distributionId: dist.id,
                    distribution: dist,
                    markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                    subjectId: subject.subjectId,
                    paperId,
                  },
                },
                gap: 4,
              });
            }
            numberInWordsIdx++;
          }
          if (q.wordMeaning) {
            if (wordMeaningIdx === 0) {
              globalWrittenNumber++;
              const wordMeaningQuestions = questions.filter((item: any) => item.wordMeaning);
              newBlocks.push({
                id: `wm-${dist.id || q.id}`,
                type: "question-word-meaning",
                data: {
                  item: {
                    id: dist.id || q.id,
                    type: "WORD_MEANING",
                    words: wordMeaningQuestions.map((wmQ: any, wIdx: number) => {
                      renderedQuestionIds.add(wmQ.id);
                      return {
                        id: wmQ.id,
                        data: wmQ.wordMeaning,
                        orderIndex: wIdx,
                        alternatives: wmQ.alternatives || [],
                        assignedMarks: wmQ.assignedMarks,
                        subjectId: subject.subjectId,
                      };
                    }),
                    masterNumber: globalWrittenNumber,
                    totalQuestions: wordMeaningQuestions.length,
                    attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                    marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                    questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionTypeName || "শব্দার্থ লেখো:",
                    distributionId: dist.id,
                    distribution: dist,
                    markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                    subjectId: subject.subjectId,
                    paperId,
                  },
                },
                gap: 4,
              });
            }
            wordMeaningIdx++;
          }
          if (q.juktoborno) {
            if (juktobornoIdx === 0) {
              globalWrittenNumber++;
              const juktobornoQuestions = questions.filter((item: any) => item.juktoborno);
              newBlocks.push({
                id: `jb-${dist.id || q.id}`,
                type: "question-juktoborno",
                data: {
                  item: {
                    id: dist.id || q.id,
                    type: "JUKTOBORNO",
                    words: juktobornoQuestions.map((jbQ: any, wIdx: number) => {
                      renderedQuestionIds.add(jbQ.id);
                      return {
                        id: jbQ.id,
                        data: jbQ.juktoborno,
                        orderIndex: wIdx,
                        alternatives: jbQ.alternatives || [],
                        assignedMarks: jbQ.assignedMarks,
                        subjectId: subject.subjectId,
                      };
                    }),
                    masterNumber: globalWrittenNumber,
                    totalQuestions: juktobornoQuestions.length,
                    attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                    marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                    questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionTypeName || "যুক্তবর্ণ ভেঙে শব্দ ও বাক্য গঠন করো:",
                    distributionId: dist.id,
                    distribution: dist,
                    markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                    subjectId: subject.subjectId,
                    paperId,
                  },
                },
                gap: 4,
              });
            }
            juktobornoIdx++;
          }
          if (q.ekKothayProkash) {
            if (ekKothayProkashIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-ek-kothay-prokash",
              data: {
                item: {
                  id: q.id,
                  type: "EK_KOTHAY_PROKASH",
                  data: q.ekKothayProkash,
                  orderIndex: ekKothayProkashIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstEkKothayProkash: ekKothayProkashIdx === 0,
                  totalQuestions: totalEkKothayProkash,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionTypeName || "এক কথায় প্রকাশ করো:",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? statusInfo?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: ekKothayProkashIdx === totalEkKothayProkash - 1 ? 4 : 0
            });
            ekKothayProkashIdx++;
          }
          if (q.oppositeWord) {
            if (oppositeWordIdx === 0) {
              globalWrittenNumber++;
              const oppositeWordQuestions = questions.filter((item: any) => item.oppositeWord);
              newBlocks.push({
                id: `ow-${dist.id || q.id}`,
                type: "question-opposite-word",
                data: {
                  item: {
                    id: dist.id || q.id,
                    type: "OPPOSITE_WORD",
                    words: oppositeWordQuestions.map((owQ: any, wIdx: number) => {
                      renderedQuestionIds.add(owQ.id);
                      return {
                        id: owQ.id,
                        data: owQ.oppositeWord,
                        orderIndex: wIdx,
                        alternatives: owQ.alternatives || [],
                        assignedMarks: owQ.assignedMarks,
                        subjectId: subject.subjectId,
                      };
                    }),
                    masterNumber: globalWrittenNumber,
                    totalQuestions: oppositeWordQuestions.length,
                    attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                    marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                    questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionTypeName || "বিপরীত শব্দ লেখো:",
                    distributionId: dist.id,
                    distribution: dist,
                    markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                    subjectId: subject.subjectId,
                    paperId,
                  },
                },
                gap: 4,
              });
            }
            oppositeWordIdx++;
          }
          if (q.genderChange) {
            if (genderChangeIdx === 0) {
              globalWrittenNumber++;
              const genderChangeQuestions = questions.filter((item: any) => item.genderChange);
              newBlocks.push({
                id: `gc-${dist.id || q.id}`,
                type: "question-gender-change",
                data: {
                  item: {
                    id: dist.id || q.id,
                    type: "GENDER_CHANGE",
                    words: genderChangeQuestions.map((gcQ: any, wIdx: number) => {
                      renderedQuestionIds.add(gcQ.id);
                      return {
                        id: gcQ.id,
                        data: gcQ.genderChange,
                        orderIndex: wIdx,
                        alternatives: gcQ.alternatives || [],
                        assignedMarks: gcQ.assignedMarks,
                        subjectId: subject.subjectId,
                      };
                    }),
                    masterNumber: globalWrittenNumber,
                    totalQuestions: genderChangeQuestions.length,
                    attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                    marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                    questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionTypeName || "লিঙ্গ পরিবর্তন করো:",
                    distributionId: dist.id,
                    distribution: dist,
                    markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                    subjectId: subject.subjectId,
                    paperId,
                  },
                },
                gap: 4,
              });
            }
            genderChangeIdx++;
          }
          if (q.synonym) {
            if (synonymIdx === 0) {
              globalWrittenNumber++;
              const synonymQuestions = questions.filter((item: any) => item.synonym);
              newBlocks.push({
                id: `syn-${dist.id || q.id}`,
                type: "question-synonym",
                data: {
                  item: {
                    id: dist.id || q.id,
                    type: "SYNONYM",
                    words: synonymQuestions.map((synQ: any, wIdx: number) => {
                      renderedQuestionIds.add(synQ.id);
                      return {
                        id: synQ.id,
                        data: synQ.synonym,
                        orderIndex: wIdx,
                        alternatives: synQ.alternatives || [],
                        assignedMarks: synQ.assignedMarks,
                        subjectId: subject.subjectId,
                      };
                    }),
                    masterNumber: globalWrittenNumber,
                    totalQuestions: synonymQuestions.length,
                    attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                    marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                    questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionTypeName || "সমার্থক শব্দ লেখো:",
                    distributionId: dist.id,
                    distribution: dist,
                    markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                    subjectId: subject.subjectId,
                    paperId,
                  },
                },
                gap: 4,
              });
            }
            synonymIdx++;
          }
          if (q.sadhuToCholito) {
            if (sadhuToCholitoIdx === 0) {
              globalWrittenNumber++;
              const sadhuToCholitoQuestions = questions.filter((item: any) => item.sadhuToCholito);
              newBlocks.push({
                id: `stc-${dist.id || q.id}`,
                type: "question-sadhu-to-cholito",
                data: {
                  item: {
                    id: dist.id || q.id,
                    type: "SADHU_TO_CHOLITO",
                    words: sadhuToCholitoQuestions.map((stcQ: any, wIdx: number) => {
                      renderedQuestionIds.add(stcQ.id);
                      return {
                        id: stcQ.id,
                        data: stcQ.sadhuToCholito,
                        orderIndex: wIdx,
                        alternatives: stcQ.alternatives || [],
                        assignedMarks: stcQ.assignedMarks,
                        subjectId: subject.subjectId,
                      };
                    }),
                    masterNumber: globalWrittenNumber,
                    totalQuestions: sadhuToCholitoQuestions.length,
                    attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                    marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                    questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionTypeName || "সাধু থেকে চলিত রূপ লেখো:",
                    distributionId: dist.id,
                    distribution: dist,
                    markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                    subjectId: subject.subjectId,
                    paperId,
                  },
                },
                gap: 4,
              });
            }
            sadhuToCholitoIdx++;
          }
          if (q.verbTense) {
            if (verbTenseIdx === 0) {
              globalWrittenNumber++;
              const verbTenseQuestions = questions.filter((item: any) => item.verbTense);
              newBlocks.push({
                id: `vt-${dist.id || q.id}`,
                type: "question-verb-tense",
                data: {
                  item: {
                    id: dist.id || q.id,
                    type: "VERB_TENSE",
                    words: verbTenseQuestions.map((vtQ: any, wIdx: number) => {
                      renderedQuestionIds.add(vtQ.id);
                      return {
                        id: vtQ.id,
                        data: vtQ.verbTense,
                        orderIndex: wIdx,
                        alternatives: vtQ.alternatives || [],
                        assignedMarks: vtQ.assignedMarks,
                        subjectId: subject.subjectId,
                      };
                    }),
                    masterNumber: globalWrittenNumber,
                    totalQuestions: verbTenseQuestions.length,
                    attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                    marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                    questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionTypeName || "ক্রিয়াপদের কাল নির্ণয় করো:",
                    distributionId: dist.id,
                    distribution: dist,
                    markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                    subjectId: subject.subjectId,
                    paperId,
                  },
                },
                gap: 4,
              });
            }
            verbTenseIdx++;
          }
          if (q.partsOfSpeech) {
            if (partsOfSpeechIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-parts-of-speech",
              data: {
                item: {
                  id: q.id,
                  type: "PARTS_OF_SPEECH",
                  data: q.partsOfSpeech,
                  orderIndex: partsOfSpeechIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstPartsOfSpeech: partsOfSpeechIdx === 0,
                  totalQuestions: totalPartsOfSpeech,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "Read the following text and identify the parts of speech of the underlined words:",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? statusInfo?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: partsOfSpeechIdx === totalPartsOfSpeech - 1 ? 4 : 0,
            });
            partsOfSpeechIdx++;
          }
          if (q.rightFormOfVerb) {
            if (rightFormOfVerbIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-right-form-of-verb",
              data: {
                item: {
                  id: q.id,
                  type: "RIGHT_FORM_OF_VERBS",
                  data: q.rightFormOfVerb,
                  orderIndex: rightFormOfVerbIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstRightFormOfVerb: rightFormOfVerbIdx === 0,
                  totalQuestions: totalRightFormOfVerbs,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "Fill in the blanks with the correct form of the verbs given in the brackets:",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? statusInfo?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: rightFormOfVerbIdx === totalRightFormOfVerbs - 1 ? 4 : 0,
            });
            rightFormOfVerbIdx++;
          }
          if (q.changingSentence) {
            if (changingSentenceIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-changing-sentence",
              data: {
                item: {
                  id: q.id,
                  type: "CHANGING_SENTENCES",
                  data: q.changingSentence,
                  orderIndex: changingSentenceIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstChangingSentence: changingSentenceIdx === 0,
                  totalQuestions: totalChangingSentences,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "Change the sentences according to directions:",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? statusInfo?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: changingSentenceIdx === totalChangingSentences - 1 ? 4 : 0,
            });
            changingSentenceIdx++;
          }
          if (q.tagQuestion) {
            if (tagQuestionIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-tag-question",
              data: {
                item: {
                  id: q.id,
                  type: "TAG_QUESTION",
                  data: q.tagQuestion,
                  orderIndex: tagQuestionIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstTagQuestion: tagQuestionIdx === 0,
                  totalQuestions: totalTagQuestions,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "Make tag questions of these statements:",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? statusInfo?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: tagQuestionIdx === totalTagQuestions - 1 ? 4 : 0,
            });
            tagQuestionIdx++;
          }
          if (q.suffixPrefix) {
            if (suffixPrefixIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-suffix-prefix",
              data: {
                item: {
                  id: q.id,
                  type: "SUFFIX_PREFIX",
                  data: q.suffixPrefix,
                  orderIndex: suffixPrefixIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstSuffixPrefix: suffixPrefixIdx === 0,
                  totalQuestions: totalSuffixPrefixes,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "Complete the text adding suffixes, prefixes or the both with the root words given in the parenthesis:",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? statusInfo?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: suffixPrefixIdx === totalSuffixPrefixes - 1 ? 4 : 0,
            });
            suffixPrefixIdx++;
          }
          if (q.appropriatePreposition) {
            if (appropriatePrepositionIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-appropriate-preposition",
              data: {
                item: {
                  id: q.id,
                  type: "APPROPRIATE_PREPOSITION",
                  data: q.appropriatePreposition,
                  orderIndex: appropriatePrepositionIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstAppropriatePreposition: appropriatePrepositionIdx === 0,
                  totalQuestions: totalAppropriatePrepositions,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "Complete the text with suitable prepositions:",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? statusInfo?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: appropriatePrepositionIdx === totalAppropriatePrepositions - 1 ? 4 : 0,
            });
            appropriatePrepositionIdx++;
          }
          if (q.connector) {
            if (connectorIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-connector",
              data: {
                item: {
                  id: q.id,
                  type: "CONNECTOR",
                  data: q.connector,
                  orderIndex: connectorIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstConnector: connectorIdx === 0,
                  totalQuestions: totalConnectors,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "Complete the passage using suitable connectors:",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? statusInfo?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: connectorIdx === totalConnectors - 1 ? 4 : 0,
            });
            connectorIdx++;
          }
          if (q.email) {
            if (emailIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-email",
              data: {
                item: {
                  id: q.id,
                  type: "EMAIL",
                  data: q.email,
                  orderIndex: emailIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstEmail: emailIdx === 0,
                  totalQuestions: totalEmails,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "Write an e-mail on any one of the following:",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? (statusInfo as any)?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: emailIdx === totalEmails - 1 ? 4 : 0,
            });
            emailIdx++;
          }
          if (q.fillInTheBlanksWithClues) {
            if (fillInTheBlanksWithCluesIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-fill-in-the-blanks-with-clues",
              data: {
                item: {
                  id: q.id,
                  type: "FILL_IN_THE_BLANKS_WITH_CLUES",
                  data: q.fillInTheBlanksWithClues,
                  orderIndex: fillInTheBlanksWithCluesIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstFillInTheBlanksWithClues: fillInTheBlanksWithCluesIdx === 0,
                  totalQuestions: totalFillInTheBlanksWithClues,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "Fill in the blanks with the words from the box. You may need to change the forms of some words. You may use one word more than once:",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? statusInfo?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: fillInTheBlanksWithCluesIdx === totalFillInTheBlanksWithClues - 1 ? 4 : 0,
            });
            fillInTheBlanksWithCluesIdx++;
          }
          if (q.fillInTheBlanksWithoutClues) {
            if (fillInTheBlanksWithoutCluesIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-fill-in-the-blanks-without-clues",
              data: {
                item: {
                  id: q.id,
                  type: "FILL_IN_THE_BLANKS_WITHOUT_CLUES",
                  data: q.fillInTheBlanksWithoutClues,
                  orderIndex: fillInTheBlanksWithoutCluesIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstFillInTheBlanksWithoutClues: fillInTheBlanksWithoutCluesIdx === 0,
                  totalQuestions: totalFillInTheBlanksWithoutClues,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "উপযুক্ত শব্দ বসিয়ে শূন্যস্থান পূরণ করো:",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? statusInfo?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: fillInTheBlanksWithoutCluesIdx === totalFillInTheBlanksWithoutClues - 1 ? 4 : 0,
            });
            fillInTheBlanksWithoutCluesIdx++;
          }
          if (q.danBamMilkoron) {
            if (danBamMilkoronIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-dan-bam-milkoron",
              data: {
                item: {
                  id: q.id,
                  type: "DAN_BAM_MILKORON",
                  data: q.danBamMilkoron,
                  orderIndex: danBamMilkoronIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstDanBamMilkoron: danBamMilkoronIdx === 0,
                  totalQuestions: totalDanBamMilkorons,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "বাম পাশের বাক্যাংশের সাথে ডান পাশের বাক্যাংশ মিল করে বাক্য লেখো:",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? statusInfo?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  subjectName: dist.subjectName || statusInfo?.subjectName,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: danBamMilkoronIdx === totalDanBamMilkorons - 1 ? 4 : 0,
            });
            danBamMilkoronIdx++;
          }
          if (q.rearrange) {
            if (rearrangeIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-rearrange",
              data: {
                item: {
                  id: q.id,
                  type: "REARRANGE",
                  data: q.rearrange,
                  orderIndex: rearrangeIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstRearrange: rearrangeIdx === 0,
                  totalQuestions: totalRearranges,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "নিচের বাক্যগুলো সঠিকভাবে সাজিয়ে লেখো:",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? statusInfo?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  subjectName: dist.subjectName || statusInfo?.subjectName,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: rearrangeIdx === totalRearranges - 1 ? 4 : 0,
            });
            rearrangeIdx++;
          }
          if (q.substitutionTable) {
            if (substitutionTableIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-substitution-table",
              data: {
                item: {
                  id: q.id,
                  type: "SUBSTITUTION_TABLE",
                  data: q.substitutionTable,
                  orderIndex: substitutionTableIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstSubstitutionTable: substitutionTableIdx === 0,
                  totalQuestions: totalSubstitutionTables,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "Make meaningful sentences using parts of sentences given in the following substitution table:",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? statusInfo?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: substitutionTableIdx === totalSubstitutionTables - 1 ? 4 : 0,
            });
            substitutionTableIdx++;
          }
          if (q.punctuation) {
            if (punctuationIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-punctuation",
              data: {
                item: {
                  id: q.id,
                  type: "PUNCTUATION",
                  data: q.punctuation,
                  orderIndex: punctuationIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstPunctuation: punctuationIdx === 0,
                  totalQuestions: totalPunctuation,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "Use appropriate punctuation marks and capital letters where necessary in the following text:",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? statusInfo?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: punctuationIdx === totalPunctuation - 1 ? 4 : 0,
            });
            punctuationIdx++;
          }
          if (q.shortComposition) {
            if (shortCompositionIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-short-composition",
              data: {
                item: {
                  id: q.id,
                  type: "SHORT_COMPOSITION",
                  data: q.shortComposition,
                  orderIndex: shortCompositionIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstShortComposition: shortCompositionIdx === 0,
                  totalQuestions: totalShortCompositions,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "Write a short composition on the following topic:",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? (statusInfo as any)?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: shortCompositionIdx === totalShortCompositions - 1 ? 4 : 0,
            });
            shortCompositionIdx++;
          }
          if (q.mathQuestion) {
            if (mathQuestionIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-math-question",
              data: {
                item: {
                  id: q.id,
                  type: "MATH_QUESTION",
                  data: q.mathQuestion,
                  orderIndex: mathQuestionIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstMathQuestion: mathQuestionIdx === 0,
                  totalQuestions: totalMathQuestions,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "গণিত প্রশ্ন",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? statusInfo?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: mathQuestionIdx === totalMathQuestions - 1 ? 4 : 0,
            });
            mathQuestionIdx++;
          }
          if (q.grammarQuestion) {
            if (grammarQuestionIdx === 0) {
              globalWrittenNumber++;
            }
            newBlocks.push({
              id: `q-${q.id}`,
              type: "question-grammar-question",
              data: {
                item: {
                  id: q.id,
                  type: "GRAMMAR_QUESTION",
                  data: q.grammarQuestion,
                  orderIndex: grammarQuestionIdx,
                  masterNumber: globalWrittenNumber,
                  canMoveUp,
                  canMoveDown,
                  siblingQuestions,
                  isFirstGrammarQuestion: grammarQuestionIdx === 0,
                  totalQuestions: totalGrammarQuestions,
                  attemptCount: attemptCount ?? (statusInfo as any)?.questionsToAttempt ?? statusInfo?.targetCount,
                  marksPerQuestion: dist.marksPerQuestion ?? statusInfo?.marksPerQuestion,
                  questionTypeLabel: dist.questionTypeLabel || q.distribution?.questionTypeLabel || statusInfo?.questionTypeLabel || dist.questionType?.label || dist.questionType?.nameBn || dist.questionType?.nameEn || "ব্যাকরণ প্রশ্ন",
                  distributionId: dist.id,
                  distribution: dist,
                  renderMethod: dist.renderMethod ?? statusInfo?.renderMethod ?? 1,
                  markDistribution: dist.markDistribution ?? statusInfo?.markDistribution,
                  alternatives: q.alternatives || [],
                  subjectId: subject.subjectId,
                  assignedMarks: q.assignedMarks,
                  paperId,
                },
              },
              gap: grammarQuestionIdx === totalGrammarQuestions - 1 ? 4 : 0,
            });
            grammarQuestionIdx++;
          }
        });

        if (nav?.sectionSlotMove) {
          for (let bi = slotStartIdx; bi < newBlocks.length; bi++) {
            const blk = newBlocks[bi];
            if (blk?.type?.startsWith("question-") && blk.data?.item) {
              blk.data.item.sectionSlotMove = nav.sectionSlotMove;
            }
          }
        }

        const shouldShowAction = nav?.showAction !== false && !slot.isSlotCompleted;
        if (shouldShowAction) {
          newBlocks.push({
            id: `action-${slot.key}`,
            type: "dist-action",
            data: {
              slot,
              dist,
              status: slot.isSlotCompleted ? "COMPLETED" : "ACTIVE",
              statusInfo,
              paperId,
              sectionId: slot.sectionId,
              subSectionId: slot.subSectionId,
              prevSubSectionId: nav?.prevSub?.id,
              prevSubSectionTitle: nav?.prevSub?.titleBn || nav?.prevSub?.title,
              nextSubSectionId: nav?.nextSub?.id,
              nextSubSectionTitle: nav?.nextSub?.titleBn || nav?.nextSub?.title,
            },
            gap: 0
          });
        }
      };

      // ── Render resolved sections (DIRECT, SUBSECTION_DEDICATED, SUBSECTION_SHARED) ──
      resolvedSubject.sections.forEach((resolvedSec) => {
        const secHasSlots =
          resolvedSec.directSlots.length > 0 ||
          resolvedSec.subSections.some((rs) => rs.slots.length > 0);
        if (!secHasSlots && !resolvedSec.hasQuestions) {
          return;
        }

        const sec = resolvedSec.section;
        const isFirstSection = globalSectionIndex === 0;
        globalSectionIndex++;

        const secSlots = [
          ...resolvedSec.directSlots,
          ...resolvedSec.subSections.flatMap((rs) => rs.slots),
        ];
        const secDefaultHideInstruction =
          secSlots.length > 0 &&
          secSlots.every((sl: any) => sl.dist?.showSectionInstruction === false);

        newBlocks.push({
          id: `subj-${subject.id}-sec-${sec.id}`,
          type: "section-title",
          data: {
            id: sec.id,
            sectionId: sec.id,
            title: sec.title,
            titleBn: sec.titleBn,
            preferEnglishTitle: isSingleEnglishSubject,
            instructions: resolvedSec.instructions,
            defaultHideInstruction: secDefaultHideInstruction,
            hasQuestions: resolvedSec.hasQuestions,
            isSectionFilled: resolvedSec.isSectionFilled,
            isFirstSection,
          },
          gap: 0,
        });

        if (resolvedSec.subSections.length > 0) {
          const activeSubs = resolvedSec.subSections.filter(
            (rs) => rs.slots.length > 0 || rs.hasQuestions
          );

          resolvedSec.subSections.forEach((resolvedSub, subIndex) => {
            if (resolvedSub.slots.length === 0 && !resolvedSub.hasQuestions) {
              return;
            }
            const sub = resolvedSub.subSection;
            const prevSub = subIndex > 0 ? resolvedSec.subSections[subIndex - 1]?.subSection : null;
            const nextSub = subIndex < resolvedSec.subSections.length - 1 ? resolvedSec.subSections[subIndex + 1]?.subSection : null;
            const activeSubIdx = activeSubs.findIndex((rs) => rs.subSection.id === sub.id);

            if (!resolvedSub.hideSubSection) {
              const subDefaultHideInstruction =
                resolvedSub.slots.length > 0 &&
                resolvedSub.slots.every((sl: any) => sl.dist?.showSectionInstruction === false);

              newBlocks.push({
                id: `subj-${subject.id}-sub-${sub.id}`,
                type: "sub-section-title",
                data: {
                  id: sub.id,
                  subSectionId: sub.id,
                  sectionId: sec.id,
                  title: sub.title,
                  titleBn: sub.titleBn,
                  distName: resolvedSub.distName,
                  instructions: resolvedSub.instructions,
                  defaultHideInstruction: subDefaultHideInstruction,
                  prevSubSectionId: prevSub?.id,
                  prevSubSectionTitle: prevSub?.titleBn || prevSub?.title,
                  nextSubSectionId: nextSub?.id,
                  nextSubSectionTitle: nextSub?.titleBn || nextSub?.title,
                  hasQuestions: resolvedSub.hasQuestions,
                  hideTitle: false,
                  isSectionFilled: resolvedSec.isSectionFilled,
                  isFirstSubSection: subIndex === 0,
                  marksPerQuestion: resolvedSub.marksPerQuestion,
                  attemptCount: resolvedSub.attemptCount,
                  showMarkDistribution: resolvedSub.showMarkDistribution,
                  isSharedQuestionType: resolvedSub.mode === "SUBSECTION_SHARED",
                },
                gap: 0,
              });
            }

            resolvedSub.slots.forEach((slot, slotIdx) => {
              let sectionSlotMove: SectionSlotMoveInfo | undefined;
              if (resolvedSub.slots.length > 1) {
                sectionSlotMove = {
                  sectionId: sec.id,
                  targetType: "DISTRIBUTION",
                  targetId: slot.distributionId,
                  canMoveUp: slotIdx > 0,
                  canMoveDown: slotIdx < resolvedSub.slots.length - 1,
                  siblings: resolvedSub.slots.map((sl, i) => ({
                    id: sl.distributionId,
                    orderIndex: sl.dist.orderIndex ?? i,
                  })),
                };
              } else if (activeSubs.length > 1 && activeSubIdx !== -1) {
                sectionSlotMove = {
                  sectionId: sec.id,
                  targetType: "SUB_SECTION",
                  targetId: sub.id,
                  canMoveUp: activeSubIdx > 0,
                  canMoveDown: activeSubIdx < activeSubs.length - 1,
                  siblings: activeSubs.map((rs, i) => ({
                    id: rs.subSection.id,
                    orderIndex: rs.subSection.orderIndex ?? i,
                  })),
                };
              }

              renderSlot(slot, {
                prevSub,
                nextSub,
                subTitle: sub.titleBn || sub.title,
                showAction: !resolvedSec.isSectionFilled,
                sectionSlotMove,
              });
            });
          });
        }

        resolvedSec.directSlots.forEach((slot, slotIdx) => {
          const sectionSlotMove: SectionSlotMoveInfo | undefined =
            resolvedSec.directSlots.length > 1
              ? {
                  sectionId: sec.id,
                  targetType: "DISTRIBUTION",
                  targetId: slot.distributionId,
                  canMoveUp: slotIdx > 0,
                  canMoveDown: slotIdx < resolvedSec.directSlots.length - 1,
                  siblings: resolvedSec.directSlots.map((sl, i) => ({
                    id: sl.distributionId,
                    orderIndex: sl.dist.orderIndex ?? i,
                  })),
                }
              : undefined;

          renderSlot(slot, {
            showAction: !resolvedSec.isSectionFilled,
            sectionSlotMove,
          });
        });
      });

      // ── Render unassigned / paper-level distributions ──
      resolvedSubject.unassignedSlots.forEach((slot) => {
        renderSlot(slot);
      });

      // ── Catch-all for any distributions with unrendered orphan questions ──
      subject.distributions?.forEach((d: any) => {
        const hasUnrenderedQ = subjectQuestions.some((q: any) => q.distributionId === d.id && !renderedQuestionIds.has(q.id));
        if (hasUnrenderedQ) {
          const fallbackSlot = topology.findSlot({ distributionId: d.id });
          if (fallbackSlot) {
            renderSlot({ ...fallbackSlot, mode: "DIRECT", sectionId: null, subSectionId: null });
          }
        }
      });
    });

    return newBlocks;
  }, [paperQuery, statuses, settings.paperOrientation, settings.columns, settings.showOMRSheet, paperId, settings.blocks, dismissedSectionIds, dismissedSubSectionIds, activeSectionId, activeSubSectionId, settings.hiddenSectionTitleIds, settings.hiddenSectionInstructionIds, settings.shownSectionInstructionIds]);

  // Expose the calculated blocks to the store for GenerateSetsModal
  useEffect(() => {
    if (blocks && blocks.length > 0) {
      useBuilderStore.setState({ calculatedBlocks: blocks });
    }
  }, [blocks]);

  useEffect(() => {
    if (!measureContainerRef.current) return;
    
    // Measure available page content height
    const pageMeasurer = document.getElementById("page-content-measurer");
    if (pageMeasurer) {
      setPageContentHeight(pageMeasurer.getBoundingClientRect().height);
    }

    // Measure blocks
    const newHeights: Record<string, number> = {};
    const newHeaderHeights: Record<string, number> = {};
    const newSeenParts: Record<string, Record<string, number>> = {};
    blocks.forEach((b) => {
      if (isBlockCompletelyHidden(b, settings)) {
        newHeights[b.id] = 0;
        return;
      }
      const el = document.getElementById(`measure-block-${b.id}`);
      if (el) {
        const totalH = el.getBoundingClientRect().height;
        // add a small buffer for safety to prevent actual overflow
        newHeights[b.id] = totalH + 1;
        const bodyEl = el.querySelector("[data-split-body]");
        if (bodyEl) {
          const bodyH = bodyEl.getBoundingClientRect().height;
          newHeaderHeights[b.id] = Math.max(30, totalH - bodyH);
        }
        if (b.type === "question-seen-comprehension" || b.type === "question-unseen-comprehension") {
          const partEls = el.querySelectorAll<HTMLElement>("[data-seen-part]");
          if (partEls.length > 0) {
            const partMap: Record<string, number> = {};
            partEls.forEach((pEl) => {
              const key = pEl.getAttribute("data-seen-part");
              if (key) {
                partMap[key] = pEl.getBoundingClientRect().height + 2;
              }
            });
            newSeenParts[b.id] = partMap;
          }
        }
      }
    });
    setMeasuredHeights(newHeights);
    setMeasuredSplitHeaders(newHeaderHeights);
    setMeasuredSeenParts(newSeenParts);
  }, [blocks, settings.fontSize, settings.fontFamily, settings.lineHeight, settings.margins, canvasMinHeight, settings.mcqOptionLayouts, settings.mcqOptionColumns, settings.mcqStatementLayouts, settings.mcqStatementColumns, settings.itemStyles, settings.itemTexts, settings.columns, settings.hiddenSectionTitleIds, settings.hiddenSectionInstructionIds, settings.shownSectionInstructionIds]);

  const getEffectiveBlockGap = React.useCallback(
    (b: PaperBlock): number => {
      if (!b.gap || b.gap <= 0) return 0;
      if (!b.type.startsWith("question-")) return b.gap;
      const baseGap = settings.questionGap !== undefined ? Number(settings.questionGap) : 8;
      if (b.type === "question-mcq" || b.type === "question-correct-answer") {
        return Math.max(0, Math.round(baseGap * 0.5));
      }
      return baseGap;
    },
    [settings.questionGap]
  );

  const pages = useMemo(() => {
    if (!blocks || blocks.length === 0) return [];

    const effectivePageHeight = pageContentHeight > 0 
      ? pageContentHeight 
      : (canvasMinHeight * 3.7795 - (settings.margins.top + settings.margins.bottom) * 3.7795);

    const colCount = Math.max(1, Number(settings.columns) || 1);
    const result: { fullHeader?: PaperBlock, columns: PaperBlock[][], isOMRPage?: boolean, omrPageIndex?: number }[] = [];
    
    let currentPage: { fullHeader?: PaperBlock, columns: PaperBlock[][], isOMRPage?: boolean, omrPageIndex?: number } = { 
      columns: Array.from({ length: colCount }, () => []) 
    };
    let currentColumnIdx = 0;
    let currentColumnHeight = 0;

    // If full header exists, put it on first page
    const fullHeaderBlock = blocks.find(b => b.type === "header-full");
    const PAGE_BOTTOM_BUFFER = 24; // 24px buffer to comfortably house marketing footer, margins & prevent cutoff
    let availableHeight = effectivePageHeight - PAGE_BOTTOM_BUFFER;

    if (fullHeaderBlock) {
      currentPage.fullHeader = fullHeaderBlock;
      availableHeight -= (measuredHeights[fullHeaderBlock.id] || 80) + 12; // 12px for mb-3
    }

    const PASSAGE_SPLITTABLE_TYPES = new Set([
      "question-fill-in-the-blanks-with-clues",
      "question-right-form-of-verb",
      "question-fill-in-the-blanks-without-clues",
      "question-changing-sentence",
      "question-tag-question",
      "question-suffix-prefix",
      "question-appropriate-preposition",
      "question-connector",
      "question-punctuation",
      "question-rearrange",
      "question-poem-question",
      "question-story-question",
      "question-story",
      "question-poem-essence",
      "question-prose-essence",
      "question-parts-of-speech",
    ]);

    const pushSplitParts = (
      part1Block: PaperBlock,
      hPart1: number,
      part2Block: PaperBlock,
      hPart2: number
    ) => {
      currentPage.columns[currentColumnIdx]?.push(part1Block);
      currentColumnHeight += hPart1;

      currentColumnIdx++;
      currentColumnHeight = 0;
      if (currentColumnIdx >= colCount) {
        result.push(currentPage);
        currentPage = { columns: Array.from({ length: colCount }, () => []) };
        currentColumnIdx = 0;
        availableHeight = effectivePageHeight - PAGE_BOTTOM_BUFFER;
      }

      currentPage.columns[currentColumnIdx]?.push(part2Block);
      currentColumnHeight += hPart2 + (part2Block.gap || 0);
    };

    const contentBlocks = blocks.filter(b => b.type !== "header-full");

    contentBlocks.forEach((b, idx) => {
      const isHidden = isBlockCompletelyHidden(b, settings);
      const h = isHidden ? 0 : (measuredHeights[b.id] || (b.type.startsWith("question-") ? 80 : 40));
      const manualBreak = settings.blockBreaks?.[b.id] || settings.blockBreaks?.[(b.data as any)?.item?.id];

      // ── Manual Break (Page or Column) ────────────────────────────────────────
      if (manualBreak === "page" && (currentColumnHeight > 0 || currentColumnIdx > 0 || result.length > 0)) {
        if (currentPage.columns.some((col) => col.length > 0) || currentPage.fullHeader) {
          result.push(currentPage);
          currentPage = { columns: Array.from({ length: colCount }, () => []) };
          currentColumnIdx = 0;
          currentColumnHeight = 0;
          availableHeight = effectivePageHeight - PAGE_BOTTOM_BUFFER;
        }
      } else if (manualBreak === "column" && currentColumnHeight > 0) {
        currentColumnIdx++;
        currentColumnHeight = 0;
        if (currentColumnIdx >= colCount) {
          result.push(currentPage);
          currentPage = { columns: Array.from({ length: colCount }, () => []) };
          currentColumnIdx = 0;
          availableHeight = effectivePageHeight - PAGE_BOTTOM_BUFFER;
        }
      }

      // ── Orphan-heading guard ─────────────────────────────────────────────────
      // If a heading/title block is placed but its first question ends up on the
      // next column/page, we get a stranded heading with a large empty gap below
      // it (the "orphan heading" problem visible in the section-title case).
      //
      // Fix: for ANY title/heading block, scan ahead past other non-question
      // blocks (e.g. sub-section-title, dist-title nested inside a section) to
      // find the FIRST question block. Sum the heights of all the intermediate
      // heading blocks too so the check accounts for the full heading stack.
      // If none of that fits in the remaining column space, force a wrap NOW
      // so the headings start fresh at the top of the next column together
      // with their first question.
      const HEADING_TYPES = new Set([
        "dist-title",
        "subject-title",
        "section-title",
        "sub-section-title",
      ]);
      let needsEarlyWrap = false;
      if (!isHidden && HEADING_TYPES.has(b.type) && currentColumnHeight > 0) {
        // Walk ahead, accumulating heading heights until we hit a question block
        let lookaheadH = h; // start with current heading's height
        for (let j = idx + 1; j < contentBlocks.length; j++) {
          const ahead = contentBlocks[j];
          if (!ahead) break;
          if (ahead.type.startsWith("question-")) {
            const totalAheadH = measuredHeights[ahead.id] || (ahead.type.startsWith("question-") ? 80 : 40);
            const isCqCs = ahead.type === "question-cq" || ahead.type === "question-cs" || ahead.type === "question-pbq";
            const isSeenComp = ahead.type === "question-seen-comprehension" || ahead.type === "question-unseen-comprehension";
            const isPassageSplittable = PASSAGE_SPLITTABLE_TYPES.has(ahead.type);
            // For splittable questions, only the start (header + initial lines/subquestion)
            // is required to prevent an orphan heading. For non-splittable questions, the full question is required.
            const minAheadStartH = isCqCs
              ? Math.max(65, Math.round(totalAheadH * 0.45))
              : isSeenComp
              ? Math.min(totalAheadH, Math.min(measuredSeenParts[ahead.id]?.passage || 120, 140) + 40)
              : isPassageSplittable
              ? (measuredSplitHeaders[ahead.id]
                  ? measuredSplitHeaders[ahead.id]! + 45
                  : Math.max(85, Math.round(totalAheadH * 0.45)))
              : totalAheadH;

            if (currentColumnHeight + lookaheadH + minAheadStartH > availableHeight) {
              needsEarlyWrap = true;
            }
            break;
          }
          if (HEADING_TYPES.has(ahead.type)) {
            // Another heading before the first question — accumulate its height if not completely hidden
            if (!isBlockCompletelyHidden(ahead, settings)) {
              lookaheadH += (measuredHeights[ahead.id] || 40) + (ahead.gap || 0);
            }
          } else {
            // Non-heading, non-question block (e.g. dist-action) — stop scanning
            break;
          }
        }
      }
      // ── End orphan-heading guard ─────────────────────────────────────────────

      // ── Seen Comprehension multi-page/column flow splitting ──────────────────
      // Splits a tall Seen Comprehension block cleanly across pages/columns at
      // passage, group-header, and individual sub-question boundaries so Page 1
      // is never left blank underneath the paper header.
      const hasManualBreak = Boolean(manualBreak && manualBreak !== "none");
      if (
        (b.type === "question-seen-comprehension" || b.type === "question-unseen-comprehension") &&
        !hasManualBreak &&
        currentColumnHeight + h > availableHeight
      ) {
        const scData = (b.data as any)?.item?.data || (b.data as any)?.item?.seenComprehension || (b.data as any)?.item?.unseenComprehension || {};
        const scQuestions: any[] = Array.isArray(scData.questions) ? scData.questions : [];
        const partMap = measuredSeenParts[b.id] || {};

        if (scQuestions.length > 0 && Object.keys(partMap).length > 0) {
          const grouped: Record<number, any[]> = {};
          for (const sq of scQuestions) {
            const gNum = sq.groupNumber || 1;
            if (!grouped[gNum]) grouped[gNum] = [];
            grouped[gNum].push(sq);
          }
          const gKeys = Object.keys(grouped).map(Number).sort((a, bNum) => a - bNum);

          let chunkIdx = 0;
          let chunkShowPassage = false;
          let chunkPassageOverride: string | undefined = undefined;
          let chunkHidePassageHeader = false;
          let chunkSubIds: string[] = [];
          let chunkGroupHeaders: number[] = [];
          let chunkHasAlt = false;
          let chunkHeight = 0;

          const flushChunk = (isFinal: boolean) => {
            if (!chunkShowPassage && chunkSubIds.length === 0 && !chunkHasAlt) {
              if (!isFinal) {
                currentColumnIdx++;
                currentColumnHeight = 0;
                if (currentColumnIdx >= colCount) {
                  result.push(currentPage);
                  currentPage = { columns: Array.from({ length: colCount }, () => []) };
                  currentColumnIdx = 0;
                  availableHeight = effectivePageHeight - PAGE_BOTTOM_BUFFER;
                }
              }
              return;
            }

            const chunkBlock: PaperBlock = {
              ...b,
              id: `${b.id}-part${chunkIdx + 1}`,
              data: {
                ...b.data,
                isContinuation: chunkIdx > 0,
                showHeaderAndPassage: chunkShowPassage,
                passageOverride: chunkPassageOverride,
                hidePassageHeader: chunkHidePassageHeader,
                visibleSubQuestionIds: [...chunkSubIds],
                visibleGroupHeaderNums: [...chunkGroupHeaders],
                hideAlternatives: !chunkHasAlt,
              },
              gap: isFinal ? b.gap : 0,
            };

            currentPage.columns[currentColumnIdx]?.push(chunkBlock);
            currentColumnHeight += chunkHeight + (isFinal ? getEffectiveBlockGap(b) : 0);
            chunkIdx++;

            chunkShowPassage = false;
            chunkPassageOverride = undefined;
            chunkHidePassageHeader = false;
            chunkSubIds = [];
            chunkGroupHeaders = [];
            chunkHasAlt = false;
            chunkHeight = 0;

            if (!isFinal) {
              currentColumnIdx++;
              currentColumnHeight = 0;
              if (currentColumnIdx >= colCount) {
                result.push(currentPage);
                currentPage = { columns: Array.from({ length: colCount }, () => []) };
                currentColumnIdx = 0;
                availableHeight = effectivePageHeight - PAGE_BOTTOM_BUFFER;
              }
            }
          };

          const passageH = partMap["passage"] || 0;
          if (passageH > 0) {
            if (currentColumnHeight + passageH > availableHeight) {
              const remainingH = availableHeight - currentColumnHeight;
              const passageHeaderH = partMap["passage-header"] || 28;
              const passageBodyH = partMap["passage-body"] || Math.max(40, passageH - passageHeaderH);
              const split =
                typeof scData.passage === "string" &&
                scData.passage.trim() &&
                remainingH - passageHeaderH >= 60
                  ? splitPassageForPagination(scData.passage, passageBodyH, remainingH - passageHeaderH)
                  : null;

              if (split) {
                chunkShowPassage = true;
                chunkPassageOverride = split.part1;
                chunkHidePassageHeader = false;
                chunkHeight += passageHeaderH + Math.round(passageBodyH * split.part1Ratio);
                flushChunk(false);

                chunkShowPassage = true;
                chunkPassageOverride = split.part2;
                chunkHidePassageHeader = true;
                chunkHeight += Math.max(24, Math.round(passageBodyH * (1 - split.part1Ratio)));
              } else {
                if (currentColumnHeight > 0) {
                  flushChunk(false);
                }
                chunkShowPassage = true;
                chunkHeight += passageH;
              }
            } else {
              chunkShowPassage = true;
              chunkHeight += passageH;
            }
          }

          for (const gNum of gKeys) {
            const gItems = grouped[gNum] || [];
            if (gItems.length === 0) continue;
            const headerH = partMap[`group-header-${gNum}`] || 28;
            const firstSubH = partMap[`sub-${gItems[0]?.id}`] || 28;

            if (
              (chunkHeight > 0 || currentColumnHeight > 0) &&
              currentColumnHeight + chunkHeight + headerH + firstSubH > availableHeight
            ) {
              flushChunk(false);
            }

            chunkGroupHeaders.push(gNum);
            chunkHeight += headerH;

            for (const sq of gItems) {
              const subH = partMap[`sub-${sq.id}`] || 28;
              if (
                (chunkSubIds.length > 0 || chunkShowPassage || currentColumnHeight > 0) &&
                currentColumnHeight + chunkHeight + subH > availableHeight
              ) {
                flushChunk(false);
              }
              chunkSubIds.push(sq.id);
              chunkHeight += subH;
            }
          }

          const altH = partMap["alternatives"] || 0;
          if (altH > 0) {
            if (
              (chunkHeight > 0 || currentColumnHeight > 0) &&
              currentColumnHeight + chunkHeight + altH > availableHeight
            ) {
              flushChunk(false);
            }
            chunkHasAlt = true;
            chunkHeight += altH;
          }

          flushChunk(true);
          return;
        }
      }

      // ── Splittable multi-part question flow (MS Word style) ──────────────────
      // If a CQ, CS, or tall passage/options block cannot fit completely in the remaining
      // column height, but its header/clues + initial part can fit, split it cleanly!
      const isCqOrCs = b.type === "question-cq" || b.type === "question-cs" || b.type === "question-pbq";
      const isPassageSplittable = PASSAGE_SPLITTABLE_TYPES.has(b.type);
      const isSplittableType = isCqOrCs || isPassageSplittable;

      if (isSplittableType && !hasManualBreak && currentColumnHeight > 0 && currentColumnHeight + h > availableHeight) {
        const remainingH = availableHeight - currentColumnHeight;

        if (b.type === "question-cq" || b.type === "question-pbq") {
          const qData = (b.data as any)?.item?.data || {};
          const allSubKeys =
            b.type === "question-pbq"
              ? ["A", "B", "C", "D", "E"].filter((k) => Boolean(qData[`question${k}`]))
              : ["A", "B", "C", "D"];
          if (allSubKeys.length >= 2) {
            const hStem = Math.max(65, Math.round(h * 0.42));
            const hSub = Math.max(24, Math.round((h - hStem) / allSubKeys.length));

            if (hStem + hSub <= remainingH) {
              let fitCount = 1;
              for (let k = 2; k < allSubKeys.length; k++) {
                if (hStem + k * hSub <= remainingH) {
                  fitCount = k;
                } else {
                  break;
                }
              }

              const part1Keys = allSubKeys.slice(0, fitCount);
              const part2Keys = allSubKeys.slice(fitCount);

              const hPart1 = hStem + fitCount * hSub;
              const hPart2 = Math.max(30, h - hPart1);

              pushSplitParts(
                {
                  ...b,
                  id: `${b.id}-part1`,
                  data: {
                    ...b.data,
                    isContinuation: false,
                    subQuestionsToRender: part1Keys,
                    hideStimulus: false,
                  },
                  gap: 0,
                },
                hPart1,
                {
                  ...b,
                  id: `${b.id}-part2`,
                  data: {
                    ...b.data,
                    isContinuation: true,
                    subQuestionsToRender: part2Keys,
                    hideStimulus: true,
                  },
                  gap: b.gap,
                },
                hPart2
              );
              return;
            }
          }
        } else if (b.type === "question-cs") {
          const hStem = Math.max(50, Math.round(h * 0.5));
          const hSub = Math.max(24, Math.round((h - hStem) / 2));

          if (hStem + hSub <= remainingH) {
            const hPart1 = hStem + hSub;
            const hPart2 = Math.max(25, h - hPart1);

            pushSplitParts(
              {
                ...b,
                id: `${b.id}-part1`,
                data: {
                  ...b.data,
                  isContinuation: false,
                  subQuestionsToRender: ["A"],
                  hideStimulus: false,
                },
                gap: 0,
              },
              hPart1,
              {
                ...b,
                id: `${b.id}-part2`,
                data: {
                  ...b.data,
                  isContinuation: true,
                  subQuestionsToRender: ["B"],
                  hideStimulus: true,
                },
                gap: b.gap,
              },
              hPart2
            );
            return;
          }
        } else if (isPassageSplittable) {
          const qData = (b.data as any)?.item?.data || {};
          const hHeader = measuredSplitHeaders[b.id] ?? Math.max(55, Math.round(h * 0.35));
          const hBody = Math.max(24, h - hHeader);
          const optionsList: string[] =
            b.type !== "question-fill-in-the-blanks-without-clues" &&
            !String(qData.content || "").trim() &&
            Array.isArray(qData.options)
              ? qData.options
              : [];

          if (optionsList.length >= 2) {
            const hOpt = Math.max(20, Math.round(hBody / optionsList.length));
            const minOptFit = optionsList.length >= 3 ? 2 : 1;
            if (hHeader + hOpt * minOptFit <= remainingH) {
              let fitCount = minOptFit;
              for (let k = minOptFit + 1; k < optionsList.length; k++) {
                if (hHeader + k * hOpt <= remainingH) {
                  fitCount = k;
                } else {
                  break;
                }
              }
              const hPart1 = hHeader + fitCount * hOpt;
              const hPart2 = Math.max(24, h - hPart1);
              pushSplitParts(
                {
                  ...b,
                  id: `${b.id}-part1`,
                  data: {
                    ...b.data,
                    isContinuation: false,
                    optionsSlice: { start: 0, end: fitCount },
                    hideAlternatives: true,
                  },
                  gap: 0,
                },
                hPart1,
                {
                  ...b,
                  id: `${b.id}-part2`,
                  data: {
                    ...b.data,
                    isContinuation: true,
                    optionsSlice: { start: fitCount, end: optionsList.length },
                    hideAlternatives: false,
                  },
                  gap: b.gap,
                },
                hPart2
              );
              return;
            }
          } else if (typeof (qData.content || qData.preview || qData.poemStanza || qData.prosePassage) === "string" && (qData.content || qData.preview || qData.poemStanza || qData.prosePassage).trim()) {
            const split = splitPassageForPagination(
              qData.content || qData.preview || qData.poemStanza || qData.prosePassage,
              hBody,
              remainingH - hHeader
            );
            if (split) {
              const hPart1 = hHeader + Math.round(hBody * split.part1Ratio);
              const hPart2 = Math.max(24, h - hPart1);
              pushSplitParts(
                {
                  ...b,
                  id: `${b.id}-part1`,
                  data: {
                    ...b.data,
                    isContinuation: false,
                    contentOverride: split.part1,
                    hideAlternatives: true,
                  },
                  gap: 0,
                },
                hPart1,
                {
                  ...b,
                  id: `${b.id}-part2`,
                  data: {
                    ...b.data,
                    isContinuation: true,
                    contentOverride: split.part2,
                    hideAlternatives: false,
                  },
                  gap: b.gap,
                },
                hPart2
              );
              return;
            }
          }
        }
      }

      // Check if adding this block exceeds column height
      if ((currentColumnHeight + h > availableHeight || needsEarlyWrap) && currentColumnHeight > 0) {
        currentColumnIdx++;
        currentColumnHeight = 0;
        
        if (currentColumnIdx >= colCount) {
          result.push(currentPage);
          currentPage = { columns: Array.from({ length: colCount }, () => []) };
          currentColumnIdx = 0;
          availableHeight = effectivePageHeight - PAGE_BOTTOM_BUFFER;
        }
      }
      
      currentPage.columns[currentColumnIdx]?.push(b);
      currentColumnHeight += h + (isHidden ? 0 : getEffectiveBlockGap(b));

      // ── Manual Break (Page or Column After) ────────────────────────────
      if (idx < contentBlocks.length - 1) {
        if (manualBreak === "page-after") {
          if (currentPage.columns.some((col) => col.length > 0) || currentPage.fullHeader) {
            result.push(currentPage);
            currentPage = { columns: Array.from({ length: colCount }, () => []) };
            currentColumnIdx = 0;
            currentColumnHeight = 0;
            availableHeight = effectivePageHeight - PAGE_BOTTOM_BUFFER;
          }
        } else if (manualBreak === "column-after" && currentColumnHeight > 0) {
          currentColumnIdx++;
          currentColumnHeight = 0;
          if (currentColumnIdx >= colCount) {
            result.push(currentPage);
            currentPage = { columns: Array.from({ length: colCount }, () => []) };
            currentColumnIdx = 0;
            availableHeight = effectivePageHeight - PAGE_BOTTOM_BUFFER;
          }
        }
      }
    });

    if (currentPage.columns.some(col => col.length > 0) || currentPage.fullHeader) {
      result.push(currentPage);
    }

    // Safeguard: result must NEVER be empty if any blocks exist
    if (result.length === 0) {
      result.push({
        fullHeader: fullHeaderBlock,
        columns: [contentBlocks],
      });
    }
    
    if (settings.showOMRSheet) {
      const mcqCount = getPaperMcqSummary(fetchedPaper).effectiveMcqs;
      const omrPages = buildOmrSheetPages({
        mcqCount,
        columns: resolveEffectiveOmrColumns(mcqCount, settings.omrSettings),
        includeRollNumber: Boolean(settings.omrSettings?.includeRollNumber ?? true),
        includeSetCode: false,
      });
      omrPages.forEach((_, omrIdx) => {
        result.push({ isOMRPage: true, omrPageIndex: omrIdx, columns: [] });
      });
    }

    // ── Handle Duplicate Single Page (1 Sheet -> 2 Copies) ──
    if (
      settings.duplicateSinglePage &&
      settings.paperOrientation === "landscape" &&
      settings.columns === 2 &&
      result.length === 1 &&
      !result[0]?.isOMRPage
    ) {
      const page0 = result[0];
      if (!page0) return result;
      const col0 = page0.columns[0] || [];
      const col1 = page0.columns[1] || [];

      // Case 1: Content fits in Column 1 only (col1 is empty)
      if (col0.length > 0 && col1.length === 0) {
        page0.columns[1] = col0.map((b) => ({
          ...b,
          id: `${b.id}-dup-col1`,
        }));
      }
      // Case 2: Content filled BOTH Column 0 and Column 1 on Page 1
      else if (col0.length > 0 && col1.length > 0) {
        result.push({
          fullHeader: page0.fullHeader,
          columns: [
            col0.map((b) => ({ ...b, id: `${b.id}-dup-p2c0` })),
            col1.map((b) => ({ ...b, id: `${b.id}-dup-p2c1` })),
          ],
        });
      }
    }

    return result;
  }, [
    blocks,
    measuredHeights,
    measuredSplitHeaders,
    measuredSeenParts,
    pageContentHeight,
    settings.columns,
    settings.columnGap,
    settings.paperOrientation,
    settings.duplicateSinglePage,
    settings.showOMRSheet,
    settings.omrSettings?.columns,
    settings.omrSettings?.autoColumns,
    settings.omrSettings?.includeRollNumber,
    fetchedPaper,
    settings.hiddenSectionTitleIds,
    settings.hiddenSectionInstructionIds,
    settings.shownSectionInstructionIds,
    settings.blockBreaks,
    getEffectiveBlockGap,
  ]);

  React.useEffect(() => {
    // Natural page count (before cloning Page 0 as Page 1)
    const naturalCount = (settings.duplicateSinglePage && pages.length === 2) ? 1 : pages.length;
    useBuilderStore.getState().setPageCount(naturalCount);
  }, [pages.length, settings.duplicateSinglePage]);

  const effectiveColumnGapMm = useMemo(() => {
    if (settings.bookFoldLayout) {
      // Locked for booklet spine/gutter
      return 30;
    }
    if (settings.duplicateSinglePage) {
      // Locked for half-sheet duplicate cut spacing (1in)
      return 25.4;
    }
    if (typeof settings.columnGap === "number" && settings.columnGap > 0) {
      return settings.columnGap;
    }
    return settings.columns === 2 ? 12 : 10;
  }, [settings.bookFoldLayout, settings.duplicateSinglePage, settings.columnGap, settings.columns]);

  const renderPage = (page: typeof pages[0] & { isBlank?: boolean }, seqIndex: number) => {
    const pageWidthMm = page.isOMRPage ? 210 : canvasWidth;
    const pageHeightMm = page.isOMRPage ? 297 : canvasMinHeight;

    return (
      <div 
        key={`page-renderer-${seqIndex}`}
        className="bg-white text-black relative shrink-0"
        data-page-content="true"
        data-page-seq-index={seqIndex}
        data-omr-page={page.isOMRPage ? "true" : undefined}
        style={{
          color: "#000000",
          width: `${pageWidthMm}mm`,
          height: `${pageHeightMm}mm`,
          boxSizing: "border-box",
          transform: `scale(${zoomFactor})`,
          transformOrigin: "top left",
          paddingTop: (page.isOMRPage || page.isBlank) ? '0mm' : `${settings.margins.top}mm`,
          paddingBottom: (page.isOMRPage || page.isBlank) ? '0mm' : `${settings.margins.bottom}mm`,
          paddingLeft: (page.isOMRPage || page.isBlank) ? '0mm' : `${settings.margins.left}mm`,
          paddingRight: (page.isOMRPage || page.isBlank) ? '0mm' : `${settings.margins.right}mm`,
          fontFamily: settings.fontFamily,
          fontSize: `${settings.fontSize}pt`,
          lineHeight: settings.lineHeight,
        }}
      >
        {settings.showWatermark && !page.isBlank && (settings.watermark || settings.institutionName) && (
          <div 
            className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden select-none"
            style={{ zIndex: 0 }}
          >
            <div 
              className="font-bold whitespace-nowrap text-black/10"
              style={{ 
                fontSize: '100px', 
                transform: 'rotate(-45deg)',
              }}
            >
              {settings.watermark || settings.institutionName}
            </div>
          </div>
        )}
        
        <div className="relative z-10 w-full h-full flex flex-col">
          {page.isBlank ? (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground/60 text-sm italic select-none">
              খালি পৃষ্ঠা (Blank Page)
            </div>
          ) : page.isOMRPage ? (
            <OMRBlock sheetPageIndex={page.omrPageIndex} />
          ) : (
            <>
              {page.fullHeader && (
                <div className="mb-3">
                  <BlockRenderer block={page.fullHeader} />
                </div>
              )}
              
              <div 
                className="flex h-full relative"
                style={{ gap: `${effectiveColumnGapMm}mm` }}
              >
                {settings.duplicateSinglePage && settings.showColumnDivider && page.columns.length > 1 && (
                  <div 
                    className="absolute left-1/2 -translate-x-1/2 -top-2.5 z-10 bg-white px-1 text-slate-400 select-none flex items-center justify-center pointer-events-none"
                    style={{ color: "#94a3b8" }}
                    title="কাটার স্থান"
                  >
                    <Scissors className="w-3.5 h-3.5 rotate-90" />
                  </div>
                )}
                {page.columns.map((col, colIdx) => {
                  const isLastColumnOnPage = colIdx === page.columns.length - 1;
                  return (
                    <div 
                      key={`col-${colIdx}`} 
                      className="flex-1 flex flex-col"
                      style={{ 
                        borderRight: (settings.showColumnDivider && colIdx < page.columns.length - 1)
                          ? (settings.duplicateSinglePage ? "1px dashed #94a3b8" : "1px solid #e2e8f0")
                          : "none",
                        paddingRight: (settings.showColumnDivider && colIdx < page.columns.length - 1) ? `${effectiveColumnGapMm / 2}mm` : "0",
                        marginRight: (settings.showColumnDivider && colIdx < page.columns.length - 1) ? `-${effectiveColumnGapMm / 2}mm` : "0",
                      }}
                    >
                      {col.map((b, bIdx) => {
                        const isHidden = isBlockCompletelyHidden(b, settings);
                        if (isExporting && isHidden) return null;
                        const isLastInColumn = bIdx === col.length - 1;
                        const isLastInPage = isLastInColumn && isLastColumnOnPage;
                        const targetId = ((b.data as any)?.item?.id || b.id) as string;

                        const blockItem = (b.data as any)?.item;
                        const blockDistId = blockItem?.distributionId || (b.data as any)?.distributionId;
                        const blockDistStatus = statuses?.find((s: any) => s.distributionId === blockDistId);
                        const noAlternative = (blockDistStatus as any)?.selectionMode === "SINGLE_NO_ALT";

                        return (
                          <div 
                            key={`${b.id}-${bIdx}`} 
                            data-no-alternative={noAlternative ? "true" : undefined}
                            className={cn("w-full relative group/paged-block", isHidden && "print:hidden")} 
                            style={{ marginBottom: isHidden ? "0px" : `${getEffectiveBlockGap(b)}px` }}
                          >
                            <BlockRenderer block={b} />

                            {/* Break After indicator if set */}
                            <BlockBreakIndicator id={targetId} position="after" />

                            {/* Direct Quick-Action on Last Item of Column/Page */}
                            {!isExporting && isLastInColumn && (
                              <LastItemBreakControl
                                id={targetId}
                                isLastInPage={isLastInPage}
                                columns={page.columns.length}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* WYSIWYG Marketing Footer (OMRBlock renders its own centered footer branding cleanly) */}
        {!page.isOMRPage && effectiveShowAppBranding && (
          <div 
            className="absolute left-0 right-0 text-center text-[10px] text-black/40 italic pointer-events-none select-none"
            style={{ bottom: '8px' }}
          >
            Powered by Shikhonary
          </div>
        )}
      </div>
    );
  };

  const attachmentTextRenderer = React.useCallback<QuestionAttachmentTextRenderer>(
    ({ text, itemKey, isMath, singleLine, disableStyleToolbar, className }) => (
      <InlineEditableText
        text={text}
        itemKey={itemKey}
        defaultStyle={{
          fontSize: settings.fontSize ? `${settings.fontSize}pt` : undefined,
          fontFamily: settings.fontFamily,
          lineHeight: settings.lineHeight,
        }}
        className={className}
        wrapperClassName="relative group w-full"
        isMath={isMath}
        singleLine={singleLine}
        disableStyleToolbar={disableStyleToolbar}
      />
    ),
    [settings.fontSize, settings.fontFamily, settings.lineHeight]
  );

  const attachmentImageRenderer = React.useCallback<QuestionAttachmentImageRenderer>(
    ({ src, alt, itemKey, imageClassName }) => (
      <ResizableAttachmentImage
        src={src}
        alt={alt}
        itemKey={itemKey}
        imageClassName={imageClassName}
      />
    ),
    []
  );

  if (!paperQuery) return null;

  return (
    <QuestionAttachmentTextRendererContext.Provider value={attachmentTextRenderer}>
    <QuestionAttachmentImageRendererContext.Provider value={attachmentImageRenderer}>
    <div
      ref={containerRef}
      id="print-container"
      data-paper-published={isPublished ? "true" : undefined}
      className={cn(
        "w-full h-full overflow-auto p-3 sm:p-6 md:p-8 pb-32 flex flex-col gap-6 sm:gap-12 print:p-0 print:gap-0 print:block print:overflow-visible bg-slate-100/80 dark:bg-zinc-950/60 print:bg-white relative",
        mobileViewMode === "sheet" && "touch-pan-x touch-pan-y",
        isPublished && "paper-is-published"
      )}
    >
      <style dangerouslySetInnerHTML={{ __html: `
        [data-no-alternative="true"] button[title*="অথবা"],
        [data-no-alternative="true"] button[title*="বিকল্প"] {
          display: none !important;
        }
      `}} />
      {isPublished && (
        <style dangerouslySetInnerHTML={{ __html: `
          [data-paper-published="true"] button[title*="ডিলিট"],
          [data-paper-published="true"] button[title*="রিমুভ"],
          [data-paper-published="true"] button[title*="বিনিময়"],
          [data-paper-published="true"] button[title*="পরিবর্তন"],
          [data-paper-published="true"] button[title*="অথবা"],
          [data-paper-published="true"] button[title*="বিকল্প"] {
            display: none !important;
          }
        `}} />
      )}
      {/* Invisible Measurement Container */}
      <div 
        ref={measureContainerRef} 
        className="absolute top-[-9999px] left-[-9999px] opacity-0 pointer-events-none print:hidden"
        style={{
          width: `${canvasWidth}mm`,
          fontFamily: settings.fontFamily,
          fontSize: `${settings.fontSize}pt`,
          lineHeight: settings.lineHeight,
          paddingTop: `${settings.margins.top}mm`,
          paddingBottom: `${settings.margins.bottom}mm`,
          paddingLeft: `${settings.margins.left}mm`,
          paddingRight: `${settings.margins.right}mm`,
        }}
      >
        <div id="page-content-measurer" style={{ height: `calc(${canvasMinHeight}mm - ${(settings.margins?.top ?? 10) + (settings.margins?.bottom ?? 10)}mm)` }} className="w-full"></div>
        {/* We need the column width for accurate text wrapping measurements */}
        <div style={{ 
          width: settings.columns > 1 
            ? `calc((100% - ${(settings.columns - 1) * effectiveColumnGapMm}mm) / ${settings.columns})` 
            : '100%' 
        }}>
          {blocks.map((b, idx) => {
            const isHidden = isBlockCompletelyHidden(b, settings);
            if (isHidden) {
              return <div key={`measure-${b.id}-${idx}`} id={`measure-block-${b.id}`} style={{ height: 0, overflow: 'hidden' }} />;
            }
            return (
              <div key={`measure-${b.id}-${idx}`} id={`measure-block-${b.id}`} className="w-full">
                <BlockRenderer block={b} />
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Mobile Smart Flow Editor Mode (< xl only when mobileViewMode === "flow") ── */}
      <BuilderRenderModeProvider mode="flow">
      <div
        className={cn(
          "w-full max-w-2xl mx-auto flex flex-col gap-3.5 print:hidden",
          !isExporting && mobileViewMode === "flow" ? "flex xl:hidden" : "hidden"
        )}
      >
        {/* Header Block Summary in Flow View */}
        {blocks
          .filter((b) => b.type === "header-full" || b.type === "header-column")
          .map((b) => (
            <div
              key={`flow-header-${b.id}`}
              className="bg-card rounded-2xl border border-border p-4 sm:p-5 shadow-xs"
            >
              <BlockRenderer block={b} />
            </div>
          ))}

        {/* Question, Subject & Section Blocks */}
        {blocks
          .filter(
            (b) =>
              b.type !== "header-full" &&
              b.type !== "header-column" &&
              b.type !== "dist-title"
          )
          .map((b, idx) => {
            const isHeading = b.type === "section-title" || b.type === "sub-section-title" || b.type === "subject-title";
            const isQuestion = b.type.startsWith("question-");
            const item = b.data?.item || b.data || {};
            const data = item.data || {};
            const category = getQuestionCategoryFromBlockType(b.type, data);
            const mNum = item.omrNumber || item.masterNumber || (item.orderIndex !== undefined ? item.orderIndex + 1 : idx + 1);

            const handleDirectExchange = (e: React.MouseEvent) => {
              e.stopPropagation();
              if (!paperId) return;
              const distId = item.distributionId || data.distributionId || "default";
              const params = new URLSearchParams();
              params.set("mode", "exchange");
              params.set("questionPaperQuestionId", item.id || b.id);
              if (data.id) params.set("currentQuestionId", data.id);
              if (category) params.set("category", category);
              if (mNum) params.set("masterNumber", String(mNum));
              if (item.sectionId) params.set("sectionId", item.sectionId);
              if (item.subSectionId) params.set("subSectionId", item.subSectionId);

              router.push(`/question-papers/${paperId}/distributions/${distId}/pick?${params.toString()}`);
            };

            return (
              <div
                key={`flow-block-${b.id}-${idx}`}
                className={cn(
                  "w-full transition-all",
                  isHeading ? "" : "bg-card rounded-2xl border border-border/80 shadow-xs p-3.5 sm:p-5"
                )}
              >
                {!isHeading && isQuestion && (() => {
                  const isMcq = b.type === "question-mcq" || b.type === "question-correct-answer";
                  const optColumns = settings.mcqOptionLayouts?.[item.id || b.id] || settings.mcqOptionColumns || 2;
                  const hasStatements = Boolean(data.statements && data.statements.length > 0);
                  const stmtColumns = settings.mcqStatementLayouts?.[item.id || b.id] || settings.mcqStatementColumns || 1;
                  const isGroupedWordBlock =
                    (Array.isArray(item.words) && item.words.length > 0) ||
                    (Array.isArray(item.numbers) && item.numbers.length > 0);
                  const distId = item.distributionId || data.distributionId || item.distribution?.id;
                  const distStatus = statuses?.find((s: any) => s.distributionId === distId);
                  const noAlternative = (distStatus as any)?.selectionMode === "SINGLE_NO_ALT";
                  const canAddAlternative =
                    !isPublished && !isGroupedWordBlock && !noAlternative && supportsAlternativeForBlockType(b.type);
                  const seenAllQuestions = Array.isArray(data.allQuestions)
                    ? data.allQuestions
                    : Array.isArray(data.questions)
                    ? data.questions
                    : [];
                  const seenSelectedCount = Array.isArray(data.questions) ? data.questions.length : 0;
                  const canConfigSeenSubQuestions =
                    !isPublished && (b.type === "question-seen-comprehension" || b.type === "question-unseen-comprehension") && seenAllQuestions.length > 1;
                  const resolvedSubjectId =
                    item.subjectId || distStatus?.subjectId || paperQuery?.subjects?.[0]?.subjectId || "";
                  const resolvedMarks =
                    item.assignedMarks ??
                    item.distribution?.marksPerQuestion ??
                    distStatus?.marksPerQuestion ??
                    data.mark ??
                    data.marks ??
                    5;

                  const handleDirectRemove = (e: React.MouseEvent) => {
                    e.stopPropagation();
                    if (!paperId) return;
                    removeQuestion({
                      questionPaperId: paperId,
                      questionId: data.id || item.id || b.id,
                      questionType: category as any,
                    });
                  };

                  return (
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-border/60 select-none">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="h-6 px-2.5 rounded-full text-xs font-bold bg-primary/10 text-primary flex items-center shrink-0">
                          {toBengaliDigits(mNum)} নং
                        </span>
                        <span className="text-xs font-semibold text-muted-foreground font-headline truncate">
                          {getQuestionTypeBengaliName(category)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                        {/* MCQ Option & Statement Layout Toggles */}
                        {isMcq && (
                          <div className="flex items-center rounded-lg border border-border/80 overflow-hidden bg-background shadow-2xs text-xs">
                            {hasStatements && (
                              <div className="flex items-center border-r border-border/70 bg-muted/30">
                                <span className="px-1.5 py-0.5 text-[10px] text-muted-foreground font-semibold">
                                  বিবৃতি:
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setMcqStatementLayout(item.id || b.id, 1)}
                                  className={`px-1.5 py-1 text-xs transition-colors cursor-pointer ${
                                    stmtColumns === 1
                                      ? "bg-primary/15 text-primary font-bold"
                                      : "text-muted-foreground hover:bg-muted"
                                  }`}
                                  title="প্রতি লাইনে ১টি বিবৃতি"
                                >
                                  1
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setMcqStatementLayout(item.id || b.id, 2)}
                                  className={`px-1.5 py-1 text-xs border-l transition-colors cursor-pointer ${
                                    stmtColumns === 2
                                      ? "bg-primary/15 text-primary font-bold"
                                      : "text-muted-foreground hover:bg-muted"
                                  }`}
                                  title="প্রতি লাইনে ২টি বিবৃতি"
                                >
                                  2
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setMcqStatementLayout(item.id || b.id, 4)}
                                  className={`px-1.5 py-1 text-xs border-l transition-colors cursor-pointer ${
                                    stmtColumns === 4
                                      ? "bg-primary/15 text-primary font-bold"
                                      : "text-muted-foreground hover:bg-muted"
                                  }`}
                                  title="সব এক লাইনে"
                                >
                                  4
                                </button>
                              </div>
                            )}

                            <div className="flex items-center">
                              {hasStatements && (
                                <span className="px-1.5 py-0.5 text-[10px] text-muted-foreground font-semibold border-r bg-muted/30">
                                  অপশন:
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => setMcqOptionLayout(item.id || b.id, 1)}
                                className={`px-2 py-1 text-xs transition-colors cursor-pointer ${
                                  optColumns === 1
                                    ? "bg-primary/15 text-primary font-bold"
                                    : "text-muted-foreground hover:bg-muted"
                                }`}
                                title="প্রতি লাইনে ১টি অপশন"
                              >
                                1
                              </button>
                              <button
                                type="button"
                                onClick={() => setMcqOptionLayout(item.id || b.id, 2)}
                                className={`px-2 py-1 text-xs border-l transition-colors cursor-pointer ${
                                  optColumns === 2
                                    ? "bg-primary/15 text-primary font-bold"
                                    : "text-muted-foreground hover:bg-muted"
                                }`}
                                title="প্রতি লাইনে ২টি অপশন"
                              >
                                2
                              </button>
                              <button
                                type="button"
                                onClick={() => setMcqOptionLayout(item.id || b.id, 4)}
                                className={`px-2 py-1 text-xs border-l transition-colors cursor-pointer ${
                                  optColumns === 4
                                    ? "bg-primary/15 text-primary font-bold"
                                    : "text-muted-foreground hover:bg-muted"
                                }`}
                                title="প্রতি লাইনে ৪টি অপশন"
                              >
                                4
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Break Control Button */}
                        <BlockBreakButton
                          id={(item?.id || b.id) as string}
                          showText={false}
                          className="h-7 px-2 rounded-lg border border-border/60 bg-card shadow-2xs hover:bg-muted/60"
                        />

                        {/* Position Control Button */}
                        <QuestionPositionControl
                          paperId={paperId}
                          questionPaperQuestionId={(item?.id || b.id) as string}
                          canMoveUp={item?.canMoveUp}
                          canMoveDown={item?.canMoveDown}
                          siblingQuestions={item?.siblingQuestions}
                          alternatives={item?.alternatives}
                          sectionSlotMove={item?.sectionSlotMove}
                          className="h-7 px-2 rounded-lg border border-border/60 bg-card shadow-2xs hover:bg-muted/60"
                        />

                        {/* Seen Comprehension Sub-Questions Button */}
                        {canConfigSeenSubQuestions && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              window.dispatchEvent(
                                new CustomEvent(
                                  b.type === "question-unseen-comprehension"
                                    ? "shikhonary:open-unseen-subquestions"
                                    : "shikhonary:open-seen-subquestions",
                                  {
                                    detail: { itemId: item.id || b.id },
                                  }
                                )
                              );
                            }}
                            className="h-7 px-2 rounded-lg bg-primary/10 hover:bg-primary/15 border border-primary/25 text-primary font-headline font-bold text-xs flex items-center gap-1 transition-all active:scale-95 cursor-pointer shadow-2xs"
                            title="উপ-প্রশ্ন সিলেক্ট বা পরিবর্তন করুন"
                          >
                            <ListFilter className="w-3.5 h-3.5" />
                            <span>
                              উপ-প্রশ্ন ({toBengaliDigits(seenSelectedCount)}/{toBengaliDigits(seenAllQuestions.length)})
                            </span>
                          </button>
                        )}

                        {/* Add Alternative (অথবা) Button */}
                        {canAddAlternative && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setFlowAltTarget({
                                primaryQuestionId: item.id || b.id,
                                primaryQuestionContentId: data.id,
                                primaryQuestionType: category as QuestionTypeCode,
                                subjectId: resolvedSubjectId,
                                primaryMarks: resolvedMarks,
                                masterNumber: mNum,
                                distributionId: distId,
                              });
                            }}
                            className="h-7 px-2 rounded-lg bg-primary/10 hover:bg-primary/15 border border-primary/25 text-primary font-headline font-bold text-xs flex items-center gap-1 transition-all active:scale-95 cursor-pointer shadow-2xs"
                            title="বিকল্প (অথবা) প্রশ্ন যুক্ত করুন"
                          >
                            <Split className="w-3.5 h-3.5" />
                            <span>অথবা</span>
                          </button>
                        )}

                        {/* Direct Exchange Button */}
                        {!isPublished && (
                          <button
                            type="button"
                            onClick={handleDirectExchange}
                            className="h-7 px-2.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-500/30 text-indigo-700 dark:text-indigo-300 font-headline font-bold text-xs flex items-center gap-1 transition-all active:scale-95 cursor-pointer shadow-2xs"
                            title="প্রশ্ন পরিবর্তন (এক্সচেঞ্জ) করুন"
                          >
                            <ArrowLeftRight className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                            <span>পরিবর্তন</span>
                          </button>
                        )}

                        {/* Direct Remove Button */}
                        {!isPublished && (
                          <button
                            type="button"
                            onClick={handleDirectRemove}
                            className="h-7 w-7 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive flex items-center justify-center transition-all cursor-pointer border border-border/60 bg-card active:scale-95"
                            title="প্রশ্নটি ডিলিট করুন"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <style dangerouslySetInnerHTML={{ __html: `
        [data-no-alternative="true"] button[title*="অথবা"],
        [data-no-alternative="true"] button[title*="বিকল্প"] {
          display: none !important;
        }
      `}} />
      {isPublished && (
                          <span className="h-7 px-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 text-[11px] font-semibold flex items-center gap-1 select-none">
                            <Lock className="w-3 h-3" /> সুরক্ষিত
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })()}
                <BlockRenderer block={b} />
                <BlockBreakIndicator id={((b.data as any)?.item?.id || b.id) as string} position="after" />
              </div>
            );
          })}

        {/* OMR Sheet Block in Flow View */}
        {settings.showOMRSheet && (
          <div className="w-full bg-card rounded-2xl border border-border/80 shadow-xs p-3.5 sm:p-5">
            <OMRBlock />
          </div>
        )}
      </div>
      </BuilderRenderModeProvider>

      {/* ── WYSIWYG Print Sheet Layout (Desktop or Mobile when mobileViewMode === "sheet" or when exporting) ── */}
      <div
        className={cn(
          "w-max min-w-full mx-auto flex flex-col items-center gap-8 sm:gap-12 print:hidden",
          mobileViewMode === "sheet" || isExporting ? "flex" : "hidden xl:flex"
        )}
      >
        {pages.map((page, pageIdx) => {
          const pageWidthMm = page.isOMRPage ? 210 : canvasWidth;
          const pageHeightMm = page.isOMRPage ? 297 : canvasMinHeight;

          return (
          <div
            key={`page-wrapper-${pageIdx}`}
            className="shrink-0 flex flex-col items-center gap-3 w-max"
            data-page-index={pageIdx}
          >
            {page.isOMRPage ? (
              <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50/80 dark:bg-emerald-950/40 shadow-xs border border-emerald-200/70 dark:border-emerald-800/40 px-3 py-1 rounded-xl select-none">
                OMR উত্তরপত্র (A4 Portrait){typeof page.omrPageIndex === "number" && pages.filter((p) => p.isOMRPage).length > 1 ? ` — পাতা ${page.omrPageIndex + 1}` : ""}
              </div>
            ) : settings.duplicateSinglePage ? (
              <div className="text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50/80 dark:bg-indigo-950/60 shadow-xs border border-indigo-200/60 dark:border-indigo-800/40 px-3.5 py-1 rounded-xl select-none flex items-center gap-1.5 font-headline">
                <Scissors className="w-3.5 h-3.5" />
                <span>{pages.length > 1 ? `কপি ${pageIdx + 1} (ডুপ্লিকেট)` : "১ পাতায় ২টি কপি (মাঝখানে কাটার দাগ)"}</span>
              </div>
            ) : settings.bookFoldLayout ? (
              <div className="text-xs font-semibold text-muted-foreground bg-card shadow-xs border border-border px-3 py-1 rounded-xl select-none">
                বুকলেট পৃষ্ঠা - {pageIdx + 1}
              </div>
            ) : (
              <div className="text-xs font-semibold text-muted-foreground bg-card shadow-xs border border-border px-3 py-1 rounded-xl select-none">
                পৃষ্ঠা - {pageIdx + 1}
              </div>
            )}
            <div
              className="bg-white shadow-xl relative shrink-0 border border-slate-200/80 overflow-hidden"
              style={{
                width: `${Math.ceil(pageWidthMm * 3.779528 * zoomFactor)}px`,
                height: `${Math.ceil(pageHeightMm * 3.779528 * zoomFactor)}px`,
                position: "relative",
              }}
            >
              {renderPage(page, pageIdx)}
            </div>
          </div>
          );
        })}
      </div>

      {/* ── Tablet Floating Canvas Switcher Dock (md to xl; mobile uses MobileStudioDock) ── */}
      {!isExporting && (
        <div className="hidden md:flex xl:hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-30 max-w-[calc(100vw-20px)] sm:max-w-lg w-max items-center flex-nowrap whitespace-nowrap gap-1 sm:gap-1.5 p-1 sm:p-1.5 rounded-full bg-card/95 backdrop-blur-2xl border border-border shadow-xl select-none">
        <button
          type="button"
          onClick={() => setMobileViewMode("flow")}
          className={cn(
            "h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-full text-[11px] sm:text-xs font-headline font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap",
            mobileViewMode === "flow"
              ? "bg-indigo-600 text-white shadow-xs"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
          )}
        >
          <LayoutList className="w-3.5 h-3.5 shrink-0" />
          <span>স্মার্ট এডিটর</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileViewMode("sheet")}
          className={cn(
            "h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-full text-[11px] sm:text-xs font-headline font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap",
            mobileViewMode === "sheet"
              ? "bg-indigo-600 text-white shadow-xs"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
          )}
        >
          <FileText className="w-3.5 h-3.5 shrink-0" />
          <span>প্রিন্ট শিট ({toBengaliDigits(pages.length)})</span>
        </button>

        {mobileViewMode === "sheet" && (
          <button
            type="button"
            onClick={() => {
              if (pinchZoom !== null || is100PercentZoom || zoom !== "auto") {
                setPinchZoom(null);
                setIs100PercentZoom(false);
                useBuilderStore.getState().setZoom("auto");
              } else {
                setPinchZoom(null);
                setIs100PercentZoom(true);
                useBuilderStore.getState().setZoom(1.0);
              }
            }}
            className="h-8 sm:h-9 px-2.5 sm:px-3 rounded-full text-[11px] sm:text-xs font-headline font-bold bg-muted hover:bg-muted/80 text-foreground border border-border/60 transition-all flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
            title="জুম মোড পরিবর্তন বা রিসেট করুন"
          >
            <ZoomIn className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>
              {pinchZoom !== null
                ? `${toBengaliDigits(Math.round(pinchZoom * 100))}%`
                : (is100PercentZoom || zoom === 1.0)
                ? "১০০%"
                : "ফিট"}
            </span>
          </button>
        )}
      </div>
      )}

      {/* Native Browser Print Layout (Hidden in UI) */}
      <style type="text/css" media="print">
        {`
          @page {
            size: ${settings.paperSize || 'A4'} ${settings.paperOrientation || 'portrait'};
            margin: 0 !important;
          }
        `}
      </style>
      <div 
        className="hidden print:block w-full bg-white text-black"
        style={{
          fontFamily: settings.fontFamily,
          fontSize: `${settings.fontSize}pt`,
          lineHeight: settings.lineHeight,
        }}
      >
        {settings.showWatermark && (settings.watermark || settings.institutionName) && (
          <div 
            className="fixed inset-0 flex items-center justify-center pointer-events-none select-none z-0"
          >
            <div 
              className="font-bold whitespace-nowrap text-black/10"
              style={{ 
                fontSize: '100px', 
                transform: 'rotate(-45deg)',
              }}
            >
              {settings.watermark || settings.institutionName}
            </div>
          </div>
        )}

        <table className="w-full">
          <thead>
            <tr>
              <td style={{ height: `${settings.margins.top}mm` }}></td>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ 
                paddingLeft: `${settings.margins.left}mm`, 
                paddingRight: `${settings.margins.right}mm` 
              }}>
                <div className="relative z-10 w-full">
                  {blocks.filter(b => b.type === "header-full").map(b => (
                    <div key={`print-header-${b.id}`} className="mb-3 w-full">
                      <BlockRenderer block={b} />
                    </div>
                  ))}

                  <div style={{ 
                    columnCount: settings.columns, 
                    columnGap: `${effectiveColumnGapMm}mm`,
                    columnRule: settings.showColumnDivider ? (settings.duplicateSinglePage ? '1px dashed #94a3b8' : '1px solid #e2e8f0') : 'none'
                  }}>
                    {blocks.filter(b => b.type !== "header-full").map((b, idx) => {
                      const blockBreak = settings.blockBreaks?.[b.id] || settings.blockBreaks?.[(b.data as any)?.item?.id] || "none";
                      const breakClass =
                        blockBreak === "page"
                          ? "break-before-page"
                          : blockBreak === "column"
                          ? "break-before-column"
                          : blockBreak === "page-after"
                          ? "break-after-page"
                          : blockBreak === "column-after"
                          ? "break-after-column"
                          : "break-inside-avoid";
                      
                      return (
                        <div key={`print-block-${b.id}-${idx}`} className={`w-full ${breakClass}`} style={{ marginBottom: `${getEffectiveBlockGap(b)}px` }}>
                          <BlockRenderer block={b} />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td style={{ height: `${settings.margins.bottom}mm`, verticalAlign: 'bottom', paddingBottom: '8px' }}>
                {effectiveShowAppBranding && (
                  <div className="text-center text-[10px] text-black/40 italic w-full">
                    Powered by Shikhonary
                  </div>
                )}
              </td>
            </tr>
          </tfoot>
        </table>

        {/* OMR Block is placed outside the margin-constrained table to span the full edge-to-edge width! */}
        {settings.showOMRSheet && (
          <div className="break-before-page w-full bg-white relative">
            <OMRBlock />
          </div>
        )}
      </div>

      {flowAltTarget && paperId && (
        <AddAlternativeModal
          open={Boolean(flowAltTarget)}
          onOpenChange={(open) => {
            if (!open) setFlowAltTarget(null);
          }}
          paperId={paperId}
          primaryQuestionId={flowAltTarget.primaryQuestionId}
          primaryQuestionContentId={flowAltTarget.primaryQuestionContentId}
          primaryQuestionType={flowAltTarget.primaryQuestionType}
          subjectId={flowAltTarget.subjectId}
          primaryMarks={flowAltTarget.primaryMarks}
          masterNumber={flowAltTarget.masterNumber}
          distributionId={flowAltTarget.distributionId}
        />
      )}
    </div>
    </QuestionAttachmentImageRendererContext.Provider>
    </QuestionAttachmentTextRendererContext.Provider>
  );
};
