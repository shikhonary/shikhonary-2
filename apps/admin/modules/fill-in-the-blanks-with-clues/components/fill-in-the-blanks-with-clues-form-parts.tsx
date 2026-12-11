"use client"

import { Control, UseFormRegister, useFieldArray } from "react-hook-form"
import { z } from "zod"
import { QUESTION_DIFFICULTY } from "@workspace/utils"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Plus, Trash2, Wand2, CheckCircle2 } from "lucide-react"

export const fillInTheBlanksWithCluesFormSchema = z.object({
  classId: z.string().min(1, "শ্রেণি নির্বাচন করুন"),
  subjectId: z.string().min(1, "বিষয় নির্বাচন করুন"),
  chapterId: z.string().optional(),
  content: z.string().optional(),
  options: z.array(z.object({ value: z.string() })),
  answers: z.array(z.object({ value: z.string() })),
  cluesText: z.string().optional(),
  referenceText: z.string().optional(),
  difficulty: z.nativeEnum(QUESTION_DIFFICULTY),
  popularityCount: z.string().refine((val) => !isNaN(Number(val)), {
    message: "জনপ্রিয়তা সংখ্যা হতে হবে",
  }),
  source: z.string().optional(),
  session: z.string().optional(),
})

export type FillInTheBlanksWithCluesFormData = z.infer<typeof fillInTheBlanksWithCluesFormSchema>

const BLANK_PATTERN = /_{2,}|\.{3,}|-{3,}|—{2,}|…{2,}/g

export function countFillInTheBlanksCount(
  content?: string,
  options?: { value: string }[]
): number {
  let total = 0

  if (content?.trim()) {
    const matches = content.match(BLANK_PATTERN)
    total += matches ? matches.length : 0
  }

  if (Array.isArray(options)) {
    for (const opt of options) {
      const val = opt?.value?.trim()
      if (!val) continue
      const matches = val.match(BLANK_PATTERN)
      total += matches && matches.length > 0 ? matches.length : 1
    }
  }

  return total
}

export function getAnswerLabel(index: number): string {
  if (index < 26) {
    return `(${String.fromCharCode(97 + index)})`
  }
  return `(${index + 1})`
}

/**
 * Renders passage or option text, converting blank markers like `(a) _________`
 * or standalone `_________` into a clean inline underscore line.
 */
export function RenderFormattedPassage({ text }: { text?: string | null }) {
  if (!text) return null
  const parts = text.split(/(\([a-z]\)\s*_{2,}|_{2,})/gi)

  return (
    <span>
      {parts.map((part, index) => {
        if (/^(?:\([a-z]\)\s*)?_{2,}$/i.test(part)) {
          const labelMatch = part.match(/^(\([a-z]\))\s*_{2,}$/i)
          const label = labelMatch?.[1]

          return (
            <span
              key={index}
              className="inline-flex items-baseline gap-1 mx-0.5 align-baseline"
            >
              {label && (
                <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                  {label}
                </span>
              )}
              <span
                className="inline-block w-14 sm:w-16 border-b-[1.5px] border-indigo-600/70 dark:border-indigo-400/70 select-none"
                aria-label={label ? `blank ${label}` : "blank"}
              >
                {"\u00A0"}
              </span>
            </span>
          )
        }
        return <span key={index}>{part}</span>
      })}
    </span>
  )
}

