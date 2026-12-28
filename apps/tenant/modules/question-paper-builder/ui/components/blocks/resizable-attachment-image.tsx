"use client";

import React, { useState, useRef, useEffect } from "react";
import { AlignLeft, AlignCenter, AlignRight, RotateCcw } from "lucide-react";
import { cn } from "@workspace/ui/lib/utils";
import { useBuilderStore } from "../../../store/use-builder-store";

const DEFAULT_IMAGE_HEIGHT = 96;
const MIN_IMAGE_HEIGHT = 40;
const MAX_IMAGE_HEIGHT = 480;
const HEIGHT_STEP = 16;

const SIZE_PRESETS = [
  { label: "S", height: 64 },
  { label: "M", height: 96 },
  { label: "L", height: 160 },
];

export interface ResizableAttachmentImageProps {
  src: string;
  alt: string;
  itemKey: string;
  imageClassName?: string;
}

export const ResizableAttachmentImage = ({
  src,
  alt,
  itemKey,
  imageClassName,
}: ResizableAttachmentImageProps) => {
  const [isActive, setIsActive] = useState(false);
  const [dragHeight, setDragHeight] = useState<number | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);

  const itemStyles = useBuilderStore((state) => state.settings.itemStyles);
  const setItemStyle = useBuilderStore((state) => state.setItemStyle);

  const customStyle = itemStyles?.[itemKey] || {};
  const savedHeight =
    typeof customStyle.height === "number" && !isNaN(customStyle.height)
      ? customStyle.height
      : DEFAULT_IMAGE_HEIGHT;
  const effectiveHeight = dragHeight ?? savedHeight;
  const align = customStyle.textAlign || "left";

  const hasCustomStyle =
    (customStyle.height !== undefined && customStyle.height !== DEFAULT_IMAGE_HEIGHT) ||
    (customStyle.textAlign !== undefined && customStyle.textAlign !== "left");

  useEffect(() => {
    if (!isActive) return;
    const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
      if (toolbarRef.current?.contains(e.target as Node)) return;
      if (containerRef.current?.contains(e.target as Node)) return;
      setIsActive(false);
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
    };
  }, [isActive]);

  const clampHeight = (h: number) =>
    Math.max(MIN_IMAGE_HEIGHT, Math.min(MAX_IMAGE_HEIGHT, Math.round(h)));

  const updateHeight = (nextHeight: number) => {
    setItemStyle(itemKey, { height: clampHeight(nextHeight) });
  };

  const updateAlign = (nextAlign: "left" | "center" | "right") => {
    setItemStyle(itemKey, { textAlign: nextAlign });
  };

  const handleReset = () => {
    setItemStyle(itemKey, { height: DEFAULT_IMAGE_HEIGHT, textAlign: "left" });
  };

  const handleDragStart = (e: React.MouseEvent | React.TouchEvent) => {
    if ("touches" in e) {
      e.stopPropagation();
    } else {
      e.preventDefault();
      e.stopPropagation();
    }

    const startY = "touches" in e ? (e.touches[0]?.clientY ?? 0) : e.clientY;
    const startH = savedHeight;
    let latestH = startH;

    const handleMove = (moveEvent: MouseEvent | TouchEvent) => {
      const clientY =
        "touches" in moveEvent
          ? (moveEvent.touches[0]?.clientY ?? startY)
          : moveEvent.clientY;
      const deltaY = clientY - startY;
      latestH = clampHeight(startH + deltaY);
      setDragHeight(latestH);
    };

    const handleEnd = () => {
      document.removeEventListener("mousemove", handleMove);
      document.removeEventListener("mouseup", handleEnd);
      document.removeEventListener("touchmove", handleMove);
      document.removeEventListener("touchend", handleEnd);
      setDragHeight(null);
      if (latestH !== savedHeight) {
        setItemStyle(itemKey, { height: latestH });
      }
    };

    document.addEventListener("mousemove", handleMove);
    document.addEventListener("mouseup", handleEnd);
    document.addEventListener("touchmove", handleMove, { passive: true });
    document.addEventListener("touchend", handleEnd);
  };

  const wrapperJustifyClass =
    align === "center"
      ? "justify-center"
      : align === "right"
      ? "justify-end"
      : "justify-start";

  return (
    <div className={cn("w-full flex my-0.5", wrapperJustifyClass)}>
      <div
        ref={containerRef}
        onClick={(e) => {
          e.stopPropagation();
          setIsActive(true);
        }}
        className="relative group/att-img inline-block max-w-full"
      >
        {isActive && (
          <div
            ref={toolbarRef}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => e.stopPropagation()}
            className="absolute -top-10 left-0 bg-white border border-border shadow-md rounded-md flex items-center p-1 gap-1 z-50 print:hidden text-xs text-foreground whitespace-nowrap"
          >
            <button
              type="button"
              onClick={() => updateAlign("left")}
              className={`p-1 rounded hover:bg-muted ${align === "left" ? "bg-primary/10 text-primary" : ""}`}
              title="Align Left"
            >
              <AlignLeft size={14} />
            </button>
            <button
              type="button"
              onClick={() => updateAlign("center")}
              className={`p-1 rounded hover:bg-muted ${align === "center" ? "bg-primary/10 text-primary" : ""}`}
              title="Align Center"
            >
              <AlignCenter size={14} />
            </button>
            <button
              type="button"
              onClick={() => updateAlign("right")}
              className={`p-1 rounded hover:bg-muted ${align === "right" ? "bg-primary/10 text-primary" : ""}`}
              title="Align Right"
            >
              <AlignRight size={14} />
            </button>

            <div className="w-px h-4 bg-border mx-0.5" />

            {SIZE_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => updateHeight(preset.height)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-semibold hover:bg-muted ${
                  effectiveHeight === preset.height ? "bg-primary/10 text-primary" : ""
                }`}
                title={`উচ্চতা ${preset.height}px`}
              >
                {preset.label}
              </button>
            ))}

            <div className="w-px h-4 bg-border mx-0.5" />

            <button
              type="button"
              onClick={() => updateHeight(effectiveHeight - HEIGHT_STEP)}
              className="p-1 px-1.5 rounded hover:bg-muted font-mono leading-none"
              title="ছবি ছোট করুন (-16px)"
            >
              -
            </button>
            <span className="text-[10px] min-w-[2.4rem] text-center font-medium tabular-nums">
              {effectiveHeight}px
            </span>
            <button
              type="button"
              onClick={() => updateHeight(effectiveHeight + HEIGHT_STEP)}
              className="p-1 px-1.5 rounded hover:bg-muted font-mono leading-none"
              title="ছবি বড় করুন (+16px)"
            >
              +
            </button>

            {hasCustomStyle && (
              <>
                <div className="w-px h-4 bg-border mx-0.5" />
                <button
                  type="button"
                  onClick={handleReset}
                  className="p-1 rounded hover:bg-muted text-amber-600 hover:text-amber-700"
                  title="ডিফল্ট সাইজে ফিরে যান"
                >
                  <RotateCcw size={13} />
                </button>
              </>
            )}
          </div>
        )}

        <img
          src={src}
          alt={alt}
          draggable={false}
          style={{ height: `${effectiveHeight}px` }}
          className={cn(
            "rounded-md border border-foreground/40 object-contain bg-muted/20 block w-auto max-w-full cursor-pointer transition-shadow select-none",
            isActive
              ? "ring-2 ring-primary/60 shadow-xs"
              : "hover:ring-1 hover:ring-primary/30",
            imageClassName
          )}
          title="রিসাইজ বা অ্যালাইন করতে ক্লিক করুন"
        />

        {isActive && (
          <div
            onMouseDown={handleDragStart}
            onTouchStart={handleDragStart}
            className="absolute -bottom-1.5 -right-1.5 w-4 h-4 sm:w-3.5 sm:h-3.5 rounded-full bg-primary border-2 border-white shadow-sm cursor-nwse-resize z-40 print:hidden touch-none"
            title="টেনে ছবির সাইজ পরিবর্তন করুন"
          />
        )}
      </div>
    </div>
  );
};
