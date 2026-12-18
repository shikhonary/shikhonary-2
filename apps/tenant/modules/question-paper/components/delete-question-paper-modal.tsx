"use client"

import { toast } from "@workspace/ui/components/sonner"
import { useDeleteQuestionPaper } from "../services/use-question-paper"
import { useDeleteQuestionPaperModalStore } from "../store/use-delete-question-paper-modal-store"
import { ModalShell } from "@/components/ui/modal-shell"
import { Button } from "@workspace/ui/components/button"
import { AlertTriangle, Info, Loader2, Trash2 } from "lucide-react"

export function DeleteQuestionPaperModal() {
  const { isOpen, paperId, paperTitle, closeModal } =
    useDeleteQuestionPaperModalStore()

  const deleteMutation = useDeleteQuestionPaper()

  const handleConfirmDelete = async () => {
    if (!paperId) return

    try {
      await deleteMutation.mutateAsync({ id: paperId })
      toast.success(
        `প্রশ্নপত্র "${paperTitle || "Question Paper"}" সফলভাবে ডিলিট করা হয়েছে।`
      )
      closeModal()
    } catch (err: any) {
      toast.error(err.message || "ডিলিট করা যায়নি")
    }
  }

  return (
    <ModalShell
      open={isOpen}
      onOpenChange={(open) => !open && closeModal()}
      size="sm"
      tone="destructive"
      icon={<AlertTriangle className="size-4.5" />}
      title="প্রশ্নপত্র ডিলিট করবেন?"
      description="স্থায়ীভাবে ডিলিট করার আগে নিশ্চিত হোন"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={deleteMutation.isPending}
            onClick={closeModal}
            className="w-full sm:w-auto h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            বাতিল
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={deleteMutation.isPending}
            onClick={handleConfirmDelete}
            className="w-full sm:w-auto h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            {deleteMutation.isPending ? (
              <>
                <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                <span>ডিলিট হচ্ছে...</span>
              </>
            ) : (
              <>
                <Trash2 className="size-3.5 mr-1.5" />
                <span>হ্যাঁ, ডিলিট করুন</span>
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
          ডিলিট করতে চান? এর সাথে সম্পর্কিত সমস্ত সেকশন, প্রশ্ন ও মানবণ্টনের
          রেকর্ড মুছে যাবে।
        </p>

        <div className="flex items-start gap-2.5 rounded-xl bg-destructive/10 border border-destructive/20 px-3.5 py-2.5 text-xs text-destructive">
          <Info className="size-4 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            ডিলিট করার পর এই প্রশ্নপত্রটি তালিকা থেকে স্থায়ীভাবে মুছে যাবে এবং
            পুনরুদ্ধার করা যাবে না।
          </p>
        </div>
      </div>
    </ModalShell>
  )
}