export function FillInTheBlanksContentPreview({
  text,
  clues,
  options,
  answers,
}: {
  text?: string
  clues: string[]
  options?: { value: string }[]
  answers?: { value: string }[]
}) {
  const validOptions = options?.filter((o) => o.value.trim().length > 0) || []
  const validAnswers = answers?.map((a) => a.value.trim()).filter(Boolean) || []
  const hasOptions = validOptions.length > 0
  const hasAnswers = validAnswers.length > 0

  if (!text?.trim() && clues.length === 0 && !hasOptions && !hasAnswers) return null

  return (
    <div className="rounded-xl border border-indigo-200/60 dark:border-indigo-800/40 bg-indigo-50/30 dark:bg-indigo-950/10 p-4 space-y-3">
      <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 block">
        লাইভ প্রিভিউ:
      </span>
      {clues.length > 0 && (
        <div className="rounded-xl border border-indigo-200/60 dark:border-indigo-800/40 bg-card p-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-1.5">
            ক্লু বক্স (Words in the Box):
          </p>
          <div className="flex flex-wrap gap-1.5">
            {clues.map((c, i) => (
              <span
                key={i}
                className="px-2.5 py-0.5 rounded-lg bg-slate-50 dark:bg-white/[0.04] text-xs font-semibold text-foreground border border-slate-200/80 dark:border-white/[0.08]"
              >
                {c}
              </span>
            ))}
          </div>
        </div>
      )}

      {text?.trim() && (
        <div className="leading-relaxed text-sm text-foreground whitespace-pre-wrap">
          <RenderFormattedPassage text={text} />
        </div>
      )}

      {hasOptions && (
        <div className="space-y-1.5 border-t border-slate-200/60 dark:border-white/[0.08] pt-2">
          {validOptions.map((opt, oIdx) => (
            <div key={oIdx} className="leading-relaxed text-sm text-foreground flex gap-2">
              <span className="font-bold text-indigo-600 dark:text-primary shrink-0">#{oIdx + 1}</span>
              <div className="flex-1"><RenderFormattedPassage text={opt.value} /></div>
            </div>
          ))}
        </div>
      )}

      {hasAnswers && (
        <div className="rounded-xl border border-emerald-200/70 dark:border-emerald-800/40 bg-emerald-50/50 dark:bg-emerald-950/20 p-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-1.5 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            উত্তরসমূহ (Answers):
          </p>
          <div className="flex flex-wrap gap-1.5">
            {validAnswers.map((ans, aIdx) => (
              <span
                key={aIdx}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-card text-xs font-semibold text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/50"
              >
                <span className="font-bold">{getAnswerLabel(aIdx)}</span>
                <span>{ans}</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export function FillInTheBlanksAnswersSection({
  control,
  register,
  isSubmitting,
  contentValue,
  watchedOptions,
  watchedAnswers,
}: {
  control: Control<FillInTheBlanksWithCluesFormData>
  register: UseFormRegister<FillInTheBlanksWithCluesFormData>
  isSubmitting: boolean
  contentValue: string
  watchedOptions?: { value: string }[]
  watchedAnswers?: { value: string }[]
}) {
  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: "answers",
  })

  const detectedCount = countFillInTheBlanksCount(contentValue, watchedOptions)
  const hasOptions = Boolean(watchedOptions?.some((o) => o.value?.trim()))
  const hasContent = Boolean(contentValue?.trim())

  const handleSyncToDetectedBlanks = () => {
    if (detectedCount <= 0) return
    const next = Array.from({ length: detectedCount }, (_, idx) => ({
      value: watchedAnswers?.[idx]?.value ?? "",
    }))
    replace(next)
  }

  return (
    <div className="space-y-3 rounded-2xl border border-emerald-200/60 dark:border-emerald-800/30 bg-emerald-50/20 dark:bg-emerald-950/10 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Label className="block text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            উত্তরসমূহ (Answers — ঐচ্ছিক)
          </Label>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {hasOptions && !hasContent
              ? "বাক্য অপশনগুলোর ক্রম অনুযায়ী (a), (b), (c)... হিসেবে উত্তর সংরক্ষণ করুন।"
              : hasContent && !hasOptions
              ? "অনুচ্ছেদের শূন্যস্থানের ক্রম অনুযায়ী (a), (b), (c)... হিসেবে উত্তর সংরক্ষণ করুন।"
              : "অনুচ্ছেদ বা বাক্য অপশনের শূন্যস্থানের ক্রম অনুযায়ী (a), (b), (c)... হিসেবে উত্তর সংরক্ষণ করুন।"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {detectedCount > 0 && fields.length !== detectedCount && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSyncToDetectedBlanks}
              disabled={isSubmitting}
              className="h-8 px-3 rounded-xl text-xs font-semibold gap-1.5 border-emerald-300 dark:border-emerald-700/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>শূন্যস্থান অনুযায়ী ঘর ({detectedCount}টি)</span>
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => append({ value: "" })}
            disabled={isSubmitting}
            className="h-8 px-3 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>উত্তর যোগ করুন</span>
          </Button>
        </div>
      </div>

      {fields.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {fields.map((field, index) => (
            <div key={field.id} className="flex items-center gap-2">
              <span className="inline-flex items-center justify-center min-w-9 h-10 px-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                {getAnswerLabel(index)}
              </span>
              <Input
                disabled={isSubmitting}
                placeholder={`উত্তর ${getAnswerLabel(index)}`}
                {...register(`answers.${index}.value`)}
                className="flex-1 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-white/[0.03] h-10 px-3.5 text-sm"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => remove(index)}
                disabled={isSubmitting}
                className="h-9 w-9 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 shrink-0 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground italic">
          এখনো কোনো উত্তর যোগ করা হয়নি। প্রয়োজনে &ldquo;উত্তর যোগ করুন&rdquo; বা &ldquo;শূন্যস্থান অনুযায়ী ঘর&rdquo; বাটনে ক্লিক করুন।
        </p>
      )}
    </div>
  )
}
