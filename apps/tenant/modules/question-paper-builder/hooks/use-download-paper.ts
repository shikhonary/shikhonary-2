"use client";

import { useCallback, useRef } from "react";
import { getFontEmbedCSS, toCanvas } from "html-to-image";
import { jsPDF } from "jspdf";
import { toBengaliDigits } from "@workspace/utils";
import { useBuilderStore } from "../store/use-builder-store";
import { toast } from "@workspace/ui/components/sonner";

const PAPER_DIMENSIONS: Record<string, { w: number; h: number }> = {
  A4: { w: 210, h: 297 },
  Letter: { w: 216, h: 279 },
  Legal: { w: 216, h: 356 },
  A5: { w: 148, h: 210 },
};

type ExportImageFormat = "JPEG" | "PNG";

interface CapturedPageImage {
  dataUrl: string;
  format: ExportImageFormat;
  width: number;
  height: number;
}

/** Session-level cache so @font-face rules (SolaimanLipi, KaTeX, etc.) are serialized once instead of per page. */
let cachedFontEmbedCSS: string | null = null;

async function getSharedFontEmbedCSS(sampleNode: HTMLElement | undefined): Promise<string | undefined> {
  if (cachedFontEmbedCSS) return cachedFontEmbedCSS;
  if (!sampleNode) return undefined;
  try {
    const css = await getFontEmbedCSS(sampleNode);
    if (css && css.trim().length > 0) {
      cachedFontEmbedCSS = css;
      return css;
    }
  } catch (err) {
    console.warn("Failed to precompute fontEmbedCSS, falling back to per-call font resolution:", err);
  }
  return undefined;
}

/**
 * Waits for all fonts (especially SolaimanLipi) to be loaded and ready.
 */
async function waitForFonts(): Promise<void> {
  await document.fonts.ready;

  // Explicitly check SolaimanLipi — the primary Bengali font
  if (!document.fonts.check("12px SolaimanLipi")) {
    await new Promise((resolve) => setTimeout(resolve, 350));
  }
}

/** Resolves after the browser has painted a frame, keeping the loading UI animating smoothly. */
function nextPaint(): Promise<void> {
  return new Promise((resolve) =>
    requestAnimationFrame(() => setTimeout(resolve, 0))
  );
}

function releaseCanvas(canvas: HTMLCanvasElement | null | undefined) {
  if (!canvas) return;
  canvas.width = 0;
  canvas.height = 0;
}

/**
 * Pre-fetches unique cross-origin <img> URLs once with CORS reload so we avoid:
 * 1) Tainted non-CORS browser cache hits (which otherwise leave external UploadThing/CDN images blank), and
 * 2) Re-downloading the same logo/image on every page when cacheBust is disabled.
 */
async function preInlineExternalImages(rootNodes: HTMLElement[]): Promise<() => void> {
  if (typeof window === "undefined") return () => {};

  const imgElements: HTMLImageElement[] = [];
  for (const root of rootNodes) {
    const imgs = Array.from(root.querySelectorAll<HTMLImageElement>("img"));
    for (const img of imgs) {
      if (img.closest(".print\\:hidden") || img.closest('[data-export-hide="true"]')) continue;
      const src = img.currentSrc || img.getAttribute("src") || "";
      if (!src || src.startsWith("data:") || src.startsWith("blob:")) continue;
      try {
        const parsed = new URL(src, window.location.href);
        if (parsed.origin !== window.location.origin) {
          imgElements.push(img);
        }
      } catch {
        // Ignore malformed URLs
      }
    }
  }

  if (imgElements.length === 0) return () => {};

  const uniqueUrls = Array.from(
    new Set(imgElements.map((img) => img.currentSrc || img.getAttribute("src") || "").filter(Boolean))
  );

  const dataUrlMap = new Map<string, string>();

  await Promise.all(
    uniqueUrls.map(async (url) => {
      try {
        let res = await fetch(url, { mode: "cors", credentials: "omit", cache: "reload" });
        if (!res.ok) {
          const sep = url.includes("?") ? "&" : "?";
          res = await fetch(`${url}${sep}__cb=${Date.now()}`, {
            mode: "cors",
            credentials: "omit",
          });
        }
        if (!res.ok) return;
        const blob = await res.blob();
        const dataUrl = await new Promise<string | null>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () =>
            resolve(typeof reader.result === "string" ? reader.result : null);
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(blob);
        });
        if (dataUrl) {
          dataUrlMap.set(url, dataUrl);
        }
      } catch (err) {
        console.warn("Failed to pre-inline external image for PDF export:", url, err);
      }
    })
  );

  if (dataUrlMap.size === 0) return () => {};

  const originals: Array<{ img: HTMLImageElement; srcAttr: string | null; srcsetAttr: string | null }> = [];
  for (const img of imgElements) {
    const key = img.currentSrc || img.getAttribute("src") || "";
    const inlined = dataUrlMap.get(key);
    if (!inlined) continue;
    originals.push({
      img,
      srcAttr: img.getAttribute("src"),
      srcsetAttr: img.getAttribute("srcset"),
    });
    if (img.hasAttribute("srcset")) {
      img.removeAttribute("srcset");
    }
    img.setAttribute("src", inlined);
  }

  return () => {
    for (const { img, srcAttr, srcsetAttr } of originals) {
      if (srcAttr !== null) img.setAttribute("src", srcAttr);
      else img.removeAttribute("src");
      if (srcsetAttr !== null) img.setAttribute("srcset", srcsetAttr);
    }
  };
}

