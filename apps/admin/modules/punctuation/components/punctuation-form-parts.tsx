"use client"

import { z } from "zod"
import { QUESTION_DIFFICULTY } from "@workspace/utils"
import { Button } from "@workspace/ui/components/button"
import { Label } from "@workspace/ui/components/label"
import { Textarea } from "@workspace/ui/components/textarea"
import { Plus, Trash2, Wand2, CheckCircle2 } from "lucide-react"

export const punctuationFormSchema = z.object({
  classId: z.string().min(1, "শ্রেণি নির্বাচন করুন"),
  subjectId: z.string().min(1, "বিষয় নির্বাচন করুন"),
  chapterId: z.string().optional(),
  content: z.string().optional(),
  options: z.array(z.object({ value: z.string() })),
  referenceText: z.string().optional(),
  difficulty: z.enum([
    QUESTION_DIFFICULTY.EASY,
    QUESTION_DIFFICULTY.MEDIUM,
    QUESTION_DIFFICULTY.HARD,
  ]),
  popularityCount: z.string().refine((val) => !isNaN(Number(val)), {
    message: "জনপ্রিয়তা সংখ্যা হতে হবে",
  }),
  source: z.string().optional(),
  session: z.string().optional(),
})

export type PunctuationFormData = z.infer<typeof punctuationFormSchema>

export function getAnswerLabel(index: number): string {
  if (index < 26) {
    return `(${String.fromCharCode(97 + index)})`
  }
  return `(${index + 1})`
}

export function PunctuationLivePreview({
  content,
  options,
  answers,
}: {
  content?: string
  options?: { value: string }[]
  answers?: string[]
}) {
  const validOptions = options?.filter((o) => o.value?.trim()) || []
  const validAnswers = (answers || []).map((a) => a.trim()).filter(Boolean)

  if (!content?.trim() && validOptions.length === 0 && validAnswers.length === 0) {
    return null
  }

  return (
    <div className="rounded-xl border border-indigo-200/60 dark:border-indigo-800/40 bg-indigo-50/30 dark:bg-indigo-950/10 p-4 space-y-3">
      <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 block">
        লাইভ প্রিভিউ:
      </span>

      {content?.trim() && (
        <div className="leading-relaxed text-sm text-foreground whitespace-pre-wrap">
          {content}
        </div>
      )}

      {validOptions.length > 0 && (
        <div className="space-y-1.5 pl-3 border-l-2 border-indigo-400/50">
          {validOptions.map((opt, idx) => (
            <div key={idx} className="leading-relaxed text-sm text-foreground">
              {opt.value}
            </div>
          ))}
        </div>
      )}

      {validAnswers.length > 0 && (
        <div className="rounded-xl border border-emerald-200/70 dark:border-emerald-800/40 bg-emerald-50/50 dark:bg-emerald-950/20 p-3 space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            উত্তরসমূহ (Answers):
          </p>
          <div className="space-y-1.5">
            {validAnswers.map((ans, aIdx) => (
              <div
                key={aIdx}
                className="flex items-start gap-2 rounded-lg bg-card px-3 py-2 text-xs font-medium text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/50 whitespace-pre-wrap"
              >
                {validAnswers.length > 1 && (
                  <span className="font-bold shrink-0">{getAnswerLabel(aIdx)}</span>
                )}
                <span>{ans}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export function PunctuationAnswersSection({
  answers,
  onChange,
  watchedOptions,
  disabled = false,
}: {
  answers: string[]
  onChange: (next: string[]) => void
  watchedOptions?: { value: string }[]
  disabled?: boolean
}) {
  const optionCount = (watchedOptions || []).filter((o) => o?.value?.trim()).length

  const handleSyncToOptions = () => {
    if (optionCount <= 0) return
    const next = Array.from({ length: optionCount }, (_, idx) => answers[idx] ?? "")
    onChange(next)
  }

  const handleAnswerChange = (idx: number, val: string) => {
    onChange(answers.map((ans, i) => (i === idx ? val : ans)))
  }

  return (
    <div className="space-y-3 rounded-2xl border border-emerald-200/60 dark:border-emerald-800/30 bg-emerald-50/20 dark:bg-emerald-950/10 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Label className="block text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            উত্তরসমূহ (Answers — ঐচ্ছিক)
          </Label>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            সঠিক যতিচিহ্ন ও ক্যাপিটালাইজেশনসহ অনুচ্ছেদ বা প্রতিটি বাক্যের উত্তর সংরক্ষণ করুন।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {optionCount > 0 && answers.length !== optionCount && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSyncToOptions}
              disabled={disabled}
              className="h-8 px-3 rounded-xl text-xs font-semibold gap-1.5 border-emerald-300 dark:border-emerald-700/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>বাক্য অনুযায়ী ঘর ({optionCount}টি)</span>
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onChange([...answers, ""])}
            disabled={disabled}
            className="h-8 px-3 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>উত্তর যোগ করুন</span>
          </Button>
        </div>
      </div>

      {answers.length > 0 ? (
        <div className="space-y-2.5">
          {answers.map((ans, idx) => (
            <div key={idx} className="flex items-start gap-2">
              <span className="inline-flex items-center justify-center min-w-9 h-10 px-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs font-bold text-emerald-700 dark:text-emerald-300 shrink-0 mt-0.5">
                {getAnswerLabel(idx)}
              </span>
              <Textarea
                rows={2}
                disabled={disabled}
                placeholder={`উত্তর ${getAnswerLabel(idx)} (সঠিক যতিচিহ্নসহ বাক্য বা অনুচ্ছেদ)`}
                value={ans}
                onChange={(e) => handleAnswerChange(idx, e.target.value)}
                className="flex-1 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-white/[0.03] px-3.5 py-2 text-sm"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={disabled}
                onClick={() => onChange(answers.filter((_, i) => i !== idx))}
                className="h-9 w-9 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 shrink-0 mt-0.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground italic">
          এখনো কোনো উত্তর যোগ করা হয়নি। প্রয়োজনে &ldquo;উত্তর যোগ করুন&rdquo; বাটনে ক্লিক করুন।
        </p>
      )}
    </div>
  )
}
