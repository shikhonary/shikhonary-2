"use client"

import { useState } from "react"
import { z } from "zod"
import { QUESTION_DIFFICULTY } from "@workspace/utils"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Plus, X, Trash2, Wand2, CheckCircle2 } from "lucide-react"

export const rightFormOfVerbFormSchema = z.object({
  classId: z.string().min(1, "শ্রেণি নির্বাচন করুন"),
  subjectId: z.string().min(1, "বিষয় নির্বাচন করুন"),
  chapterId: z.string().optional(),
  content: z.string().min(1, "প্রশ্নের টেক্সট / অনুচ্ছেদ আবশ্যক"),
  referenceText: z.string().optional(),
  difficulty: z.enum([
    QUESTION_DIFFICULTY.EASY,
    QUESTION_DIFFICULTY.MEDIUM,
    QUESTION_DIFFICULTY.HARD,
  ]),
  popularityCount: z.string().refine((val) => !isNaN(Number(val)), {
    message: "জনপ্রিয়তা সংখ্যা হতে হবে",
  }),
})

export type RightFormOfVerbFormData = z.infer<typeof rightFormOfVerbFormSchema>

const TARGET_TOKEN_PATTERN =
  /_{2,}|\.{3,}|-{3,}|—{2,}|…{2,}|\([a-zA-Z]{2,}(?:[\s/]+[a-zA-Z]+)*\)|\([a-zA-Z]+\/[a-zA-Z]+\)/g

export function countRightFormOfVerbTargets(content?: string): number {
  if (!content?.trim()) return 0
  const matches = content.match(TARGET_TOKEN_PATTERN)
  return matches ? matches.length : 0
}

export function getAnswerLabel(index: number): string {
  if (index < 26) {
    return `(${String.fromCharCode(97 + index)})`
  }
  return `(${index + 1})`
}

