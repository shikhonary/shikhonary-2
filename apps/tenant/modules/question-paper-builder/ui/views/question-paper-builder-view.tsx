"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import { useBuilderStore } from "../../store/use-builder-store";
import { BuilderSidebar } from "../components/sidebar/builder-sidebar";
import { BuilderAiPanel } from "../components/sidebar/builder-ai-panel";
import { BuilderCanvas } from "../components/canvas/builder-canvas";
import { FloatingFormatToolbar } from "../components/toolbar/floating-format-toolbar";
import { Button } from "@workspace/ui/components/button";
import { Lock, X } from "lucide-react";
import Link from "next/link";
import { toast } from "@workspace/ui/components/sonner";
import {
  Sheet,
  SheetContent,
} from "@workspace/ui/components/sheet";
import {
  useQuestionPaperById,
  useUpdateQuestionPaper,
  useUpdateQuestionPaperSettings,
  useQuestionPaperDistributionStatuses,
} from "@/modules/question-paper/services/use-question-paper";
import { useSaveAsTemplateModalStore } from "@/modules/question-paper/store/use-save-as-template-modal-store";
import { GenerateSetsModal } from "../components/modals/generate-sets-modal";
import { IncompletePaperModal } from "../components/modals/incomplete-paper-modal";
import { PublishBeforeDownloadModal } from "../components/modals/publish-before-download-modal";
import { useTenant } from "@/modules/layout/ui/components/tenant-provider";
import { useMySubscription } from "@/modules/subscription-plan/services/use-subscription";
import { useDownloadPaper } from "../../hooks/use-download-paper";
import { ExportOverlay } from "../components/canvas/export-overlay";
import { DesktopStudioHeader } from "../components/studio/desktop-studio-header";
import { MobileStudioHeader } from "../components/studio/mobile-studio-header";
import { MobileStudioDock } from "../components/studio/mobile-studio-dock";
import { FloatingZoomDock } from "../components/studio/floating-zoom-dock";
import { buildQuestionPaperTitle, canTenantRemoveFooterBranding } from "@workspace/utils";
import { AssistantProvider } from "@/modules/ai-assistant";
import { WorkspaceBuilderSkeleton } from "@/components/skeletons/benchmark-skeletons";

interface Props {
  paperId: string;
}

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debouncedValue;
}

// Invisible component to handle auto-saving without triggering re-renders on the main view
function AutoSaveManager({ paperId }: { paperId: string }) {
  const settings = useBuilderStore((state) => state.settings);
  const setSaveStatus = useBuilderStore((state) => state.setSaveStatus);
  const markSaved = useBuilderStore((state) => state.markSaved);

  const { mutateAsync: updateSettings } = useUpdateQuestionPaperSettings();
  const debouncedSettings = useDebounce(settings, 1200);
  const initialMount = useRef(true);
  const lastSavedSettingsRef = useRef<string>("");

  useEffect(() => {
    if (initialMount.current) {
      initialMount.current = false;
      lastSavedSettingsRef.current = JSON.stringify(settings);
      return;
    }

    const currentStringified = JSON.stringify(debouncedSettings);
    const hasUnsaved = useBuilderStore.getState().hasUnsavedChanges;

    // Only save when debounced settings differ from last saved snapshot or when unsaved changes exist
    if (hasUnsaved || currentStringified !== lastSavedSettingsRef.current) {
      setSaveStatus("saving");
      updateSettings({ id: paperId, settings: debouncedSettings })
        .then(() => {
          lastSavedSettingsRef.current = currentStringified;
          markSaved();
        })
        .catch((err: any) => {
          setSaveStatus("error");
          toast.error(err?.message || "অটো-সেভ করা যায়নি");
        });
    }
  }, [debouncedSettings, paperId, updateSettings, setSaveStatus, markSaved]);

  return null;
}

