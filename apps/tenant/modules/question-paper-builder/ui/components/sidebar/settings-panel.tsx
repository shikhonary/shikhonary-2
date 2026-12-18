"use client";

import React, { useState } from "react";
import { ScrollArea } from "@workspace/ui/components/scroll-area";
import { BookmarkPlus } from "lucide-react";
import { useSaveAsTemplateModalStore } from "@/modules/question-paper/store/use-save-as-template-modal-store";
import { useBuilderStore } from "../../../store/use-builder-store";
import { PageSetupCard } from "./settings/page-setup-card";
import { PrintLayoutCard } from "./settings/print-layout-card";
import { TypographyCard } from "./settings/typography-card";
import { QuestionSettingsCard } from "./settings/question-settings-card";
import { HeaderTogglesCard } from "./settings/header-toggles-card";
import { BrandingCard } from "./settings/branding-card";
import { OMRSettingsCard } from "./settings/omr-settings-card";

type TabKey = "header" | "layout" | "font" | "questions";

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: "header", label: "হেডার" },
  { key: "layout", label: "লেআউট" },
  { key: "font", label: "ফন্ট" },
  { key: "questions", label: "প্রশ্ন/OMR" },
];

export const SettingsPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabKey>("header");
  const openSaveAsTemplateModal = useSaveAsTemplateModalStore(
    (state) => state.openModal
  );
  const paperId = useBuilderStore((state) => state.paperId);
  const settings = useBuilderStore((state) => state.settings);

  const handleSaveAsTemplate = () => {
    if (!paperId) return;
    const title = settings.examName || "প্রশ্নপত্র";
    openSaveAsTemplateModal({
      paperId,
      initialTitle: `${title} - ব্লুপ্রিন্ট টেমপ্লেট`,
      defaultGeneric: false,
    });
  };

  return (
    <div className="flex flex-col h-full bg-background/40 font-solaiman">
      {/* Focused 4-Tab Category Switcher */}
      <div className="p-2.5 border-b border-border/60 bg-card shrink-0">
        <div
          role="tablist"
          aria-label="সেটিংস ক্যাটাগরি"
          className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-muted/60 border border-border/50"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.key)}
                className={`py-1.5 px-1 text-xs rounded-lg font-bold tracking-normal transition-all cursor-pointer text-center truncate ${
                  isActive
                    ? "bg-card text-primary shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Focused Tab Content (Zero endless 7-card dump) */}
      <ScrollArea className="flex-1 min-h-0">
        <div className="p-3.5 space-y-3.5">
          {activeTab === "header" && (
            <>
              <HeaderTogglesCard />
              <BrandingCard />
            </>
          )}

          {activeTab === "layout" && (
            <>
              <PageSetupCard />
              <PrintLayoutCard />
            </>
          )}

          {activeTab === "font" && <TypographyCard />}

          {activeTab === "questions" && (
            <>
              <QuestionSettingsCard />
              <OMRSettingsCard />
            </>
          )}
        </div>
      </ScrollArea>

      {/* Clean Flat Footer Action: Save as Blueprint Template */}
      <div className="p-2.5 border-t border-border/60 bg-card shrink-0">
        <button
          type="button"
          onClick={handleSaveAsTemplate}
          className="w-full h-9 px-3 rounded-xl border border-border/70 bg-background hover:bg-muted/60 text-foreground text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <BookmarkPlus className="h-4 w-4 text-primary shrink-0" />
          <span>টেমপ্লেট হিসেবে সংরক্ষণ</span>
        </button>
      </div>
    </div>
  );
};