/** Places a page image inside the target box while strictly preserving its natural aspect ratio. */
function placePage(pdf: jsPDF, img: CapturedPageImage, x: number, y: number, w: number, h: number) {
  if (!img.dataUrl || !img.dataUrl.startsWith("data:image/") || img.dataUrl.length < 100) {
    throw new Error("Invalid page image data. PDF export failed.");
  }
  const imgAspect = img.width > 0 && img.height > 0 ? img.width / img.height : w / h;
  const boxAspect = w / h;
  let dw = w;
  let dh = h;

  if (imgAspect > boxAspect) {
    dh = w / imgAspect;
  } else {
    dw = h * imgAspect;
  }

  pdf.addImage(
    img.dataUrl,
    img.format,
    x + (w - dw) / 2,
    y + (h - dh) / 2,
    dw,
    dh,
    undefined,
    "FAST",
  );
}

/**
 * Hardware-accelerated canvas finalization:
 * Ensures a pure white background, applies subtle GPU contrast sharpening so thin Bengali
 * strokes print crisp without a 50M-byte main-thread pixel loop, and encodes directly
 * to JPEG (for question papers) or lossless PNG (for OMR sheets).
 */
function finalizeCapturedCanvas(
  rawCanvas: HTMLCanvasElement,
  format: ExportImageFormat,
): CapturedPageImage {
  const width = rawCanvas.width;
  const height = rawCanvas.height;
  const mimeType = format === "JPEG" ? "image/jpeg" : "image/png";
  const quality = format === "JPEG" ? 0.94 : undefined;

  const outCanvas = document.createElement("canvas");
  outCanvas.width = width;
  outCanvas.height = height;
  const ctx = outCanvas.getContext("2d", { alpha: false });

  if (!ctx) {
    const fallbackUrl = rawCanvas.toDataURL(mimeType, quality);
    releaseCanvas(outCanvas);
    return { dataUrl: fallbackUrl, format, width, height };
  }

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  if (format === "JPEG" && "filter" in ctx) {
    // Keeps near-white (243..255) clamped at pure #ffffff while deepening anti-aliased dark gray text edges
    ctx.filter = "contrast(1.1)";
  }
  ctx.drawImage(rawCanvas, 0, 0);
  ctx.filter = "none";

  const dataUrl = outCanvas.toDataURL(mimeType, quality);
  releaseCanvas(outCanvas);

  return {
    dataUrl,
    format,
    width,
    height,
  };
}