export const QuestionPaperBuilderView: React.FC<Props> = ({ paperId }) => {
  const { tenant } = useTenant();
  const { hydratePaper, saveStatus, markSaved, settings, rehydrateCounter, hasUnsavedChanges } = useBuilderStore();
  const [isHydrated, setIsHydrated] = useState(false);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [showIncompleteModal, setShowIncompleteModal] = useState(false);
  const [incompleteActionType, setIncompleteActionType] = useState<"download" | "generate-sets">("download");
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [publishActionType, setPublishActionType] = useState<"download" | "download-omr" | "generate-sets">("download");
  const [isSettingsSheetOpen, setIsSettingsSheetOpen] = useState(false);
  const [isAiSheetOpen, setIsAiSheetOpen] = useState(false);
  const [publishedNoticeDismissed, setPublishedNoticeDismissed] = useState(false);
  const openSaveAsTemplateModal = useSaveAsTemplateModalStore((state) => state.openModal);
  const lastRehydratedCounter = useRef(-1);

  const { data: paperQuery, isLoading, error } = useQuestionPaperById(paperId);
  const { data: distributionStatuses } = useQuestionPaperDistributionStatuses(paperId);
  const { data: subscriptionDetails } = useMySubscription();
  const setCanRemoveFooterBranding = useBuilderStore((state) => state.setCanRemoveFooterBranding);

  useEffect(() => {
    if (subscriptionDetails !== undefined) {
      setCanRemoveFooterBranding(canTenantRemoveFooterBranding(subscriptionDetails?.subscription));
    }
  }, [subscriptionDetails, setCanRemoveFooterBranding]);
  const { mutateAsync: updateSettingsMutation, isPending: isManualSaving } = useUpdateQuestionPaperSettings();
  const { mutateAsync: updatePaperMutation, isPending: isPublishing } = useUpdateQuestionPaper();
  const effectivePaperTitle = React.useMemo(() => {
    if (!paperQuery) return undefined;
    return buildQuestionPaperTitle({
      className: paperQuery.className,
      examName: paperQuery.examName,
      subjects: paperQuery.subjects,
    }) || paperQuery.title;
  }, [paperQuery]);
  const { downloadAsPdf, downloadOmrAsPdf, isDownloading } = useDownloadPaper({ paperTitle: effectivePaperTitle });

  const incompleteDistributions = React.useMemo(() => {
    if (!distributionStatuses || distributionStatuses.length === 0) return [];
    return distributionStatuses.filter(
      (dist) => (dist.addedCount || 0) < (dist.targetCount || 0)
    );
  }, [distributionStatuses]);

  const totalTargetQuestions = React.useMemo(() => {
    return (distributionStatuses || []).reduce((acc, d) => acc + (d.targetCount || 0), 0);
  }, [distributionStatuses]);

  const totalAddedQuestions = React.useMemo(() => {
    return (distributionStatuses || []).reduce((acc, d) => acc + (d.addedCount || 0), 0);
  }, [distributionStatuses]);

  const isPaperComplete = Boolean(
    distributionStatuses &&
    distributionStatuses.length > 0 &&
    totalTargetQuestions > 0 &&
    totalAddedQuestions >= totalTargetQuestions &&
    incompleteDistributions.length === 0
  );

  const remainingQuestions = Math.max(0, totalTargetQuestions - totalAddedQuestions);

  const handleDownloadClick = async () => {
    if (isDownloading) return;

    if (!isPaperComplete) {
      setIncompleteActionType("download");
      setShowIncompleteModal(true);
      return;
    }

    if (paperQuery?.status !== "Published") {
      setPublishActionType("download");
      setShowPublishModal(true);
      return;
    }

    // Save paper settings before download
    try {
      await updateSettingsMutation({ id: paperId, settings });
      markSaved();
    } catch (e) {
      console.error(e);
    }

    downloadAsPdf();
  };

  const handleOmrDownloadClick = React.useCallback(async () => {
    if (isDownloading) return;

    const currentSettings = useBuilderStore.getState().settings;
    if (!currentSettings.showOMRSheet) {
      toast.error("প্রথমে সেটিংস থেকে OMR শিট যুক্ত করুন।");
      return;
    }

    const paperMcqs = paperQuery
      ? paperQuery.questions?.filter((q: any) => Boolean(q?.mcqId) && !q?.parentQuestionId).length ?? 0
      : 0;
    if (paperMcqs > 100) {
      toast.warning(
        `এই প্রশ্নপত্রে ${paperMcqs}টি MCQ আছে। OMR সর্বোচ্চ ১০০টি MCQ (২টি পাতা) সমর্থন করে।`,
      );
      return;
    }

    if (!isPaperComplete) {
      setIncompleteActionType("download");
      setShowIncompleteModal(true);
      return;
    }

    if (paperQuery?.status !== "Published") {
      setPublishActionType("download-omr");
      setShowPublishModal(true);
      return;
    }

    try {
      await updateSettingsMutation({ id: paperId, settings: currentSettings });
      markSaved();
    } catch (e) {
      console.error(e);
    }

    downloadOmrAsPdf();
  }, [
    isDownloading,
    isPaperComplete,
    paperQuery?.status,
    paperId,
    updateSettingsMutation,
    markSaved,
    downloadOmrAsPdf,
  ]);

  useEffect(() => {
    const onRequestOmr = () => {
      setIsSettingsSheetOpen(false);
      void handleOmrDownloadClick();
    };
    window.addEventListener("shikhonary:request-omr-download", onRequestOmr);
    return () => window.removeEventListener("shikhonary:request-omr-download", onRequestOmr);
  }, [handleOmrDownloadClick]);

  const handleGenerateSetsClick = async () => {
    if (!isPaperComplete) {
      setIncompleteActionType("generate-sets");
      setShowIncompleteModal(true);
      return;
    }

    if (paperQuery?.status !== "Published") {
      setPublishActionType("generate-sets");
      setShowPublishModal(true);
      return;
    }

    // Save paper settings before generating sets
    try {
      await updateSettingsMutation({ id: paperId, settings });
      markSaved();
    } catch (e) {
      console.error(e);
    }

    setShowGenerateModal(true);
  };

  const handleConfirmPublish = async () => {
    try {
      // 1. Save paper settings
      await updateSettingsMutation({
        id: paperId,
        settings,
      });
      markSaved();

      // 2. Publish paper
      await updatePaperMutation({
        id: paperId,
        status: "Published",
      });
      useBuilderStore.getState().setPaperStatus("Published");

      setShowPublishModal(false);

      if (publishActionType === "generate-sets") {
        toast.success("প্রশ্নপত্র সফলভাবে সেভ ও পাবলিশ হয়েছে");
        setShowGenerateModal(true);
      } else if (publishActionType === "download-omr") {
        toast.success("প্রশ্নপত্র পাবলিশ হয়েছে — OMR PDF তৈরি হচ্ছে");
        downloadOmrAsPdf({ bypassPublishCheck: true });
      } else {
        toast.success("প্রশ্নপত্র সফলভাবে সেভ ও পাবলিশ হয়েছে");
        downloadAsPdf();
      }
    } catch (err: any) {
      toast.error(err?.message || "প্রশ্নপত্র সেভ বা স্ট্যাটাস আপডেট করা যায়নি");
    }
  };

  useEffect(() => {
    if (paperQuery && (!isHydrated || lastRehydratedCounter.current !== rehydrateCounter)) {
      lastRehydratedCounter.current = rehydrateCounter;
      hydratePaper(
        paperId,
        (paperQuery.settings || {}) as any,
        paperQuery,
        tenant.nameBn || tenant.name,
        tenant.logo,
        tenant.name
      );
      setIsHydrated(true);
    }
  }, [paperQuery, isHydrated, rehydrateCounter, hydratePaper, paperId, tenant]);

  const handleManualSave = useCallback(async () => {
    useBuilderStore.setState({ saveStatus: "saving" });
    try {
      const currentSettings = useBuilderStore.getState().settings;
      await updateSettingsMutation({ id: paperId, settings: currentSettings });
      markSaved();
      toast.success("সব পরিবর্তন সেভ হয়েছে");
    } catch (err: any) {
      useBuilderStore.setState({ saveStatus: "error" });
      toast.error(err?.message || "সেভ করা যায়নি");
    }
  }, [paperId, updateSettingsMutation, markSaved]);

  const handleManualSaveRef = useRef(handleManualSave);
  handleManualSaveRef.current = handleManualSave;

  // Global Keyboard Shortcuts for Save, Undo/Redo & Zooming (Ctrl/Cmd + S, Z, Y, Plus, Minus, 0)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only process when modifier is active (Ctrl or Cmd)
      if (!e.ctrlKey && !e.metaKey) return;

      // Check for Save shortcut (Ctrl+S / Cmd+S)
      const isS = e.code === "KeyS" || e.key?.toLowerCase() === "s";
      if (isS) {
        e.preventDefault();
        e.stopPropagation();
        handleManualSaveRef.current();
        return;
      }

      const target = (e.target || document.activeElement) as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      // Check both key and code to support all international, Mac, and Bengali keyboard layouts
      const isZ = e.code === "KeyZ" || e.key?.toLowerCase() === "z";
      const isY = e.code === "KeyY" || e.key?.toLowerCase() === "y";

      if (isZ && !e.shiftKey) {
        // Undo: Ctrl+Z or Cmd+Z
        e.preventDefault();
        e.stopPropagation();
        useBuilderStore.getState().undo();
      } else if ((isZ && e.shiftKey) || isY) {
        // Redo: Ctrl+Shift+Z, Cmd+Shift+Z, Ctrl+Y, Cmd+Y
        e.preventDefault();
        e.stopPropagation();
        useBuilderStore.getState().redo();
      } else if (e.key === "=" || e.key === "+" || e.code === "Equal") {
        e.preventDefault();
        e.stopPropagation();
        const { zoom, setZoom } = useBuilderStore.getState();
        const current = typeof zoom === "number" ? zoom : 1.0;
        setZoom(Math.min(2.5, +(current + 0.15).toFixed(2)));
      } else if (e.key === "-" || e.code === "Minus") {
        e.preventDefault();
        e.stopPropagation();
        const { zoom, setZoom } = useBuilderStore.getState();
        const current = typeof zoom === "number" ? zoom : 1.0;
        setZoom(Math.max(0.3, +(current - 0.15).toFixed(2)));
      } else if (e.key === "0" || e.code === "Digit0") {
        e.preventDefault();
        e.stopPropagation();
        const { setZoom } = useBuilderStore.getState();
        setZoom("auto");
      }
    };

    // Use capture phase on document to intercept before child components or Radix UI can stop propagation
    document.addEventListener("keydown", handleKeyDown, true);
    return () => document.removeEventListener("keydown", handleKeyDown, true);
  }, []);

  const handleSaveAsTemplateClick = useCallback(() => {
    const baseTitle = paperQuery?.title || settings.examName || "প্রশ্নপত্র";
    openSaveAsTemplateModal({
      paperId,
      initialTitle: `${baseTitle} - ব্লুপ্রিন্ট টেমপ্লেট`,
      defaultGeneric: false,
    });
  }, [openSaveAsTemplateModal, paperId, paperQuery?.title, settings.examName]);

  const handleToggleInspector = useCallback(() => {
    setIsSettingsSheetOpen((prev) => !prev);
  }, []);

  const handleToggleAiPanel = useCallback(() => {
    setIsAiSheetOpen((prev) => !prev);
  }, []);

  if (isLoading || !isHydrated) {
    return <WorkspaceBuilderSkeleton />;
  }

  if (error || !paperQuery) {
    return (
      <div className="flex flex-col h-screen overflow-hidden bg-background items-center justify-center font-display">
        <p className="text-red-500 font-medium">প্রশ্নপত্রের তথ্য লোড করা যায়নি।</p>
        <Button asChild className="mt-4">
          <Link href="/question-papers">তালিকায় ফিরে যান</Link>
        </Button>
      </div>
    );
  }

  return (
    <AssistantProvider>
      <div className="flex flex-col w-full h-full min-h-0 max-h-full print:h-auto overflow-hidden print:overflow-visible bg-background font-display select-none">
        <AutoSaveManager paperId={paperId} />

        {/* Desktop 3-Zone Slim Studio Header */}
        <DesktopStudioHeader
          paperId={paperId}
          paperTitle={paperQuery.title}
          paperStatus={paperQuery.status}
          saveStatus={saveStatus}
          hasUnsavedChanges={hasUnsavedChanges}
          isManualSaving={isManualSaving}
          isDownloading={isDownloading}
          isPaperComplete={isPaperComplete}
          totalAddedQuestions={totalAddedQuestions}
          totalTargetQuestions={totalTargetQuestions}
          incompleteDistributions={incompleteDistributions}
          showOMRSheet={Boolean(settings.showOMRSheet)}
          isInspectorOpen={isSettingsSheetOpen}
          isAiPanelOpen={isAiSheetOpen}
          onToggleInspector={handleToggleInspector}
          onToggleAiPanel={handleToggleAiPanel}
          onManualSave={handleManualSave}
          onDownloadPdf={handleDownloadClick}
          onDownloadOmr={handleOmrDownloadClick}
          onGenerateSets={handleGenerateSetsClick}
          onSaveAsTemplate={handleSaveAsTemplateClick}
        />

        {/* Mobile Compact Header + Slim Progress Strip */}
        <MobileStudioHeader
          paperId={paperId}
          paperTitle={paperQuery.title}
          paperStatus={paperQuery.status}
          saveStatus={saveStatus}
          hasUnsavedChanges={hasUnsavedChanges}
          isDownloading={isDownloading}
          isPaperComplete={isPaperComplete}
          totalAddedQuestions={totalAddedQuestions}
          totalTargetQuestions={totalTargetQuestions}
          incompleteDistributions={incompleteDistributions}
          showOMRSheet={Boolean(settings.showOMRSheet)}
          onDownloadPdf={handleDownloadClick}
          onDownloadOmr={handleOmrDownloadClick}
          onGenerateSets={handleGenerateSetsClick}
          onSaveAsTemplate={handleSaveAsTemplateClick}
        />

        {/* Slim Dismissible Published Notice (Desktop only — mobile shows Lock pill in strip) */}
        {paperQuery.status === "Published" && !publishedNoticeDismissed && (
          <div className="hidden md:flex items-center justify-between gap-3 bg-emerald-500/8 border-b border-emerald-500/20 px-4 py-1.5 text-xs text-emerald-800 dark:text-emerald-300 font-solaiman shrink-0 z-30 print:hidden">
            <div className="flex items-center gap-2 min-w-0">
              <Lock className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <p className="truncate">
                <strong>প্রকাশিত প্রশ্নপত্র:</strong> প্রশ্নসমূহ লক করা আছে; তবে ফন্ট, পেজ ব্রেক ও প্রিন্ট লেআউট পরিবর্তন করা যাবে।
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPublishedNoticeDismissed(true)}
              className="h-6 w-6 rounded-md hover:bg-emerald-500/15 inline-flex items-center justify-center shrink-0 cursor-pointer"
              aria-label="নোটিশ বন্ধ করুন"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Main Workspace: Collapsible Inspector + Maximum-Width Canvas + On-Demand AI Panel */}
        <div className="flex flex-1 overflow-hidden print:overflow-visible relative min-h-0">
          <BuilderSidebar className="hidden xl:flex" />

          <main className="flex-1 relative overflow-hidden print:overflow-visible bg-muted/30 print:bg-transparent min-h-0">
            <BuilderCanvas paperId={paperId} paper={paperQuery} />
            <FloatingZoomDock />
          </main>

          <BuilderAiPanel
            paperTitle={paperQuery.title}
            className="hidden xl:flex"
          />
        </div>

        {/* Mobile Thumb-First Bottom Studio Dock */}
        <MobileStudioDock
          isSaving={saveStatus === "saving" || isManualSaving}
          onOpenSettings={() => setIsSettingsSheetOpen(true)}
          onOpenAi={() => setIsAiSheetOpen(true)}
          onManualSave={handleManualSave}
        />

        {/* Mobile & Tablet Drawers for Settings & AI Assistant */}
        <Sheet open={isSettingsSheetOpen} onOpenChange={setIsSettingsSheetOpen}>
          <SheetContent
            side="left"
            showCloseButton={false}
            className="w-[320px] sm:w-[360px] p-0 flex flex-col h-full bg-card border-r border-border"
          >
            <BuilderSidebar
              className="w-full h-full flex border-none"
              onClose={() => setIsSettingsSheetOpen(false)}
            />
          </SheetContent>
        </Sheet>

        <Sheet open={isAiSheetOpen} onOpenChange={setIsAiSheetOpen}>
          <SheetContent
            side="right"
            showCloseButton={false}
            className="w-[330px] sm:w-[380px] p-0 flex flex-col h-full bg-card border-l border-border"
          >
            <BuilderAiPanel
              paperTitle={paperQuery.title}
              className="w-full h-full flex border-none"
              onClose={() => setIsAiSheetOpen(false)}
            />
          </SheetContent>
        </Sheet>

        <GenerateSetsModal
          open={showGenerateModal}
          onOpenChange={setShowGenerateModal}
          originalPaperTitle={paperQuery.title}
          originalPaper={paperQuery}
        />
        <IncompletePaperModal
          open={showIncompleteModal}
          onOpenChange={setShowIncompleteModal}
          paperId={paperId}
          actionType={incompleteActionType}
          incompleteDistributions={incompleteDistributions}
        />
        <PublishBeforeDownloadModal
          open={showPublishModal}
          onOpenChange={setShowPublishModal}
          paperTitle={paperQuery.title}
          actionType={publishActionType}
          onConfirm={handleConfirmPublish}
          isLoading={isPublishing || isManualSaving}
        />
        <ExportOverlay />
      </div>
    </AssistantProvider>
  );
};

