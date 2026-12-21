"use client";

import React from "react";
import {
  SlidersHorizontal,
  Sparkles,
  FileText,
  LayoutList,
  Download,
  Loader2,
} from "lucide-react";
import { useBuilderStore } from "../../../store/use-builder-store";

interface MobileStudioDockProps {
  isDownloading: boolean;
  onOpenSettings: () => void;
  onOpenAi: () => void;
  onDownloadPdf: () => void;
}

export const MobileStudioDock: React.FC<MobileStudioDockProps> = ({
  isDownloading,
  onOpenSettings,
  onOpenAi,
  onDownloadPdf,
}) => {
  const mobileViewMode = useBuilderStore((state) => state.mobileViewMode);
  const toggleMobileViewMode = useBuilderStore(
    (state) => state.toggleMobileViewMode
  );
  const isPrintView = mobileViewMode === "sheet";

  return (
    <nav
      aria-label="মোবাইল স্টুডিও টুলবার"
      className="md:hidden shrink-0 border-t border-border/70 bg-card/95 backdrop-blur-md px-2 py-1.5 pb-safe print:hidden z-40 font-solaiman"
    >
      <div className="grid grid-cols-4 gap-1.5">
        <button
          type="button"
          onClick={onOpenSettings}
          className="h-11 rounded-xl flex flex-col items-center justify-center gap-0.5 text-foreground active:bg-muted/60 transition-colors cursor-pointer"
        >
          <SlidersHorizontal className="h-4 w-4 text-primary" />
          <span className="text-xs font-semibold leading-none">সেটিংস</span>
        </button>

        <button
          type="button"
          onClick={toggleMobileViewMode}
          aria-pressed={isPrintView}
          className={`h-11 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
            isPrintView
              ? "bg-primary/12 text-primary"
              : "text-foreground active:bg-muted/60"
          }`}
        >
          {isPrintView ? (
            <LayoutList className="h-4 w-4 text-primary" />
          ) : (
            <FileText className="h-4 w-4 text-muted-foreground" />
          )}
          <span className="text-xs font-semibold leading-none whitespace-nowrap">
            {isPrintView ? "স্মার্ট এডিট" : "প্রিন্ট ভিউ"}
          </span>
        </button>

        <button
          type="button"
          onClick={onDownloadPdf}
          disabled={isDownloading}
          className="h-11 rounded-xl flex flex-col items-center justify-center gap-0.5 text-primary active:bg-primary/10 transition-colors cursor-pointer disabled:opacity-50"
        >
          {isDownloading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          <span className="text-xs font-bold leading-none whitespace-nowrap">
            PDF
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenAi}
          className="h-11 rounded-xl flex flex-col items-center justify-center gap-0.5 text-foreground active:bg-muted/60 transition-colors cursor-pointer relative"
        >
          <span className="relative inline-flex">
            <Sparkles className="h-4 w-4 text-primary" />
            <span className="absolute -top-0.5 -right-1 h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
          </span>
          <span className="text-xs font-semibold leading-none whitespace-nowrap">
            AI সহকারী
          </span>
        </button>
      </div>
    </nav>
  );
};
