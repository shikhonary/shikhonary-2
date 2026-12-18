"use client"

import React, { useState, useEffect } from "react"
import { toast } from "@workspace/ui/components/sonner"
import { useUpdateQuestionPaper } from "../services/use-question-paper"
import { useRenameQuestionPaperModalStore } from "../store/use-rename-question-paper-modal-store"
import { ModalShell } from "@/components/ui/modal-shell"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Pencil, Loader2, Info } from "lucide-react"

export function RenameQuestionPaperModal() {
  const { isOpen, paperId, paperTitle, closeModal } =
    useRenameQuestionPaperModalStore()

  const [title, setTitle] = useState("")
  const updateMutation = useUpdateQuestionPaper()

  useEffect(() => {
    if (isOpen && paperTitle) {
      setTitle(paperTitle)
    }
  }, [isOpen, paperTitle])

  const handleConfirmRename = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!paperId) return

    const trimmed = title.trim()
    if (!trimmed) {
      toast.error("অনুগ্রহ করে প্রশ্নপত্রের নাম প্রদান করুন")
      return
    }

    try {
      await updateMutation.mutateAsync({
        id: paperId,
        title: trimmed,
      })
      toast.success("প্রশ্নপত্রের নাম সফলভাবে পরিবর্তন করা হয়েছে।")
      closeModal()
    } catch (err: any) {
      toast.error(err?.message || "নাম পরিবর্তন করা সম্ভব হয়নি")
    }
  }

  return (
    <ModalShell
      open={isOpen}
      onOpenChange={(open) => !open && closeModal()}
      size="sm"
      tone="primary"
      icon={<Pencil className="size-4.5" />}
      title="নাম পরিবর্তন করুন"
      description="প্রশ্নপত্রের শিরোনাম আপডেট করুন"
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
            type="submit"
            form="rename-question-paper-form"
            disabled={updateMutation.isPending || !title.trim()}
            className="w-full sm:w-auto h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            {updateMutation.isPending ? (
              <>
                <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                <span>সংরক্ষণ হচ্ছে...</span>
              </>
            ) : (
              <>
                <Pencil className="size-3.5 mr-1.5" />
                <span>নাম সংরক্ষণ করুন</span>
              </>
            )}
          </Button>
        </>
      }
    >
      <form
        id="rename-question-paper-form"
        onSubmit={handleConfirmRename}
        className="space-y-4"
      >
        <p className="text-xs text-muted-foreground">
          বর্তমান নাম:{" "}
          <strong className="text-foreground">
            &quot;{paperTitle || "নির্বাচিত প্রশ্নপত্র"}&quot;
          </strong>
        </p>

        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
            <span>নতুন নাম</span>
            <span className="text-xs text-muted-foreground font-normal">
              আবশ্যক
            </span>
          </Label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="প্রশ্নপত্রের নতুন শিরোনাম লিখুন..."
            className="h-10 rounded-xl bg-background border-border/70 text-xs sm:text-sm"
            autoFocus
            required
          />
        </div>

        <div className="flex items-start gap-2.5 rounded-xl bg-muted/40 border border-border/60 px-3.5 py-2.5 text-xs text-muted-foreground">
          <Info className="size-4 shrink-0 text-primary mt-0.5" />
          <p className="leading-relaxed">
            নাম পরিবর্তন করা হলেও প্রশ্নপত্রের ভেতরের সব প্রশ্ন, বিন্যাস ও
            সেটিংস অপরিবর্তিত থাকবে।
          </p>
        </div>
      </form>
    </ModalShell>
  )
}
