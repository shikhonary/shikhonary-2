"use client";

import React from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { SettingsPanel } from "./settings-panel";
import { cn } from "@workspace/ui/lib/utils";

interface BuilderSidebarProps {
  className?: string;
  onClose?: () => void;
}

export const BuilderSidebar: React.FC<BuilderSidebarProps> = ({
  className,
  onClose,
}) => {
  return (
    <aside
      className={cn(
        "w-[320px] 2xl:w-[340px] border-r border-border/70 bg-card flex flex-col z-10 h-full relative shrink-0 font-solaiman",
        className
      )}
    >
      {/* Inspector Header */}
      <div className="h-12 px-4 border-b border-border/60 flex items-center justify-between shrink-0 bg-card">
        <div className="flex items-center gap-2 min-w-0">
          <SlidersHorizontal className="h-4 w-4 text-primary shrink-0" />
          <h2 className="text-sm font-bold text-foreground tracking-normal truncate">
            লেআউট ও সেটিংস
          </h2>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
            title="প্যানেল বন্ধ করুন"
            aria-label="প্যানেল বন্ধ করুন"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Settings Scrollable Panel */}
      <div className="flex-1 overflow-hidden relative min-h-0">
        <SettingsPanel />
      </div>
    </aside>
  );
};