/** Temporary style ensuring crisp font rendering, slight ink weight for thin matras, and pure-black body text during PDF capture. */
function injectExportStyle(isOmr = false): HTMLStyleElement {
  const style = document.createElement("style");
  style.setAttribute("data-export-style", "true");
  style.textContent = `
    [data-page-content], [data-page-content] * {
      text-rendering: geometricPrecision;
      -webkit-font-smoothing: antialiased;
    }
    ${
      isOmr
        ? ""
        : `[data-page-content] {
      -webkit-text-stroke: 0.12px currentColor;
    }`
    }
    [data-page-content] {
      color: #000000 !important;
    }
    [data-page-content] h1,
    [data-page-content] h2,
    [data-page-content] h3,
    [data-page-content] h4,
    [data-page-content] h5,
    [data-page-content] h6,
    [data-page-content] p,
    [data-page-content] span:not([class*="text-black/"]),
    [data-page-content] div:not([class*="text-black/"]),
    [data-page-content] .text-foreground {
      color: #000000 !important;
    }
  `;
  document.head.appendChild(style);
  return style;
}

/**
 * Filter function for html-to-image: excludes interactive-only elements
 * that shouldn't appear in the downloaded PDF.
 */
function exportFilter(node: HTMLElement): boolean {
  if (node.classList?.contains("print:hidden")) return false;
  if (node.id === "page-content-measurer") return false;
  if (node.dataset?.exportHide === "true") return false;
  return true;
}

function patchCrossOriginCssRules(): () => void {
  if (typeof CSSStyleSheet === "undefined") return () => {};
  const originalDescriptor = Object.getOwnPropertyDescriptor(
    CSSStyleSheet.prototype,
    "cssRules",
  );
  const originalGet = originalDescriptor?.get;
  if (!originalGet) return () => {};

  try {
    Object.defineProperty(CSSStyleSheet.prototype, "cssRules", {
      get() {
        try {
          return originalGet.call(this);
        } catch {
          return [];
        }
      },
      configurable: true,
    });
  } catch (err) {
    console.warn("Failed to patch CSSStyleSheet.prototype.cssRules:", err);
    return () => {};
  }

  return () => {
    try {
      Object.defineProperty(CSSStyleSheet.prototype, "cssRules", originalDescriptor);
    } catch (err) {
      console.warn("Failed to restore CSSStyleSheet.prototype.cssRules:", err);
    }
  };
}

function getExportRatios(): number[] {
  const isMobile =
    typeof window !== "undefined" &&
    (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
      window.innerWidth < 1024 ||
      (typeof navigator.maxTouchPoints === "number" &&
        navigator.maxTouchPoints > 1 &&
        window.innerWidth < 1280));
  return isMobile ? [2, 1.75, 1.5] : [2.5, 2, 1.5];
}

async function captureElementToImage(
  node: HTMLElement,
  ratios: number[],
  format: ExportImageFormat,
  fontEmbedCSS?: string,
): Promise<CapturedPageImage> {
  const cloneStyle: Record<string, string> = { transform: "none" };
  for (let r = 0; r < ratios.length; r++) {
    let rawCanvas: HTMLCanvasElement | null = null;
    try {
      rawCanvas = await toCanvas(node, {
        pixelRatio: ratios[r],
        filter: exportFilter,
        cacheBust: false,
        backgroundColor: "#ffffff",
        style: cloneStyle,
        ...(fontEmbedCSS ? { fontEmbedCSS } : {}),
      });
      if (rawCanvas && rawCanvas.width > 0 && rawCanvas.height > 0) {
        const finalized = finalizeCapturedCanvas(rawCanvas, format);
        releaseCanvas(rawCanvas);
        if (finalized.dataUrl && finalized.dataUrl.startsWith("data:image/") && finalized.dataUrl.length > 100) {
          return finalized;
        }
      }
      throw new Error(`Incomplete canvas data at pixelRatio ${ratios[r]}`);
    } catch (err) {
      releaseCanvas(rawCanvas);
      console.warn(`Capture attempt failed at ratio ${ratios[r]}:`, err);
      if (r === ratios.length - 1) throw err;
    }
  }
  throw new Error("Failed to capture page image.");
}

interface UseDownloadPaperOptions {
  paperTitle?: string;
}

