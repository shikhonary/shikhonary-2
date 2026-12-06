"use client";

import React from "react";
import { cn } from "@workspace/ui/lib/utils";
import { useTenant } from "@/modules/layout/ui/components/tenant-provider";

interface ProtectedQuestionSurfaceProps {
  children: React.ReactNode;
  enabled?: boolean;
  showWatermark?: boolean;
  className?: string;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest("input, textarea, [contenteditable='true']"));
}

/**
 * Wraps Question Bank views and drawers with anti-copy deterrence,
 * print suppression (`print:hidden`), and a subtle tenant/user watermark.
 */
export const ProtectedQuestionSurface: React.FC<ProtectedQuestionSurfaceProps> = ({
  children,
  enabled = true,
  showWatermark = true,
  className,
}) => {
  let watermarkText = "SHIKHONARY PROTECTED";
  try {
    const { tenant, user } = useTenant();
    const userTag = user?.email || user?.name || user?.id?.slice(0, 8) || "member";
    watermarkText = `${tenant.slug} • ${userTag}`;
  } catch {
    // Fallback if rendered outside TenantProvider
  }

  const handleCopyOrCut = (e: React.ClipboardEvent) => {
    if (!enabled || isEditableTarget(e.target)) return;
    e.preventDefault();
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    if (!enabled || isEditableTarget(e.target)) return;
    e.preventDefault();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!enabled || isEditableTarget(e.target)) return;
    const mod = e.ctrlKey || e.metaKey;
    if (!mod) return;
    const key = e.key.toLowerCase();
    if (key === "c" || key === "x" || key === "a" || key === "p" || key === "s") {
      e.preventDefault();
    }
  };

  return (
    <div
      onCopy={handleCopyOrCut}
      onCut={handleCopyOrCut}
      onContextMenu={handleContextMenu}
      onKeyDown={handleKeyDown}
      className={cn(
        "relative",
        enabled && "select-none [&_img]:pointer-events-none [&_img]:select-none print:hidden",
        className,
      )}
    >
      {enabled && showWatermark && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 overflow-hidden flex flex-wrap items-center justify-center gap-16 opacity-[0.035] select-none"
        >
          {Array.from({ length: 12 }).map((_, idx) => (
            <span
              key={idx}
              className="text-xs font-bold tracking-widest uppercase -rotate-24 whitespace-nowrap text-foreground"
            >
              {watermarkText}
            </span>
          ))}
        </div>
      )}
      <div className="relative z-20">{children}</div>
    </div>
  );
};
