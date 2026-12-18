"use client"

import React from "react"
import { toast } from "@workspace/ui/components/sonner"
import { useUpdateQuestionPaper } from "../services/use-question-paper"
import { usePublishQuestionPaperModalStore } from "../store/use-publish-question-paper-modal-store"
import { ModalShell } from "@/components/ui/modal-shell"
import { Button } from "@workspace/ui/components/button"
import { Globe, Loader2, Lock } from "lucide-react"

export function PublishQuestionPaperModal() {
  const { isOpen, paperId, paperTitle, closeModal } =
    usePublishQuestionPaperModalStore()

  const updateMutation = useUpdateQuestionPaper()

  const handleConfirmPublish = async () => {
    if (!paperId) return

    try {
      await updateMutation.mutateAsync({
        id: paperId,
        status: "Published",
      })
      toast.success(
        `প্রশ্নপত্র "${paperTitle || "Question Paper"}" সফলভাবে পাবলিশ করা হয়েছে।`
      )
      closeModal()
    } catch (err: any) {
      toast.error(err?.message || "পাবলিশ করা সম্ভব হয়নি")
    }
  }

  return (
    <ModalShell
      open={isOpen}
      onOpenChange={(open) => !open && closeModal()}
      size="sm"
      tone="primary"
      icon={<Globe className="size-4.5" />}
      title="প্রশ্নপত্র পাবলিশ করবেন?"
      description="ফাইনাল ও সুরক্ষিত প্রশ্নপত্র হিসেবে প্রকাশ করুন"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={updateMutation.isPending}
            onClick={closeModal}
            className="w-full sm:w-auto h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            বাতিল
          </Button>
          <Button
            type="button"
            disabled={updateMutation.isPending}
            onClick={handleConfirmPublish}
            className="w-full sm:w-auto h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            {updateMutation.isPending ? (
              <>
                <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                <span>পাবলিশ হচ্ছে...</span>
              </>
            ) : (
              <>
                <Globe className="size-3.5 mr-1.5" />
                <span>হ্যাঁ, পাবলিশ করুন</span>
              </>
            )}
          </Button>
        </>
      }
    >
      <div className="space-y-3.5">
        <p className="text-sm leading-relaxed text-muted-foreground">
          আপনি কি নিশ্চিতভাবে{" "}
          <strong className="text-foreground">
            &quot;{paperTitle || "নির্বাচিত প্রশ্নপত্র"}&quot;
          </strong>{" "}
          পাবলিশ করতে চান?
        </p>

        <div className="flex items-start gap-2.5 rounded-xl bg-primary/10 border border-primary/20 px-3.5 py-2.5 text-xs text-primary">
          <Lock className="size-4 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            পাবলিশ করার পর প্রশ্নপত্রের প্রশ্নসমূহ ও কাঠামো লক হয়ে যাবে এবং এটি
            আর ড্রাফটে রূপান্তর করা যাবে না।
          </p>
        </div>
      </div>
    </ModalShell>
  )
}