export function useDownloadPaper({ paperTitle }: UseDownloadPaperOptions = {}) {
  const isDownloadingRef = useRef(false);

  const downloadAsPdf = useCallback(async () => {
    if (isDownloadingRef.current) return;
    isDownloadingRef.current = true;

    const {
      settings,
      zoom: originalZoom,
      setIsExporting,
      setExportProgress,
    } = useBuilderStore.getState();

    setIsExporting(true);
    setExportProgress(null);
    await nextPaint();
    await new Promise((resolve) => setTimeout(resolve, 60));

    let restoreCssRules: () => void = () => {};
    let restoreInlinedImages: () => void = () => {};
    let exportStyleEl: HTMLStyleElement | null = null;

    try {
      restoreCssRules = patchCrossOriginCssRules();
      await waitForFonts();

      // Find ONLY question paper pages (strictly exclude OMR pages)
      let pageNodes: HTMLElement[] = [];

      const isQuestionPageNode = (el: HTMLElement) =>
        el.offsetWidth > 0 &&
        el.offsetHeight > 0 &&
        el.getAttribute("data-omr-page") !== "true" &&
        !el.querySelector('[data-omr-sheet="true"]');

      for (let attempt = 0; attempt < 20; attempt++) {
        if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, 120));

        let found = Array.from(document.querySelectorAll<HTMLElement>("[data-page-content]"));

        if (found.length === 0) {
          const wrappers = Array.from(document.querySelectorAll<HTMLElement>("[data-page-index]"));
          found = wrappers
            .map(
              (w) =>
                w.querySelector<HTMLElement>("[data-page-content]") ||
                (w.querySelector(".shadow-xl") as HTMLElement) ||
                (w.firstElementChild as HTMLElement) ||
                w,
            )
            .filter(Boolean);
        }

        if (found.length === 0) {
          const printContainer = document.getElementById("print-container");
          if (printContainer) {
            found = Array.from(printContainer.querySelectorAll<HTMLElement>(".shadow-xl"));
          }
        }

        const visibleNodes = found.filter(isQuestionPageNode);
        if (visibleNodes.length > 0) {
          pageNodes = visibleNodes;
          break;
        }
      }

      if (pageNodes.length === 0) {
        const printContainer = document.getElementById("print-container");
        if (printContainer) {
          const canvasWrap =
            printContainer.querySelector<HTMLElement>(".print\\:hidden") || printContainer;
          pageNodes = [canvasWrap];
        }
      }

      pageNodes.sort((a, b) => {
        const idxA = parseInt(
          a.getAttribute("data-page-seq-index") ||
            a.getAttribute("data-page-index") ||
            a.parentElement?.getAttribute("data-page-index") ||
            "0",
          10,
        );
        const idxB = parseInt(
          b.getAttribute("data-page-seq-index") ||
            b.getAttribute("data-page-index") ||
            b.parentElement?.getAttribute("data-page-index") ||
            "0",
          10,
        );
        return idxA - idxB;
      });

      const isBookFold = Boolean(settings.bookFoldLayout);
      const isSideBySide = isBookFold;
      const dims = PAPER_DIMENSIONS[settings.paperSize] ?? PAPER_DIMENSIONS.A4!;
      const isLandscape = settings.paperOrientation === "landscape";

      const logicalWidth = isLandscape ? dims!.h : dims!.w;
      const logicalHeight = isLandscape ? dims!.w : dims!.h;

      const pdfWidth = isSideBySide ? logicalWidth * 2 : logicalWidth;
      const pdfHeight = logicalHeight;

      const pdf = new jsPDF({
        orientation: isSideBySide ? "landscape" : isLandscape ? "landscape" : "portrait",
        unit: "mm",
        format: [pdfWidth, pdfHeight],
        compress: true,
      });

      setExportProgress({ current: 0, total: pageNodes.length });
      await nextPaint();

      // Pre-compute fonts & inline unique cross-origin images ONCE across all pages
      const [fontEmbedCSS, cleanupImages] = await Promise.all([
        getSharedFontEmbedCSS(pageNodes[0]),
        preInlineExternalImages(pageNodes),
      ]);
      restoreInlinedImages = cleanupImages;

      const ratios = getExportRatios();
      const pageImages: Array<CapturedPageImage | null> = [];
      exportStyleEl = injectExportStyle(false);

      for (let i = 0; i < pageNodes.length; i++) {
        const pageNode = pageNodes[i];
        if (!pageNode) continue;

        setExportProgress({ current: i, total: pageNodes.length });
        await nextPaint();

        const captured = await captureElementToImage(
          pageNode,
          ratios,
          "JPEG",
          fontEmbedCSS,
        );
        pageImages.push(captured);
        setExportProgress({ current: i + 1, total: pageNodes.length });
      }

      await nextPaint();
      exportStyleEl.remove();
      exportStyleEl = null;

      if (isBookFold) {
        while (pageImages.length % 4 !== 0) {
          pageImages.push(null);
        }

        const S = pageImages.length / 4;
        let addedFirst = false;

        for (let i = 0; i < S; i++) {
          const frontLeftIdx = pageImages.length - 1 - 2 * i;
          const frontRightIdx = 2 * i;
          const frontLeftImg = pageImages[frontLeftIdx];
          const frontRightImg = pageImages[frontRightIdx];

          if (addedFirst) {
            pdf.addPage([pdfWidth, pdfHeight], "landscape");
          } else {
            addedFirst = true;
          }

          if (frontLeftImg) {
            placePage(pdf, frontLeftImg, 0, 0, logicalWidth, logicalHeight);
          }
          if (frontRightImg) {
            placePage(pdf, frontRightImg, logicalWidth, 0, logicalWidth, logicalHeight);
          }

          const backLeftIdx = 2 * i + 1;
          const backRightIdx = pageImages.length - 2 - 2 * i;
          const backLeftImg = pageImages[backLeftIdx];
          const backRightImg = pageImages[backRightIdx];

          pdf.addPage([pdfWidth, pdfHeight], "landscape");

          if (backLeftImg) {
            placePage(pdf, backLeftImg, 0, 0, logicalWidth, logicalHeight);
          }
          if (backRightImg) {
            placePage(pdf, backRightImg, logicalWidth, 0, logicalWidth, logicalHeight);
          }
        }
      } else {
        for (let i = 0; i < pageImages.length; i++) {
          const img = pageImages[i];
          if (!img) continue;

          if (i > 0) {
            pdf.addPage([pdfWidth, pdfHeight], isLandscape ? "l" : "p");
          }
          placePage(pdf, img, 0, 0, pdfWidth, pdfHeight);
        }
      }

      const paperId = useBuilderStore.getState().paperId;
      pdf.setProperties({
        title: paperTitle || settings.examName || "Shikhonary Question Paper",
        subject: settings.institutionName || "Shikhonary Tenant Export",
        creator: "Shikhonary Portal",
        keywords: `shikhonary:${paperId || "paper"}:${Date.now()}`,
      });

      const filename = paperTitle
        ? `${paperTitle.replace(/[<>:"/\\|?*]/g, "_")}.pdf`
        : "question-paper.pdf";
      pdf.save(filename);

      toast.success("প্রশ্নপত্রের পিডিএফ ডাউনলোড সম্পন্ন হয়েছে");
    } catch (error: any) {
      console.error("PDF download failed:", error);
      toast.error(error?.message || "পিডিএফ তৈরি করতে ব্যর্থ হয়েছে");
    } finally {
      (exportStyleEl as HTMLStyleElement | null)?.remove();
      restoreInlinedImages();
      restoreCssRules();

      const {
        setZoom: restoreZoom,
        setIsExporting: restoreExporting,
        setExportProgress: restoreProgress,
      } = useBuilderStore.getState();
      restoreZoom(originalZoom);
      restoreExporting(false);
      restoreProgress(null);
      isDownloadingRef.current = false;
    }
  }, [paperTitle]);

  const downloadOmrAsPdf = useCallback(async (options?: { bypassPublishCheck?: boolean }) => {
    if (isDownloadingRef.current) return;

    const {
      settings,
      isPublished,
      zoom: originalZoom,
      setIsExporting,
      setExportProgress,
    } = useBuilderStore.getState();

    if (!options?.bypassPublishCheck && !isPublished) {
      toast.warning("সঠিক উত্তরপত্র কী সংরক্ষণের জন্য OMR ডাউনলোডের আগে প্রশ্নপত্রটি পাবলিশ করুন।");
      return;
    }

    if (!settings.showOMRSheet) {
      toast.error("প্রথমে সেটিংস থেকে OMR শিট যুক্ত করুন।");
      return;
    }

    isDownloadingRef.current = true;
    setIsExporting(true);
    setExportProgress({ current: 0, total: 1 });
    await nextPaint();
    await new Promise((resolve) => setTimeout(resolve, 60));

    let restoreCssRules: () => void = () => {};
    let restoreInlinedImages: () => void = () => {};
    let exportStyleEl: HTMLStyleElement | null = null;

    try {
      restoreCssRules = patchCrossOriginCssRules();
      await waitForFonts();

      let omrNodes: HTMLElement[] = [];
      for (let attempt = 0; attempt < 20; attempt++) {
        if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, 120));
        const visibleSheets = Array.from(
          document.querySelectorAll<HTMLElement>('[data-omr-sheet="true"]'),
        ).filter((el) => el.offsetWidth > 0 && el.offsetHeight > 0);
        if (visibleSheets.length > 0) {
          const seenPages = new Set<string>();
          omrNodes = visibleSheets
            .filter((el) => {
              const key = el.getAttribute("data-omr-sheet-page") || "1";
              if (seenPages.has(key)) return false;
              seenPages.add(key);
              return true;
            })
            .sort(
              (a, b) =>
                Number(a.getAttribute("data-omr-sheet-page") || 1) -
                Number(b.getAttribute("data-omr-sheet-page") || 1),
            );
          break;
        }
      }

      if (omrNodes.length === 0) {
        throw new Error("OMR শিটটি রেন্ডার করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।");
      }

      const [fontEmbedCSS, cleanupImages] = await Promise.all([
        getSharedFontEmbedCSS(omrNodes[0]),
        preInlineExternalImages(omrNodes),
      ]);
      restoreInlinedImages = cleanupImages;

      exportStyleEl = injectExportStyle(true);
      await nextPaint();
      const ratios = getExportRatios();
      const capturedImgs: CapturedPageImage[] = [];
      for (let idx = 0; idx < omrNodes.length; idx++) {
        setExportProgress({ current: idx, total: omrNodes.length });
        await nextPaint();
        // Keep lossless PNG for OMR sheets so ArUco corners & QR edges stay 100% artifact-free
        const captured = await captureElementToImage(
          omrNodes[idx]!,
          ratios,
          "PNG",
          fontEmbedCSS,
        );
        capturedImgs.push(captured);
      }
      exportStyleEl.remove();
      exportStyleEl = null;

      // Always export OMR pages as exact A4 Portrait (210mm x 297mm) master sheets
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
        compress: true,
      });
      capturedImgs.forEach((img, idx) => {
        if (idx > 0) pdf.addPage("a4", "portrait");
        placePage(pdf, img, 0, 0, 210, 297);
      });

      const baseTitle = paperTitle || settings.examName || "omr-sheet";
      const filename = `${baseTitle.replace(/[<>:"/\\|?*]/g, "_")}_OMR.pdf`;
      pdf.save(filename);

      setExportProgress({ current: omrNodes.length, total: omrNodes.length });
      toast.success(
        omrNodes.length > 1
          ? `${toBengaliDigits(omrNodes.length)} পাতার OMR শিট পিডিএফ ডাউনলোড সম্পন্ন হয়েছে`
          : "OMR শিট পিডিএফ ডাউনলোড সম্পন্ন হয়েছে",
      );
    } catch (error: any) {
      console.error("OMR PDF download failed:", error);
      toast.error(error?.message || "OMR পিডিএফ তৈরি করতে ব্যর্থ হয়েছে");
    } finally {
      (exportStyleEl as HTMLStyleElement | null)?.remove();
      restoreInlinedImages();
      restoreCssRules();

      const {
        setZoom: restoreZoom,
        setIsExporting: restoreExporting,
        setExportProgress: restoreProgress,
      } = useBuilderStore.getState();
      restoreZoom(originalZoom);
      restoreExporting(false);
      restoreProgress(null);
      isDownloadingRef.current = false;
    }
  }, [paperTitle]);

  const isDownloading = useBuilderStore((state) => state.isExporting);

  return { downloadAsPdf, downloadOmrAsPdf, isDownloading };
}
