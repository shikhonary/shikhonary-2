"use client"

import React from "react"
import { ModalShell } from "@/components/ui/modal-shell"
import { Button } from "@workspace/ui/components/button"
import { Copy, Download, Loader2, Lock, ShieldAlert } from "lucide-react"

interface PublishBeforeDownloadModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  paperTitle?: string
  actionType?: "download" | "download-omr" | "generate-sets"
  onConfirm: () => void
  isLoading?: boolean
}

export const PublishBeforeDownloadModal: React.FC<
  PublishBeforeDownloadModalProps
> = ({
  open,
  onOpenChange,
  paperTitle,
  actionType = "download",
  onConfirm,
  isLoading = false,
}) => {
  const isGenerateSets = actionType === "generate-sets"
  const isDownloadOmr = actionType === "download-omr"

  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      tone="warning"
      icon={<ShieldAlert className="size-4.5" />}
      title={
        isGenerateSets
          ? "পাবলিশ ও সেট তৈরি"
          : isDownloadOmr
          ? "পাবলিশ ও OMR ডাউনলোড"
          : "পাবলিশ ও ডাউনলোড"
      }
      description={
        isGenerateSets
          ? "সেট তৈরি করার আগে প্রশ্নপত্রটি ফাইনাল ও পাবলিশ হবে"
          : isDownloadOmr
          ? "OMR শিট ডাউনলোডের আগে প্রশ্নপত্রটি পাবলিশ ও উত্তর কী লক হবে"
          : "ডাউনলোড করার আগে প্রশ্নপত্রটি ফাইনাল ও পাবলিশ হবে"
      }
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
            className="w-full sm:w-auto h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            বাতিল
          </Button>

          <Button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className="w-full sm:w-auto h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            {isLoading ? (
              <Loader2 className="size-3.5 mr-1.5 animate-spin" />
            ) : isGenerateSets ? (
              <Copy className="size-3.5 mr-1.5" />
            ) : (
              <Download className="size-3.5 mr-1.5" />
            )}
            <span>
              {isGenerateSets
                ? "পাবলিশ ও সেট তৈরি করুন"
                : "পাবলিশ ও ডাউনলোড করুন"}
            </span>
          </Button>
        </>
      }
    >
      <div className="space-y-3.5">
        {paperTitle && (
          <div className="pb-3 border-b border-border/60">
            <span className="text-xs text-muted-foreground block">
              প্রশ্নপত্রের নাম
            </span>
            <p className="text-sm font-semibold text-foreground truncate mt-0.5">
              {paperTitle}
            </p>
          </div>
        )}

        <p className="text-xs leading-relaxed text-muted-foreground">
          {isGenerateSets
            ? "মাল্টিপল সেট তৈরি করার পর প্রশ্নপত্রটি স্বয়ংক্রিয়ভাবে ফাইনাল ও পাবলিশড হিসেবে সেভ হবে।"
            : isDownloadOmr
            ? "OMR শিট ডাউনলোড করলে প্রশ্নপত্রটি পাবলিশড হবে এবং এর স্থায়ী উত্তরপত্র কী সংরক্ষিত হবে।"
            : "প্রশ্নপত্রটি ডাউনলোড করলে এটি স্বয়ংক্রিয়ভাবে ফাইনাল ও পাবলিশড হিসেবে সেভ হবে।"}
        </p>

        <div className="flex items-start gap-2 rounded-xl bg-amber-500/10 border border-amber-500/20 px-3.5 py-2.5 text-xs text-amber-700 dark:text-amber-300">
          <Lock className="size-4 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            পাবলিশ হওয়ার পর প্রশ্নপত্রের প্রশ্ন বা নম্বরে আর কোনো পরিবর্তন করা
            যাবে না।
          </p>
        </div>
      </div>
    </ModalShell>
  )
}
