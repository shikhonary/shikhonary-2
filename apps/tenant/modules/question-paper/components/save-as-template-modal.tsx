"use client"

import React, { useState, useEffect } from "react"
import { toast } from "@workspace/ui/components/sonner"
import { useSaveAsTemplate } from "../services/use-question-paper"
import { useSaveAsTemplateModalStore } from "../store/use-save-as-template-modal-store"
import { ModalShell } from "@/components/ui/modal-shell"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Textarea } from "@workspace/ui/components/textarea"
import { Bookmark, Loader2, Info, Sparkles } from "lucide-react"
import { cn } from "@workspace/ui/lib/utils"

export function SaveAsTemplateModal() {
  const {
    isOpen,
    paperId,
    paperTitle,
    subjectName,
    defaultGeneric,
    closeModal,
  } = useSaveAsTemplateModalStore()

  const [templateTitle, setTemplateTitle] = useState("")
  const [description, setDescription] = useState("")
  const [stripSubject, setStripSubject] = useState(true)

  const saveTemplateMutation = useSaveAsTemplate()

  useEffect(() => {
    if (isOpen && paperTitle) {
      setTemplateTitle(
        paperTitle.includes("টেমপ্লেট")
          ? paperTitle
          : `${paperTitle} (টেমপ্লেট)`
      )
      setDescription("")
      setStripSubject(defaultGeneric !== undefined ? defaultGeneric : true)
    }
  }, [isOpen, paperTitle, defaultGeneric])

  const handleConfirmSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!paperId) return

    const trimmedTitle = templateTitle.trim()
    if (!trimmedTitle) {
      toast.error("অনুগ্রহ করে টেমপ্লেটের নাম প্রদান করুন")
      return
    }

    try {
      await saveTemplateMutation.mutateAsync({
        paperId,
        templateTitle: trimmedTitle,
        description: description.trim() || undefined,
        stripSubject,
      })
      toast.success(`"${trimmedTitle}" টেমপ্লেট হিসেবে সফলভাবে সংরক্ষিত হয়েছে!`)
      closeModal()
    } catch (err: any) {
      toast.error(err?.message || "টেমপ্লেট সংরক্ষণ করা যায়নি")
    }
  }

  return (
    <ModalShell
      open={isOpen}
      onOpenChange={(open) => !open && closeModal()}
      size="md"
      tone="primary"
      icon={<Bookmark className="size-4.5" />}
      title="টেমপ্লেট হিসেবে সংরক্ষণ"
      description="প্রশ্নপত্রের লেআউট ও মানবণ্টন পরবর্তী ব্যবহারের জন্য সেভ করুন"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={saveTemplateMutation.isPending}
            onClick={closeModal}
            className="w-full sm:w-auto h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            বাতিল
          </Button>
          <Button
            type="submit"
            form="save-as-template-form"
            disabled={saveTemplateMutation.isPending || !templateTitle.trim()}
            className="w-full sm:w-auto h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            {saveTemplateMutation.isPending ? (
              <>
                <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                <span>সংরক্ষণ হচ্ছে...</span>
              </>
            ) : (
              <>
                <Bookmark className="size-3.5 mr-1.5" />
                <span>টেমপ্লেট সেভ করুন</span>
              </>
            )}
          </Button>
        </>
      }
    >
      <form
        id="save-as-template-form"
        onSubmit={handleConfirmSave}
        className="space-y-4"
      >
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
            <span>টেমপ্লেটের নাম</span>
            <span className="text-xs text-muted-foreground font-normal">
              আবশ্যক
            </span>
          </Label>
          <Input
            value={templateTitle}
            onChange={(e) => setTemplateTitle(e.target.value)}
            placeholder="যেমন: ৯ম শ্রেণি - বিজ্ঞান বিভাগ বার্ষিক ফরম্যাট"
            className="h-10 rounded-xl bg-background border-border/70 text-xs sm:text-sm"
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-foreground">
            সংক্ষিপ্ত বিবরণ (ঐচ্ছিক)
          </Label>
          <Textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="যেমন: CQ ৫০ + MCQ ২৫, সময় ২ ঘণ্টা ৩০ মিনিট..."
            className="rounded-xl bg-background border-border/70 text-xs sm:text-sm resize-none"
          />
        </div>

        {/* Flat Hairline Policy Selector */}
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-foreground">
            বিষয় নির্ধারণ নীতি
          </Label>
          <div className="rounded-xl border border-border/70 divide-y divide-border/60 overflow-hidden">
            <button
              type="button"
              onClick={() => setStripSubject(true)}
              className={cn(
                "w-full p-3 text-left transition-colors cursor-pointer flex items-start gap-2.5",
                stripSubject ? "bg-primary/8" : "bg-background hover:bg-muted/30"
              )}
            >
              <span
                className={cn(
                  "size-4 rounded-full border flex items-center justify-center mt-0.5 shrink-0",
                  stripSubject ? "border-primary bg-primary" : "border-border"
                )}
              >
                {stripSubject && (
                  <span className="size-1.5 rounded-full bg-primary-foreground" />
                )}
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-semibold text-foreground">
                    সাধারণ ব্লুপ্রিন্ট (সকল বিষয়ের জন্য উন্মুক্ত)
                  </span>
                  <span className="inline-flex items-center gap-0.5 px-2 py-0.2 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400">
                    <Sparkles className="size-3" />
                    <span>প্রস্তাবিত</span>
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                  যেকোনো বিষয়ের নতুন প্রশ্নপত্র তৈরিতে এই কাঠামো ব্যবহার করা
                  যাবে।
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStripSubject(false)}
              className={cn(
                "w-full p-3 text-left transition-colors cursor-pointer flex items-start gap-2.5",
                !stripSubject
                  ? "bg-primary/8"
                  : "bg-background hover:bg-muted/30"
              )}
            >
              <span
                className={cn(
                  "size-4 rounded-full border flex items-center justify-center mt-0.5 shrink-0",
                  !stripSubject ? "border-primary bg-primary" : "border-border"
                )}
              >
                {!stripSubject && (
                  <span className="size-1.5 rounded-full bg-primary-foreground" />
                )}
              </span>
              <div className="min-w-0">
                <span className="text-xs font-semibold text-foreground">
                  নির্দিষ্ট বিষয় হিসেবে সংরক্ষণ{" "}
                  {subjectName ? `(${subjectName})` : ""}
                </span>
                <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                  ভবিষ্যতে এই টেমপ্লেট নির্বাচন করলে এই বিষয়টি স্বয়ংক্রিয়ভাবে
                  নির্ধারিত থাকবে।
                </p>
              </div>
            </button>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl bg-muted/40 border border-border/60 px-3.5 py-2.5 text-xs text-muted-foreground">
          <Info className="size-4 shrink-0 text-primary mt-0.5" />
          <p className="leading-relaxed">
            <strong className="text-foreground">প্রশ্নহীন কাঠামো:</strong> কোনো
            প্রশ্ন সেভ হবে না — কেবল শ্রেণি, মানবণ্টন ও লেআউট সেটিংস সংরক্ষিত
            থাকবে।
          </p>
        </div>
      </form>
    </ModalShell>
  )
}
