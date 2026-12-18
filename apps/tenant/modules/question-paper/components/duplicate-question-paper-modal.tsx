"use client"

import { toast } from "@workspace/ui/components/sonner"
import { useDuplicateQuestionPaper } from "../services/use-question-paper"
import { useDuplicateQuestionPaperModalStore } from "../store/use-duplicate-question-paper-modal-store"
import { ModalShell } from "@/components/ui/modal-shell"
import { Button } from "@workspace/ui/components/button"
import { Copy, Loader2, Info } from "lucide-react"

export function DuplicateQuestionPaperModal() {
  const { isOpen, paperId, paperTitle, closeModal } =
    useDuplicateQuestionPaperModalStore()

  const duplicateMutation = useDuplicateQuestionPaper()

  const handleConfirmDuplicate = async () => {
    if (!paperId) return

    try {
      await duplicateMutation.mutateAsync({ id: paperId })
      toast.success(
        `প্রশ্নপত্র "${paperTitle || "Question Paper"}" সফলভাবে ডুপ্লিকেট করা হয়েছে।`
      )
      closeModal()
    } catch (err: any) {
      toast.error(err.message || "ডুপ্লিকেট করা যায়নি")
    }
  }

  return (
    <ModalShell
      open={isOpen}
      onOpenChange={(open) => !open && closeModal()}
      size="sm"
      tone="primary"
      icon={<Copy className="size-4.5" />}
      title="প্রশ্নপত্র ডুপ্লিকেট করবেন?"
      description="প্রশ্নপত্রের একটি অবিকল নতুন কপি তৈরি হবে"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={duplicateMutation.isPending}
            onClick={closeModal}
            className="w-full sm:w-auto h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            বাতিল
          </Button>
          <Button
            type="button"
            disabled={duplicateMutation.isPending}
            onClick={handleConfirmDuplicate}
            className="w-full sm:w-auto h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            {duplicateMutation.isPending ? (
              <>
                <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                <span>ডুপ্লিকেট হচ্ছে...</span>
              </>
            ) : (
              <>
                <Copy className="size-3.5 mr-1.5" />
                <span>হ্যাঁ, ডুপ্লিকেট করুন</span>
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
          ডুপ্লিকেট করতে চান? একই পরীক্ষা সেটিংস, সেকশন ও প্রশ্ন নিয়ে একটি নতুন
          ড্রাফট কপি তৈরি হবে।
        </p>

        <div className="flex items-start gap-2.5 rounded-xl bg-primary/10 border border-primary/20 px-3.5 py-2.5 text-xs text-primary">
          <Info className="size-4 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            নতুন কপিটি ড্রাফট হিসেবে সেভ থাকবে এবং পরবর্তীতে যেকোনো অংশ এডিট করা
            যাবে।
          </p>
        </div>
      </div>
    </ModalShell>
  )
}
