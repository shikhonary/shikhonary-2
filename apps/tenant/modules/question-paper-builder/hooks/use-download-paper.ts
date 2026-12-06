"use client";

import { useCallback, useRef } from "react";
import { toPng } from "html-to-image";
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

/**
 * Waits for all fonts (especially SolaimanLipi) to be loaded and ready.
 */
async function waitForFonts(): Promise<void> {
  await document.fonts.ready;

  // Explicitly check SolaimanLipi — the primary Bengali font
  if (!document.fonts.check("12px SolaimanLipi")) {
    // Give it a moment to load if not yet available
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
}

/** Resolves after the browser has painted a frame, keeping the loading UI animating. */
function nextPaint(): Promise<void> {
  return new Promise((resolve) =>
    requestAnimationFrame(() => setTimeout(resolve, 0))
  );
}

interface CapturedPageImage {
  dataUrl: string;
  width: number;
  height: number;
}

/** Places a page image inside the target box while strictly preserving its natural aspect ratio. */
function placePage(pdf: jsPDF, img: CapturedPageImage, x: number, y: number, w: number, h: number) {
  if (!img.dataUrl || !img.dataUrl.startsWith("data:image/png;base64,") || img.dataUrl.length < 100) {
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

  pdf.addImage(img.dataUrl, "PNG", x + (w - dw) / 2, y + (h - dh) / 2, dw, dh, undefined, "FAST");
}

/** Reads natural dimensions and applies gentle gamma darkening so thin regular strokes print crisp and dark. */
function processExportImage(
  dataUrl: string,
  gamma = 1.55,
): Promise<CapturedPageImage> {
  return new Promise((resolve) => {
    if (!dataUrl || !dataUrl.startsWith("data:image/png;base64,") || dataUrl.length < 100) {
      resolve({ dataUrl, width: 0, height: 0 });
      return;
    }

    const image = new Image();
    image.onload = () => {
      const width = image.naturalWidth || image.width;
      const height = image.naturalHeight || image.height;
      if (!width || !height) {
        resolve({ dataUrl, width: 0, height: 0 });
        return;
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve({ dataUrl, width, height });
        return;
      }

      try {
        ctx.drawImage(image, 0, 0);
        const imageData = ctx.getImageData(0, 0, width, height);
        const pixels = imageData.data;

        // Precompute lookup table for fast per-channel gamma adjustment
        const lut = new Uint8ClampedArray(256);
        for (let v = 0; v < 256; v++) {
          lut[v] = v >= 248 ? v : Math.round(255 * Math.pow(v / 255, gamma));
        }

        for (let idx = 0; idx < pixels.length; idx += 4) {
          if ((pixels[idx + 3] ?? 0) === 0) continue;
          pixels[idx] = lut[pixels[idx] ?? 0] ?? 0;
          pixels[idx + 1] = lut[pixels[idx + 1] ?? 0] ?? 0;
          pixels[idx + 2] = lut[pixels[idx + 2] ?? 0] ?? 0;
        }

        ctx.putImageData(imageData, 0, 0);
        const processedUrl = canvas.toDataURL("image/png");
        if (processedUrl && processedUrl.startsWith("data:image/png;base64,") && processedUrl.length > 100) {
          resolve({
            dataUrl: processedUrl,
            width,
            height,
          });
          return;
        }
      } catch (err) {
        console.warn("Gamma darkening failed, falling back to raw capture:", err);
      }

      // Safe fallback to original valid dataUrl
      resolve({ dataUrl, width, height });
    };

    image.onerror = (e) => {
      console.warn("processExportImage image load error:", e);
      resolve({ dataUrl, width: 0, height: 0 });
    };

    image.src = dataUrl;
  });
}

/** Temporary style ensuring crisp font rendering and pure-black body text during PDF capture. */
function injectExportStyle(): HTMLStyleElement {
  const style = document.createElement("style");
  style.setAttribute("data-export-style", "true");
  style.textContent = `
    [data-page-content], [data-page-content] * {
      text-rendering: geometricPrecision;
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
  // Skip elements with print:hidden that are purely interactive
  if (node.classList?.contains("print:hidden")) return false;
  // Skip the measurement container
  if (node.id === "page-content-measurer") return false;
  // Skip data-export-hide elements (we'll add this to action blocks)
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
  return isMobile ? [3, 2.5, 2] : [4, 3, 2];
}

async function captureElementToPng(
  node: HTMLElement,
  ratios: number[],
): Promise<string> {
  const cloneStyle: Record<string, string> = { transform: "none" };
  for (let r = 0; r < ratios.length; r++) {
    try {
      const captured = await toPng(node, {
        pixelRatio: ratios[r],
        filter: exportFilter,
        cacheBust: true,
        backgroundColor: "#ffffff",
        style: cloneStyle,
      });
      if (captured && captured.startsWith("data:image/png;base64,") && captured.length > 100) {
        return captured;
      }
      throw new Error(`Incomplete canvas data at pixelRatio ${ratios[r]}`);
    } catch (err) {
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
    await new Promise((resolve) => setTimeout(resolve, 80));

    let restoreCssRules: () => void = () => {};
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
        if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, 150));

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
      });

      setExportProgress({ current: 0, total: pageNodes.length });

      const ratios = getExportRatios();
      const pageImages: Array<CapturedPageImage | null> = [];
      exportStyleEl = injectExportStyle();
      for (let i = 0; i < pageNodes.length; i++) {
        const pageNode = pageNodes[i];
        if (!pageNode) continue;

        setExportProgress({ current: i, total: pageNodes.length });
        await nextPaint();

        const dataUrl = await captureElementToPng(pageNode, ratios);
        pageImages.push(await processExportImage(dataUrl));
        setExportProgress({ current: i + 1, total: pageNodes.length });
        await nextPaint();
      }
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
    await new Promise((resolve) => setTimeout(resolve, 80));

    let restoreCssRules: () => void = () => {};
    let exportStyleEl: HTMLStyleElement | null = null;

    try {
      restoreCssRules = patchCrossOriginCssRules();
      await waitForFonts();

      let omrNodes: HTMLElement[] = [];
      for (let attempt = 0; attempt < 20; attempt++) {
        if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, 150));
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

      exportStyleEl = injectExportStyle();
      await nextPaint();
      const ratios = getExportRatios();
      const capturedImgs: CapturedPageImage[] = [];
      for (let idx = 0; idx < omrNodes.length; idx++) {
        setExportProgress({ current: idx, total: omrNodes.length });
        const dataUrl = await captureElementToPng(omrNodes[idx]!, ratios);
        capturedImgs.push(await processExportImage(dataUrl));
      }
      exportStyleEl.remove();
      exportStyleEl = null;

      // Always export OMR pages as exact A4 Portrait (210mm x 297mm) master sheets
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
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
