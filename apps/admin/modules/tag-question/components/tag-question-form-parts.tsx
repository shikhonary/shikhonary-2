"use client"

import { z } from "zod"
import { QUESTION_DIFFICULTY } from "@workspace/utils"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Plus, Trash2, CheckCircle2 } from "lucide-react"

export const tagQuestionFormSchema = z.object({
  classId: z.string().min(1, "শ্রেণি নির্বাচন করুন"),
  subjectId: z.string().min(1, "বিষয় নির্বাচন করুন"),
  chapterId: z.string().optional(),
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

export type TagQuestionFormData = z.infer<typeof tagQuestionFormSchema>

export interface TagQuestionRow {
  statement: string
  answer: string
}

export function getTagLabel(index: number): string {
  if (index < 26) {
    return `(${String.fromCharCode(97 + index)})`
  }
  return `(${index + 1})`
}

export function RenderTagStatementHighlights({ text }: { text: string }) {
  if (!text) return null

  const parts = text.split(/(_{2,}\??|\.{3,}\??)/g)

  return (
    <span>
      {parts.map((part, index) => {
        if (/^(_{2,}|\.{3,})\??$/.test(part)) {
          return (
            <span
              key={index}
              className="inline-flex items-center px-1.5 py-0.5 mx-0.5 rounded font-mono font-bold text-xs text-indigo-700 dark:text-indigo-300 bg-indigo-500/10 border border-indigo-500/20"
            >
              {part}
            </span>
          )
        }
        return <span key={index}>{part}</span>
      })}
    </span>
  )
}

export function TagQuestionRowsEditor({
  rows,
  onChange,
  disabled = false,
}: {
  rows: TagQuestionRow[]
  onChange: (next: TagQuestionRow[]) => void
  disabled?: boolean
}) {
  const handleRowChange = (index: number, field: "statement" | "answer", value: string) => {
    onChange(rows.map((row, i) => (i === index ? { ...row, [field]: value } : row)))
  }

  const handleAddRow = () => {
    onChange([...rows, { statement: "", answer: "" }])
  }

  const handleRemoveRow = (index: number) => {
    if (rows.length <= 1) return
    onChange(rows.filter((_, i) => i !== index))
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            বাক্য ও ট্যাগ উত্তরসমূহ (Statements &amp; Tag Answers) <span className="text-rose-500">*</span>
          </Label>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            প্রতিটি বাক্য (options) এবং তার সঠিক ট্যাগ উত্তর (answers — ঐচ্ছিক) পাশে লিখুন।
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleAddRow}
          disabled={disabled}
          className="h-8 px-3 rounded-xl text-xs font-semibold gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>বাক্য যোগ করুন</span>
        </Button>
      </div>

      <div className="space-y-2.5">
        {rows.map((row, index) => (
          <div
            key={index}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2.5 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/40 dark:bg-white/[0.02]"
          >
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <span className="inline-flex items-center justify-center min-w-8 h-9 px-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-xs font-bold text-indigo-700 dark:text-indigo-300 shrink-0">
                {getTagLabel(index)}
              </span>
              <Input
                disabled={disabled}
                placeholder={`বাক্য ${index + 1} (যেমন: Let's go out for a walk, _______?)`}
                value={row.statement}
                onChange={(e) => handleRowChange(index, "statement", e.target.value)}
                className="flex-1 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-white/[0.03] h-10 px-3.5 text-sm"
              />
            </div>

            <div className="flex items-center gap-2 sm:w-64 shrink-0">
              <Input
                disabled={disabled}
                placeholder="ট্যাগ উত্তর (যেমন: shall we?)"
                value={row.answer}
                onChange={(e) => handleRowChange(index, "answer", e.target.value)}
                className="flex-1 rounded-xl border border-emerald-200/80 dark:border-emerald-800/40 bg-emerald-50/30 dark:bg-emerald-950/15 h-10 px-3.5 text-sm"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={disabled || rows.length <= 1}
                onClick={() => handleRemoveRow(index)}
                className="h-9 w-9 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 shrink-0 cursor-pointer disabled:opacity-40"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function TagQuestionLivePreview({ rows }: { rows: TagQuestionRow[] }) {
  const validRows = rows.filter((r) => r.statement.trim())
  if (validRows.length === 0) return null

  const validAnswers = validRows.filter((r) => r.answer.trim())

  return (
    <div className="rounded-xl border border-indigo-200/60 dark:border-indigo-800/40 bg-indigo-50/30 dark:bg-indigo-950/10 p-4 space-y-3">
      <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 block">
        লাইভ প্রিভিউ:
      </span>

      <div className="space-y-1.5 pl-3 border-l-2 border-indigo-400/50">
        {validRows.map((row, idx) => (
          <div key={idx} className="leading-relaxed text-sm text-foreground flex gap-2">
            <span className="font-bold text-indigo-600 dark:text-primary shrink-0">
              {getTagLabel(idx)}
            </span>
            <div className="flex-1">
              <RenderTagStatementHighlights text={row.statement} />
            </div>
          </div>
        ))}
      </div>

      {validAnswers.length > 0 && (
        <div className="rounded-xl border border-emerald-200/70 dark:border-emerald-800/40 bg-emerald-50/50 dark:bg-emerald-950/20 p-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-1.5 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            উত্তরসমূহ (Answers):
          </p>
          <div className="flex flex-wrap gap-1.5">
            {validRows.map((row, aIdx) =>
              row.answer.trim() ? (
                <span
                  key={aIdx}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-card text-xs font-semibold text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/50"
                >
                  <span className="font-bold">{getTagLabel(aIdx)}</span>
                  <span>{row.answer.trim()}</span>
                </span>
              ) : null
            )}
          </div>
        </div>
      )}
    </div>
  )
}
