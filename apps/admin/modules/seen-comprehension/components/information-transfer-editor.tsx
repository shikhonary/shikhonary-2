"use client"

import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Plus, Trash2, Columns3, Rows3, Wand2, CheckCircle2 } from "lucide-react"

export interface InformationTransferTableData {
  headers: string[]
  rows: string[][]
}

export const DEFAULT_INFO_TRANSFER_TABLE: InformationTransferTableData = {
  headers: ["Who/What", "Events", "Where/Place", "When/Time"],
  rows: [
    ["", "", "(i) ............", ""],
    ["", "", "", "(ii) ............"],
    ["", "(iii) ............", "", ""],
    ["", "", "", "(iv) ............"],
    ["", "(v) ............", "", ""],
  ],
}

export function parseInformationTransferTable(raw: any): InformationTransferTableData {
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw || "{}") : raw
    if (
      parsed &&
      typeof parsed === "object" &&
      !Array.isArray(parsed) &&
      Array.isArray(parsed.headers) &&
      Array.isArray(parsed.rows)
    ) {
      const headers = parsed.headers.map((h: any) => String(h ?? ""))
      const colCount = Math.max(headers.length, 1)
      const rows = parsed.rows.map((r: any) => {
        const arr = Array.isArray(r) ? r.map((c: any) => String(c ?? "")) : []
        while (arr.length < colCount) arr.push("")
        return arr.slice(0, colCount)
      })
      return { headers, rows }
    }
  } catch {
    // Fallback to default
  }
  return {
    headers: [...DEFAULT_INFO_TRANSFER_TABLE.headers],
    rows: DEFAULT_INFO_TRANSFER_TABLE.rows.map((r) => [...r]),
  }
}

export function serializeInformationTransferTable(data: InformationTransferTableData): string {
  return JSON.stringify(data)
}

const ROMAN_LABELS = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"]

export function getItemAnswerLabel(index: number, useRoman = false): string {
  if (useRoman && index < ROMAN_LABELS.length) {
    return `(${ROMAN_LABELS[index]})`
  }
  if (index < 26) {
    return `(${String.fromCharCode(97 + index)})`
  }
  return `(${index + 1})`
}

export function countBlanksInTable(data: InformationTransferTableData): number {
  let count = 0
  const blankRegex = /\([ivx]+\)|\([a-zA-Z]\)|\.{3,}|_{2,}/g
  for (const row of data.rows) {
    for (const cell of row) {
      const matches = cell.match(blankRegex)
      if (matches && matches.length > 0) {
        count += 1
      }
    }
  }
  return count
}

export function countBlanksInText(text?: string): number {
  if (!text?.trim()) return 0
  const matches = text.match(/\([a-zA-Z]\)\s*_{2,}|_{2,}/g)
  return matches ? matches.length : 0
}

