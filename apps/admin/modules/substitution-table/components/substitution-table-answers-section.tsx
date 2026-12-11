"use client"

import { Plus, Trash2, Wand2, CheckCircle2 } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Card, CardHeader, CardTitle, CardContent } from "@workspace/ui/components/card"

interface TableRow {
  a: string
  b: string
  c: string
}

function getAnswerLabel(index: number): string {
  if (index < 26) {
    return `(${String.fromCharCode(97 + index)})`
  }
  return `(${index + 1})`
}

export function SubstitutionTableAnswersSection({
  answers,
  onChange,
  rows,
  disabled = false,
}: {
  answers: string[]
  onChange: (next: string[]) => void
  rows: TableRow[]
  disabled?: boolean
}) {
  const hasFilledRows = rows.some((r) => r.a.trim() || r.b.trim() || r.c.trim())

  const handleGenerateFromRows = () => {
    const generated = rows
      .map((r) => {
        const joined = [r.a.trim(), r.b.trim(), r.c.trim()]
          .filter(Boolean)
          .join(" ")
          .replace(/^\([a-zA-Z0-9]+\)\s*/, "")
          .trim()
        return joined
      })
      .filter(Boolean)

    if (generated.length > 0) {
      onChange(generated)
    }
  }

  const handleAnswerChange = (index: number, value: string) => {
    onChange(answers.map((ans, i) => (i === index ? value : ans)))
  }

  const handleAddAnswer = () => {
    onChange([...answers, ""])
  }

  const handleRemoveAnswer = (index: number) => {
    onChange(answers.filter((_, i) => i !== index))
  }

  return (
    <Card className="border-emerald-200/70 dark:border-emerald-800/30">
      <CardHeader className="pb-4 border-b border-emerald-200/50 dark:border-emerald-800/30 bg-emerald-50/30 dark:bg-emerald-950/10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <div>
              <CardTitle className="text-base font-bold">
                উত্তরসমূহ / সঠিক বাক্যসমূহ (Answers — ঐচ্ছিক)
              </CardTitle>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                কলাম A, B ও C মিলিয়ে গঠিত পূর্ণাঙ্গ সঠিক বাক্যগুলো সংরক্ষণ করুন।
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasFilledRows && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleGenerateFromRows}
                disabled={disabled}
                className="h-8 gap-1.5 text-xs border-emerald-300 dark:border-emerald-700/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
              >
                <Wand2 className="h-3.5 w-3.5" />
                সারি থেকে তৈরি করুন
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddAnswer}
              disabled={disabled}
              className="h-8 gap-1.5 text-xs cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              বাক্য যোগ করুন
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        {answers.length > 0 ? (
          <div className="space-y-2.5">
            {answers.map((ans, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="inline-flex items-center justify-center min-w-9 h-9 px-2 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-xs font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                  {getAnswerLabel(idx)}
                </span>
                <Input
                  type="text"
                  disabled={disabled}
                  placeholder={`সঠিক বাক্য ${getAnswerLabel(idx)}`}
                  value={ans}
                  onChange={(e) => handleAnswerChange(idx, e.target.value)}
                  className="flex-1 text-xs sm:text-sm h-9"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={disabled}
                  onClick={() => handleRemoveAnswer(idx)}
                  className="h-8 w-8 text-muted-foreground hover:text-destructive shrink-0 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground italic">
            এখনো কোনো উত্তর যোগ করা হয়নি। &ldquo;বাক্য যোগ করুন&rdquo; অথবা &ldquo;সারি থেকে তৈরি করুন&rdquo; বাটনে ক্লিক করুন।
          </p>
        )}
      </CardContent>
    </Card>
  )
}
