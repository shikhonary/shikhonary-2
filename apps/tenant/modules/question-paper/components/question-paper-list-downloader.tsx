"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "@workspace/ui/components/sonner"
import { buildQuestionPaperTitle, canTenantRemoveFooterBranding } from "@workspace/utils"
import { useTenant } from "@/modules/layout/ui/components/tenant-provider"
import { useMySubscription } from "@/modules/subscription-plan/services/use-subscription"
import {
  useQuestionPaperById,
  useQuestionPaperDistributionStatuses,
  useUpdateQuestionPaper,
} from "../services/use-question-paper"
import { useBuilderStore } from "@/modules/question-paper-builder/store/use-builder-store"
import { useDownloadPaper } from "@/modules/question-paper-builder/hooks/use-download-paper"
import { BuilderCanvas } from "@/modules/question-paper-builder/ui/components/canvas/builder-canvas"
import { ExportOverlay } from "@/modules/question-paper-builder/ui/components/canvas/export-overlay"
import { IncompletePaperModal } from "@/modules/question-paper-builder/ui/components/modals/incomplete-paper-modal"
import { PublishBeforeDownloadModal } from "@/modules/question-paper-builder/ui/components/modals/publish-before-download-modal"

interface QuestionPaperListDownloaderProps {
  paperId: string | null
  paperTitle?: string
  onClose: () => void
}

