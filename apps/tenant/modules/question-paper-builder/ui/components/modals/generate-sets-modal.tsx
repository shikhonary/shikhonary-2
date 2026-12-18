"use client"

import React, { useState } from "react"
import { ModalShell } from "@/components/ui/modal-shell"
import { Button } from "@workspace/ui/components/button"
import { Switch } from "@workspace/ui/components/switch"
import { useBuilderStore } from "../../../store/use-builder-store"
import { useGeneratePaperSets } from "@/modules/question-paper/services/use-question-paper"
import { toast } from "@workspace/ui/components/sonner"
import { toBengaliDigits } from "@/modules/subscription-plan/utils"
import { Layers, Loader2, Shuffle, ListOrdered } from "lucide-react"

interface GenerateSetsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  originalPaperTitle: string
  originalPaper?: any
}

const SET_CODES = ["ক", "খ", "গ", "ঘ"]

export const GenerateSetsModal: React.FC<GenerateSetsModalProps> = ({
  open,
  onOpenChange,
  originalPaperTitle,
}) => {
  const paperId = useBuilderStore((state) => state.paperId)
  const { mutateAsync: generateSets, isPending: isGenerating } =
    useGeneratePaperSets()
  const [numSets, setNumSets] = useState(4)
  const [shuffleQuestions, setShuffleQuestions] = useState(true)
  const [shuffleOptions, setShuffleOptions] = useState(true)

  const handleGenerate = async () => {
    if (!paperId) return
    try {
      const setCodes = SET_CODES.slice(0, numSets)
      await generateSets({
        sourcePaperId: paperId,
        setCodes,
        shuffleQuestions,
        shuffleOptions,
      })

      toast.success(`${toBengaliDigits(numSets)}টি সেট সফলভাবে তৈরি হয়েছে!`)
      useBuilderStore.getState().requestRehydrate()
      onOpenChange(false)
    } catch (error: any) {
      toast.error(error?.message || "সেট তৈরি করা যায়নি। আবার চেষ্টা করুন।")
    }
  }

  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      tone="primary"
      icon={<Layers className="size-4.5" />}
      title="মাল্টিপল প্রশ্ন সেট তৈরি"
      description="মূল প্রশ্নপত্র থেকে প্রশ্ন ও অপশন শাফল করে নতুন সেট তৈরি করুন"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isGenerating}
            className="w-full sm:w-auto h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            বাতিল
          </Button>
          <Button
            type="button"
            onClick={handleGenerate}
            disabled={isGenerating}
            className="w-full sm:w-auto h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            {isGenerating ? (
              <>
                <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                <span>সেট তৈরি হচ্ছে...</span>
              </>
            ) : (
              <>
                <Layers className="size-3.5 mr-1.5" />
                <span>{toBengaliDigits(numSets)}টি সেট তৈরি করুন</span>
              </>
            )}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {originalPaperTitle && (
          <div className="pb-3 border-b border-border/60">
            <span className="text-xs text-muted-foreground block">
              মূল প্রশ্নপত্র
            </span>
            <p className="text-sm font-semibold text-foreground truncate mt-0.5">
              {originalPaperTitle}
            </p>
          </div>
        )}

        {/* Set Count Selector */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-foreground">
              কয়টি সেট তৈরি করতে চান?
            </span>
            <span className="font-semibold text-primary tabular-nums">
              {toBengaliDigits(numSets)}টি সেট
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[2, 3, 4].map((num) => {
              const isSelected = numSets === num
              const codes = SET_CODES.slice(0, num).join(", ")
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => setNumSets(num)}
                  className={`p-3 rounded-xl border text-center transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-primary/10 border-primary/50 text-foreground"
                      : "bg-background border-border/70 text-muted-foreground hover:border-border"
                  }`}
                >
                  <span className="text-sm font-bold block tabular-nums">
                    {toBengaliDigits(num)}টি সেট
                  </span>
                  <span className="text-xs text-muted-foreground block mt-0.5">
                    সেট {codes}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Flat Hairline Shuffle Options */}
        <div className="rounded-xl border border-border/70 divide-y divide-border/60 overflow-hidden">
          <div className="px-3.5 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Shuffle className="size-4 text-primary shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-foreground">
                  প্রশ্নের ক্রম এলোমেলো করুন
                </p>
                <p className="text-xs text-muted-foreground">
                  প্রতিটি সেটে প্রশ্নের নম্বর ভিন্ন ক্রমে সাজানো হবে
                </p>
              </div>
            </div>
            <Switch
              checked={shuffleQuestions}
              onCheckedChange={setShuffleQuestions}
            />
          </div>

          <div className="px-3.5 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <ListOrdered className="size-4 text-primary shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-foreground">
                  MCQ অপশন এলোমেলো করুন
                </p>
                <p className="text-xs text-muted-foreground">
                  বহুনির্বাচনি প্রশ্নের ক, খ, গ, ঘ অপশন শাফল হবে
                </p>
              </div>
            </div>
            <Switch
              checked={shuffleOptions}
              onCheckedChange={setShuffleOptions}
            />
          </div>
        </div>
      </div>
    </ModalShell>
  )
}
