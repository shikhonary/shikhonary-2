"use client";

import React from "react";
import {
  SlidersHorizontal,
  Sparkles,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Save,
  Loader2,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover";
import { toBengaliDigits } from "@workspace/utils";
import { useBuilderStore } from "../../../store/use-builder-store";

interface MobileStudioDockProps {
  isSaving: boolean;
  onOpenSettings: () => void;
  onOpenAi: () => void;
  onManualSave: () => void;
}

export const MobileStudioDock: React.FC<MobileStudioDockProps> = ({
  isSaving,
  onOpenSettings,
  onOpenAi,
  onManualSave,
}) => {
  const zoom = useBuilderStore((state) => state.zoom);
  const effectiveZoom = useBuilderStore((state) => state.effectiveZoom);
  const setZoom = useBuilderStore((state) => state.setZoom);

  const zoomPct = Math.round(
    (typeof zoom === "number" ? zoom : effectiveZoom || 1) * 100
  );

  const handleZoomIn = () => {
    const current = typeof zoom === "number" ? zoom : effectiveZoom || 1.0;
    setZoom(Math.min(2.5, +(current + 0.15).toFixed(2)));
  };

  const handleZoomOut = () => {
    const current = typeof zoom === "number" ? zoom : effectiveZoom || 1.0;
    setZoom(Math.max(0.3, +(current - 0.15).toFixed(2)));
  };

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
          onClick={onOpenAi}
          className="h-11 rounded-xl flex flex-col items-center justify-center gap-0.5 text-foreground active:bg-muted/60 transition-colors cursor-pointer relative"
        >
          <span className="relative inline-flex">
            <Sparkles className="h-4 w-4 text-primary" />
            <span className="absolute -top-0.5 -right-1 h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
          </span>
          <span className="text-xs font-semibold leading-none">AI সহকারী</span>
        </button>

        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="h-11 rounded-xl flex flex-col items-center justify-center gap-0.5 text-foreground active:bg-muted/60 transition-colors cursor-pointer"
            >
              <ZoomIn className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs font-semibold tabular-nums leading-none">
                {toBengaliDigits(zoomPct)}%
              </span>
            </button>
          </PopoverTrigger>
          <PopoverContent
            side="top"
            align="center"
            sideOffset={10}
            className="w-56 rounded-2xl border border-border bg-popover p-2.5 shadow-xl font-solaiman z-50"
          >
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleZoomOut}
                className="h-9 w-9 rounded-xl border border-border/70 bg-background inline-flex items-center justify-center text-foreground active:bg-muted cursor-pointer"
                aria-label="জুম কমান"
              >
                <ZoomOut className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setZoom("auto")}
                className={`flex-1 h-9 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                  zoom === "auto"
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background text-foreground border-border/70"
                }`}
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span>ফিট ({toBengaliDigits(zoomPct)}%)</span>
              </button>

              <button
                type="button"
                onClick={handleZoomIn}
                className="h-9 w-9 rounded-xl border border-border/70 bg-background inline-flex items-center justify-center text-foreground active:bg-muted cursor-pointer"
                aria-label="জুম বাড়ান"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
            </div>
          </PopoverContent>
        </Popover>

        <button
          type="button"
          onClick={onManualSave}
          disabled={isSaving}
          className="h-11 rounded-xl flex flex-col items-center justify-center gap-0.5 text-primary active:bg-primary/10 transition-colors cursor-pointer disabled:opacity-50"
        >
          {isSaving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span className="text-xs font-bold leading-none">সেভ</span>
        </button>
      </div>
    </nav>
  );
};