export function RightFormOfVerbPreview({
  text,
  words,
  answers,
}: {
  text: string
  words?: string[]
  answers?: string[]
}) {
  const validWords = (words || []).map((w) => w.trim()).filter(Boolean)
  const validAnswers = (answers || []).map((a) => a.trim()).filter(Boolean)

  if (!text?.trim() && validWords.length === 0 && validAnswers.length === 0) {
    return (
      <span className="text-muted-foreground italic text-xs">
        উপরে টেক্সট লিখলে এখানে ব্র্যাকেটেড ক্রিয়া বা শূন্যস্থানের প্রিভিউ দেখা যাবে...
      </span>
    )
  }

  const parts = (text || "").split(/(\([a-zA-Z]\)\s*_{2,}|\([a-zA-Z\s/]+\)|_{2,})/g)

  return (
    <div className="space-y-3">
      {validWords.length > 0 && (
        <div className="rounded-xl border border-indigo-200/60 dark:border-indigo-800/40 bg-card p-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-1.5">
            শব্দ বক্স (Words in the Box):
          </p>
          <div className="flex flex-wrap gap-1.5">
            {validWords.map((w, i) => (
              <span
                key={i}
                className="px-2.5 py-0.5 rounded-lg bg-slate-50 dark:bg-white/[0.04] text-xs font-semibold text-foreground border border-slate-200/80 dark:border-white/[0.08]"
              >
                {w}
              </span>
            ))}
          </div>
        </div>
      )}

      {text?.trim() && (
        <div className="leading-relaxed text-sm text-foreground whitespace-pre-wrap">
          {parts.map((part, index) => {
            if (/^\([a-zA-Z]\)\s*_{2,}$/.test(part) || /^_{2,}$/.test(part)) {
              return (
                <span
                  key={index}
                  className="inline-flex items-center px-1.5 py-0.5 mx-0.5 rounded font-mono font-bold text-xs text-indigo-700 dark:text-indigo-300 bg-indigo-500/10 border border-indigo-500/20"
                >
                  {part}
                </span>
              )
            }
            if (/^\([a-zA-Z\s/]+\)$/.test(part)) {
              return (
                <span
                  key={index}
                  className="inline-block px-1.5 py-0.5 mx-0.5 rounded font-bold font-mono text-xs bg-amber-500/10 text-amber-900 dark:text-amber-300 border border-amber-500/20"
                >
                  {part}
                </span>
              )
            }
            return <span key={index}>{part}</span>
          })}
        </div>
      )}

      {validAnswers.length > 0 && (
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

export function RightFormOfVerbWordsSection({
  words,
  onChange,
  disabled = false,
}: {
  words: string[]
  onChange: (next: string[]) => void
  disabled?: boolean
}) {
  const [newWordInput, setNewWordInput] = useState("")

  const handleAddWord = () => {
    if (!newWordInput.trim()) return
    const split = newWordInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
    if (split.length > 0) {
      onChange([...words, ...split])
    }
    setNewWordInput("")
  }

  const handleRemoveWord = (idx: number) => {
    onChange(words.filter((_, i) => i !== idx))
  }

  return (
    <div className="space-y-3 rounded-xl border border-indigo-200/60 dark:border-indigo-800/30 bg-indigo-50/20 dark:bg-indigo-950/10 p-4">
      <div>
        <Label className="block text-xs font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
          শব্দ বক্স (Words in the Box — ঐচ্ছিক)
        </Label>
        <p className="text-[11px] text-muted-foreground mt-0.5">
          প্রশ্নে বক্সের ভেতরে ক্রিয়া শব্দ দেওয়া থাকলে সেগুলো যোগ করুন (কমা দিয়ে একাধিক শব্দ যোগ করা যাবে)।
        </p>
      </div>

      <div className="flex gap-2">
        <Input
          value={newWordInput}
          onChange={(e) => setNewWordInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault()
              handleAddWord()
            }
          }}
          disabled={disabled}
          placeholder="শব্দ লিখুন বা কমা দিয়ে একাধিক ক্রিয়া যোগ করুন (Enter চাপুন)..."
          className="flex-1 h-10 text-sm bg-background"
        />
        <Button
          type="button"
          onClick={handleAddWord}
          disabled={disabled || !newWordInput.trim()}
          className="h-10 px-4 text-xs font-bold gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>যোগ করুন</span>
        </Button>
      </div>

      {words.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          {words.map((word, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/40 text-xs font-semibold"
            >
              <span>{word}</span>
              <button
                type="button"
                disabled={disabled}
                onClick={() => handleRemoveWord(idx)}
                className="hover:text-rose-500 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

export function RightFormOfVerbAnswersSection({
  answers,
  onChange,
  contentValue,
  disabled = false,
}: {
  answers: string[]
  onChange: (next: string[]) => void
  contentValue: string
  disabled?: boolean
}) {
  const detectedCount = countRightFormOfVerbTargets(contentValue)

  const handleSyncToDetectedTargets = () => {
    if (detectedCount <= 0) return
    const next = Array.from({ length: detectedCount }, (_, idx) => answers[idx] ?? "")
    onChange(next)
  }

  const handleAnswerChange = (idx: number, val: string) => {
    onChange(answers.map((ans, i) => (i === idx ? val : ans)))
  }

  return (
    <div className="space-y-3 rounded-xl border border-emerald-200/60 dark:border-emerald-800/30 bg-emerald-50/20 dark:bg-emerald-950/10 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Label className="block text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            উত্তরসমূহ (Answers — ঐচ্ছিক)
          </Label>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            অনুচ্ছেদের ব্র্যাকেট বা শূন্যস্থানের ক্রম অনুযায়ী (a), (b), (c)... সঠিক ক্রিয়ার রূপ সংরক্ষণ করুন।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {detectedCount > 0 && answers.length !== detectedCount && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSyncToDetectedTargets}
              disabled={disabled}
              className="h-8 px-3 rounded-lg text-xs font-semibold gap-1.5 border-emerald-300 dark:border-emerald-700/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>শূন্যস্থান/ক্রিয়া অনুযায়ী ঘর ({detectedCount}টি)</span>
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onChange([...answers, ""])}
            disabled={disabled}
            className="h-8 px-3 rounded-lg text-xs font-semibold gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>উত্তর যোগ করুন</span>
          </Button>
        </div>
      </div>

      {answers.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {answers.map((ans, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <span className="inline-flex items-center justify-center min-w-9 h-9 px-2 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-xs font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                {getAnswerLabel(idx)}
              </span>
              <Input
                disabled={disabled}
                placeholder={`উত্তর ${getAnswerLabel(idx)}`}
                value={ans}
                onChange={(e) => handleAnswerChange(idx, e.target.value)}
                className="flex-1 h-9 text-sm bg-background"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={disabled}
                onClick={() => onChange(answers.filter((_, i) => i !== idx))}
                className="h-8 w-8 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 shrink-0 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground italic">
          এখনো কোনো উত্তর যোগ করা হয়নি। প্রয়োজনে &ldquo;উত্তর যোগ করুন&rdquo; বা &ldquo;শূন্যস্থান/ক্রিয়া অনুযায়ী ঘর&rdquo; বাটনে ক্লিক করুন।
        </p>
      )}
    </div>
  )
}