export function InformationTransferPreview({
  tableData,
  answers,
}: {
  tableData: InformationTransferTableData
  answers?: string[]
}) {
  const validAnswers = (answers || []).map((a) => a.trim()).filter(Boolean)

  if (!tableData.headers.length && !tableData.rows.length) return null

  return (
    <div className="space-y-2.5">
      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-muted/60">
              {tableData.headers.map((header, hIdx) => (
                <th
                  key={hIdx}
                  className="border border-border px-3 py-2 text-left font-bold text-foreground"
                >
                  {header || `Column ${hIdx + 1}`}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tableData.rows.map((row, rIdx) => (
              <tr key={rIdx} className="hover:bg-muted/20">
                {tableData.headers.map((_, cIdx) => (
                  <td
                    key={cIdx}
                    className="border border-border px-3 py-2 text-foreground/90 align-top"
                  >
                    {row[cIdx] || ""}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {validAnswers.length > 0 && (
        <div className="rounded-lg border border-emerald-200/70 dark:border-emerald-800/40 bg-emerald-50/40 dark:bg-emerald-950/20 p-2.5">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>উত্তরসমূহ (Answers):</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {validAnswers.map((ans, aIdx) => (
              <span
                key={aIdx}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-card text-xs font-semibold text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/50"
              >
                <span className="font-bold">{getItemAnswerLabel(aIdx, true)}</span>
                <span>{ans}</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export function InformationTransferEditor({
  value,
  onChange,
  disabled = false,
}: {
  value: string
  onChange: (nextJson: string) => void
  disabled?: boolean
}) {
  const tableData = parseInformationTransferTable(value)

  const emit = (next: InformationTransferTableData) => {
    onChange(serializeInformationTransferTable(next))
  }

  const handleHeaderChange = (colIdx: number, text: string) => {
    const headers = tableData.headers.map((h, i) => (i === colIdx ? text : h))
    emit({ ...tableData, headers })
  }

  const handleCellChange = (rowIdx: number, colIdx: number, text: string) => {
    const rows = tableData.rows.map((r, ri) =>
      ri === rowIdx ? r.map((c, ci) => (ci === colIdx ? text : c)) : r
    )
    emit({ ...tableData, rows })
  }

  const handleAddColumn = () => {
    const headers = [...tableData.headers, `Column ${tableData.headers.length + 1}`]
    const rows = tableData.rows.map((r) => [...r, ""])
    emit({ headers, rows })
  }

  const handleRemoveColumn = (colIdx: number) => {
    if (tableData.headers.length <= 1) return
    const headers = tableData.headers.filter((_, i) => i !== colIdx)
    const rows = tableData.rows.map((r) => r.filter((_, i) => i !== colIdx))
    emit({ headers, rows })
  }

  const handleAddRow = () => {
    const newRow = Array.from({ length: tableData.headers.length }, () => "")
    emit({ ...tableData, rows: [...tableData.rows, newRow] })
  }

  const handleRemoveRow = (rowIdx: number) => {
    if (tableData.rows.length <= 1) return
    const rows = tableData.rows.filter((_, i) => i !== rowIdx)
    emit({ ...tableData, rows })
  }

  return (
    <div className="space-y-3 rounded-xl border border-indigo-200/70 dark:border-indigo-800/40 bg-indigo-50/20 dark:bg-indigo-950/10 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Label className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
            Information Transfer Table Builder ({tableData.headers.length} কলাম × {tableData.rows.length} সারি)
          </Label>
          <p className="text-[11px] text-muted-foreground">
            কলাম হেডার ও প্রতিটি ঘরের তথ্য লিখুন। শূন্যস্থানের জন্য (i) ............ ব্যবহার করুন।
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={handleAddColumn}
            className="h-7 px-2.5 text-xs gap-1 cursor-pointer"
          >
            <Columns3 className="w-3.5 h-3.5" />
            <span>কলাম +</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={handleAddRow}
            className="h-7 px-2.5 text-xs gap-1 cursor-pointer"
          >
            <Rows3 className="w-3.5 h-3.5" />
            <span>সারি +</span>
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-muted/60">
              <th className="border border-border px-2 py-1.5 w-8 text-center text-muted-foreground">
                #
              </th>
              {tableData.headers.map((header, cIdx) => (
                <th key={cIdx} className="border border-border p-1.5 min-w-[140px]">
                  <div className="flex items-center gap-1">
                    <Input
                      disabled={disabled}
                      value={header}
                      onChange={(e) => handleHeaderChange(cIdx, e.target.value)}
                      placeholder={`Header ${cIdx + 1}`}
                      className="h-8 text-xs font-bold bg-background"
                    />
                    {tableData.headers.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={disabled}
                        onClick={() => handleRemoveColumn(cIdx)}
                        className="h-7 w-7 text-rose-500 hover:bg-rose-50 shrink-0 cursor-pointer"
                        title="কলাম মুছুন"
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    )}
                  </div>
                </th>
              ))}
              <th className="border border-border px-1.5 py-1.5 w-9" />
            </tr>
          </thead>
          <tbody>
            {tableData.rows.map((row, rIdx) => (
              <tr key={rIdx}>
                <td className="border border-border px-2 py-1.5 text-center font-mono text-muted-foreground">
                  {rIdx + 1}
                </td>
                {tableData.headers.map((_, cIdx) => (
                  <td key={cIdx} className="border border-border p-1.5">
                    <Input
                      disabled={disabled}
                      value={row[cIdx] ?? ""}
                      onChange={(e) => handleCellChange(rIdx, cIdx, e.target.value)}
                      placeholder="..."
                      className="h-8 text-xs bg-background"
                    />
                  </td>
                ))}
                <td className="border border-border p-1 text-center">
                  {tableData.rows.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={disabled}
                      onClick={() => handleRemoveRow(rIdx)}
                      className="h-7 w-7 text-rose-500 hover:bg-rose-50 cursor-pointer"
                      title="সারি মুছুন"
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function SubQuestionAnswersEditor({
  answers,
  onChange,
  detectedCount = 0,
  useRoman = false,
  disabled = false,
}: {
  answers: string[]
  onChange: (next: string[]) => void
  detectedCount?: number
  useRoman?: boolean
  disabled?: boolean
}) {
  const handleSync = () => {
    if (detectedCount <= 0) return
    onChange(Array.from({ length: detectedCount }, (_, idx) => answers[idx] ?? ""))
  }

  return (
    <div className="space-y-2.5 rounded-xl border border-emerald-200/70 dark:border-emerald-800/40 bg-emerald-50/20 dark:bg-emerald-950/10 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
          উত্তরসমূহ (Ordered Answers — {useRoman ? "(i), (ii), (iii)..." : "(a), (b), (c)..."})
        </Label>
        <div className="flex items-center gap-1.5">
          {detectedCount > 0 && answers.length !== detectedCount && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled}
              onClick={handleSync}
              className="h-7 px-2.5 text-xs gap-1 border-emerald-300 text-emerald-700 dark:text-emerald-300 cursor-pointer"
            >
              <Wand2 className="w-3 h-3" />
              <span>শূন্যস্থান অনুযায়ী ({detectedCount}টি)</span>
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => onChange([...answers, ""])}
            className="h-7 px-2.5 text-xs gap-1 cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>উত্তর +</span>
          </Button>
        </div>
      </div>

      {answers.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {answers.map((ans, idx) => (
            <div key={idx} className="flex items-center gap-1.5">
              <span className="inline-flex items-center justify-center min-w-8 h-8 px-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-xs font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                {getItemAnswerLabel(idx, useRoman)}
              </span>
              <Input
                disabled={disabled}
                value={ans}
                onChange={(e) =>
                  onChange(answers.map((a, i) => (i === idx ? e.target.value : a)))
                }
                placeholder={`উত্তর ${getItemAnswerLabel(idx, useRoman)}`}
                className="h-8 text-xs bg-background"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={disabled}
                onClick={() => onChange(answers.filter((_, i) => i !== idx))}
                className="h-7 w-7 text-rose-500 hover:bg-rose-50 shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[11px] text-muted-foreground italic">
          এখনো কোনো উত্তর যোগ করা হয়নি।
        </p>
      )}
    </div>
  )
}