function ActivePaperDownloadSession({
  paperId,
  fallbackTitle,
  onClose,
}: {
  paperId: string
  fallbackTitle?: string
  onClose: () => void
}) {
  const { tenant } = useTenant()
  const { data: paperQuery, isLoading, error } = useQuestionPaperById(paperId)
  const {
    data: distributionStatuses,
    isLoading: isStatusesLoading,
  } = useQuestionPaperDistributionStatuses(paperId)
  const { data: subscriptionDetails, isLoading: isSubLoading } = useMySubscription()
  const { mutateAsync: updatePaperMutation, isPending: isPublishing } =
    useUpdateQuestionPaper()

  const [mode, setMode] = useState<
    "checking" | "incomplete" | "confirm-publish" | "rendering"
  >("checking")
  const [publishedOverride, setPublishedOverride] = useState(false)
  const hasTriggeredRef = useRef(false)

  const effectivePaperTitle = useMemo(() => {
    if (!paperQuery) return fallbackTitle
    return (
      buildQuestionPaperTitle({
        className: paperQuery.className,
        examName: paperQuery.examName,
        subjects: paperQuery.subjects,
      }) ||
      paperQuery.title ||
      fallbackTitle
    )
  }, [paperQuery, fallbackTitle])

  const { downloadAsPdf } = useDownloadPaper({
    paperTitle: effectivePaperTitle,
  })

  const incompleteDistributions = useMemo(() => {
    if (!distributionStatuses || distributionStatuses.length === 0) return []
    return distributionStatuses.filter(
      (dist) => (dist.addedCount || 0) < (dist.targetCount || 0),
    )
  }, [distributionStatuses])

  const totalTargetQuestions = useMemo(
    () =>
      (distributionStatuses || []).reduce(
        (acc, d) => acc + (d.targetCount || 0),
        0,
      ),
    [distributionStatuses],
  )

  const totalAddedQuestions = useMemo(
    () =>
      (distributionStatuses || []).reduce(
        (acc, d) => acc + (d.addedCount || 0),
        0,
      ),
    [distributionStatuses],
  )

  const isPaperComplete = Boolean(
    distributionStatuses &&
      distributionStatuses.length > 0 &&
      totalTargetQuestions > 0 &&
      totalAddedQuestions >= totalTargetQuestions &&
      incompleteDistributions.length === 0,
  )

  const effectivePaper = useMemo(() => {
    if (!paperQuery) return null
    return publishedOverride
      ? { ...paperQuery, status: "Published" }
      : paperQuery
  }, [paperQuery, publishedOverride])

  useEffect(() => {
    if (error) {
      toast.error("প্রশ্নপত্রের তথ্য লোড করা যায়নি।")
      onClose()
    }
  }, [error, onClose])

  useEffect(() => {
    if (mode !== "checking") return
    if (isLoading || isStatusesLoading || isSubLoading || !paperQuery || !distributionStatuses) {
      return
    }

    if (!isPaperComplete) {
      setMode("incomplete")
      return
    }

    if (paperQuery.status !== "Published") {
      setMode("confirm-publish")
      return
    }

    setMode("rendering")
  }, [
    mode,
    isLoading,
    isStatusesLoading,
    paperQuery,
    distributionStatuses,
    isPaperComplete,
  ])

  useEffect(() => {
    if (mode !== "rendering" || !effectivePaper || hasTriggeredRef.current) {
      return
    }
    hasTriggeredRef.current = true

    let cancelled = false
    const runExport = async () => {
      try {
        const store = useBuilderStore.getState()
        store.setCanRemoveFooterBranding(canTenantRemoveFooterBranding(subscriptionDetails?.subscription))
        store.hydratePaper(
          paperId,
          (effectivePaper.settings || {}) as any,
          effectivePaper,
          tenant.nameBn || tenant.name,
          tenant.logo,
          tenant.name,
        )
        store.setIsExporting(true)

        // Wait for off-screen BuilderCanvas to hydrate, measure heights, and paginate
        for (let attempt = 0; attempt < 40; attempt++) {
          if (cancelled) return
          const pages = document.querySelectorAll<HTMLElement>(
            "[data-page-content]",
          )
          const hasReadyPage = Array.from(pages).some(
            (el) =>
              el.offsetWidth > 0 &&
              el.offsetHeight > 0 &&
              el.getAttribute("data-omr-page") !== "true" &&
              !el.querySelector('[data-omr-sheet="true"]'),
          )
          if (hasReadyPage) break
          await new Promise((resolve) => setTimeout(resolve, 60))
        }

        // Extra paint frame so measured pagination & layout settle cleanly
        await new Promise((resolve) => setTimeout(resolve, 250))
        if (cancelled) return

        await downloadAsPdf()
      } finally {
        if (!cancelled) {
          onClose()
        }
      }
    }

    void runExport()

    return () => {
      cancelled = true
      useBuilderStore.getState().setIsExporting(false)
    }
  }, [
    mode,
    effectivePaper,
    paperId,
    tenant.nameBn,
    tenant.name,
    tenant.logo,
    subscriptionDetails,
    downloadAsPdf,
    onClose,
  ])

  const handleConfirmPublish = async () => {
    try {
      await updatePaperMutation({ id: paperId, status: "Published" })
      setPublishedOverride(true)
      useBuilderStore.getState().setPaperStatus("Published")
      toast.success("প্রশ্নপত্র সফলভাবে পাবলিশ হয়েছে — PDF তৈরি হচ্ছে")
      setMode("rendering")
    } catch (err: any) {
      toast.error(err?.message || "প্রশ্নপত্র পাবলিশ করা যায়নি")
    }
  }

  return (
    <>
      {mode === "rendering" && effectivePaper && (
        <div
          aria-hidden="true"
          className="fixed -left-[100000px] top-0 w-[1280px] h-[900px] overflow-hidden pointer-events-none"
        >
          <BuilderCanvas paperId={paperId} paper={effectivePaper} />
        </div>
      )}

      <IncompletePaperModal
        open={mode === "incomplete"}
        onOpenChange={(open) => {
          if (!open) onClose()
        }}
        paperId={paperId}
        actionType="download"
        incompleteDistributions={incompleteDistributions}
      />

      <PublishBeforeDownloadModal
        open={mode === "confirm-publish"}
        onOpenChange={(open) => {
          if (!open) onClose()
        }}
        paperTitle={effectivePaperTitle}
        actionType="download"
        onConfirm={handleConfirmPublish}
        isLoading={isPublishing}
      />

      <ExportOverlay />
    </>
  )
}

export const QuestionPaperListDownloader: React.FC<
  QuestionPaperListDownloaderProps
> = ({ paperId, paperTitle, onClose }) => {
  if (!paperId) return null

  return (
    <ActivePaperDownloadSession
      key={paperId}
      paperId={paperId}
      fallbackTitle={paperTitle}
      onClose={onClose}
    />
  )
}
