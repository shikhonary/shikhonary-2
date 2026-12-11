"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { toast } from "@workspace/ui/components/sonner"
import {
  useImportAppropriatePrepositions,
  useAcademicClassesForSelection,
  useSubjectsForSelection,
  useChaptersForSelection,
} from "../services/use-appropriate-preposition"
import { Card, CardHeader, CardTitle, CardContent } from "@workspace/ui/components/card"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"
import { Label } from "@workspace/ui/components/label"
import { Badge } from "@workspace/ui/components/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { cn } from "@workspace/ui/lib/utils"
import {
  PlusIcon,
  Trash2Icon,
  CopyIcon,
  Wand2Icon,
  AlertTriangleIcon,
  ChevronRightIcon,
  CodeIcon,
  FileCodeIcon,
  UploadIcon,
} from "lucide-react"
import { APPROPRIATE_PREPOSITION_SOURCE_OPTIONS, DEFAULT_SOURCE } from "../constants"
import { RenderAppropriatePrepositionHighlights } from "./appropriate-preposition-form-parts"

const sampleJsonTemplate = `[
  {
    "content": "A good student is never indifferent (a) ___ his studies. He always adheres (b) ___ his studies. He does not learn things (c) ___ rote. He does not hunt (d) ___ traditional guide books. Moreover, he has great thirst (e) ___ knowledge.",
    "answers": ["to", "to", "by", "for", "for"],
    "reference": ["Dhaka Board 2024"],
    "source": "গাইড বুক",
    "difficulty": "MEDIUM",
    "popularityCount": 0
  },
  {
    "options": [
      "(a) He is fond ___ reading books.",
      "(b) She is proud ___ her success.",
      "(c) We should abstain ___ smoking."
    ],
    "answers": ["of", "of", "from"],
    "reference": ["Rajshahi Board 2023"],
    "source": "মডেল টেস্ট",
    "difficulty": "EASY",
    "popularityCount": 0
  }
]`

function repairJsonSyntax(raw: string): string {
  let cleaned = raw.trim()
  cleaned = cleaned.replace(/^```(?:json)?\s*/gi, "").replace(/\s*```$/g, "").trim()
  cleaned = cleaned.replace(/[“”]/g, '"').replace(/[‘’]/g, "'")
  cleaned = cleaned.replace(/^\s*\/\/.*$/gm, "")
  cleaned = cleaned.replace(/,\s*([\]}])/g, "$1")
  if (cleaned.startsWith("{") && cleaned.endsWith("}")) {
    cleaned = `[\n${cleaned}\n]`
  }
  return cleaned
}

function findJsonErrorPosition(raw: string, errMessage: string) {
  const lines = raw.split("\n")
  const posMatch = errMessage.match(/position\s+(\d+)/i)
  let charPos = -1
  if (posMatch && posMatch[1]) {
    charPos = parseInt(posMatch[1], 10)
  }

  const lineMatch = errMessage.match(/line\s+(\d+)/i)
  const colMatch = errMessage.match(/column\s+(\d+)/i)

  let errorLine = lineMatch && lineMatch[1] ? parseInt(lineMatch[1], 10) : -1
  let errorCol = colMatch && colMatch[1] ? parseInt(colMatch[1], 10) : -1

  if (charPos >= 0 && errorLine === -1) {
    let count = 0
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      if (line === undefined) continue
      const lineLen = line.length + 1
      if (count + lineLen >= charPos) {
        errorLine = i + 1
        errorCol = charPos - count + 1
        break
      }
      count += lineLen
    }
  }

  if (errorLine === -1) return null

  const targetLineIdx = Math.max(0, errorLine - 1)
  const startIdx = Math.max(0, targetLineIdx - 2)
  const endIdx = Math.min(lines.length - 1, targetLineIdx + 2)

  const linesContext = []
  for (let i = startIdx; i <= endIdx; i++) {
    linesContext.push({
      num: i + 1,
      content: lines[i] || "",
      isError: i === targetLineIdx,
    })
  }

  return { line: errorLine, col: errorCol, linesContext }
}

interface EditableFieldProps {
  label?: string
  value: string
  placeholder?: string
  multiline?: boolean
  onSave: (newValue: string) => void
  className?: string
  renderFormatted?: boolean
}

function EditableField({
  label,
  value,
  placeholder = "Click to edit...",
  multiline = false,
  onSave,
  className = "",
  renderFormatted = false,
}: EditableFieldProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editValue, setEditValue] = useState(value || "")

  useEffect(() => {
    setEditValue(value || "")
  }, [value])

  const handleBlur = () => {
    setIsEditing(false)
    if (editValue.trim() !== (value || "")) {
      onSave(editValue.trim())
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (!multiline || e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      handleBlur()
    } else if (e.key === "Escape") {
      setEditValue(value || "")
      setIsEditing(false)
    }
  }

  return (
    <div className={cn("group relative transition-colors", className)}>
      {label && (
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs font-bold uppercase tracking-wider text-outline">
            {label}
          </span>
        </div>
      )}
      {isEditing ? (
        <div className="space-y-1.5">
          {multiline ? (
            <Textarea
              autoFocus
              rows={4}
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              onBlur={handleBlur}
              onKeyDown={handleKeyDown}
              className="w-full rounded-lg border-2 border-primary bg-white p-2.5 text-sm font-medium focus:outline-hidden"
            />
          ) : (
            <Input
              autoFocus
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              onBlur={handleBlur}
              onKeyDown={handleKeyDown}
              className="w-full rounded-lg border-2 border-primary bg-white px-3 py-2 text-sm font-medium focus:outline-hidden"
            />
          )}
          <div className="flex items-center justify-between text-[11px] text-muted-foreground px-1">
            <span>Press Enter (or Ctrl+Enter) to save, Esc to cancel</span>
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault()
                handleBlur()
              }}
              className="text-xs font-semibold text-primary hover:underline cursor-pointer"
            >
              Save
            </button>
          </div>
        </div>
      ) : (
        <div
          onDoubleClick={() => setIsEditing(true)}
          title="Double click to edit"
          className={cn(
            "group/edit min-h-9 cursor-pointer rounded-lg border border-transparent bg-card/50 p-2.5 transition-all hover:border-primary/40 hover:bg-primary/5 hover:shadow-xs",
            !value && "italic text-outline-variant"
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="flex-1 whitespace-pre-wrap font-medium text-foreground text-sm leading-relaxed">
              {renderFormatted && value ? (
                <RenderAppropriatePrepositionHighlights text={value} />
              ) : (
                value || placeholder
              )}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setIsEditing(true)
              }}
              className="opacity-100 md:opacity-0 md:group-hover/edit:opacity-100 transition-opacity text-[10px] uppercase font-bold text-white shrink-0 bg-indigo-600/80 hover:bg-primary px-2 py-0.5 rounded-full select-none cursor-pointer"
            >
              Edit
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function EditableAppropriatePrepositionCard({
  index,
  item,
  onChange,
  onDelete,
  onDuplicate,
}: {
  index: number
  item: any
  onChange: (updated: any) => void
  onDelete: () => void
  onDuplicate: () => void
}) {
  const handleToggleDifficulty = () => {
    const difficulties = ["EASY", "MEDIUM", "HARD"]
    const nextIdx = (difficulties.indexOf(item.difficulty || "MEDIUM") + 1) % difficulties.length
    onChange({ ...item, difficulty: difficulties[nextIdx] })
  }

  const handleSaveReferences = (val: string) => {
    const refs = val.split(",").map((r) => r.trim()).filter(Boolean)
    onChange({ ...item, reference: refs })
  }

  const handleSaveOptions = (val: string) => {
    const opts = val.split("\n").map((s) => s.trim()).filter(Boolean)
    onChange({ ...item, options: opts })
  }

  const handleSaveAnswers = (val: string) => {
    const ans = val.split(",").map((a) => a.trim()).filter(Boolean)
    onChange({ ...item, answers: ans })
  }

  const referenceString = Array.isArray(item.reference) ? item.reference.join(", ") : ""
  const optionsString = Array.isArray(item.options) ? item.options.join("\n") : ""
  const answersString = Array.isArray(item.answers) ? item.answers.join(", ") : ""

  return (
    <Card className="overflow-hidden rounded-xl border border-border/80 bg-white shadow-xs transition-shadow hover:shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 bg-muted/40/60 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex size-7 items-center justify-center rounded-lg bg-indigo-600 font-headline text-xs font-bold text-white">
            #{index + 1}
          </span>
          <span className="text-xs font-semibold uppercase tracking-wider text-outline">
            অ্যাপ্রোপ্রিয়েট প্রিপজিশন প্রিভিউ
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={handleToggleDifficulty} className="cursor-pointer">
            <Badge
              variant="outline"
              className={cn(
                "px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider",
                item.difficulty === "EASY" && "border-emerald-500 text-emerald-700 bg-emerald-50",
                item.difficulty === "MEDIUM" && "border-amber-500 text-amber-700 bg-amber-50",
                item.difficulty === "HARD" && "border-red-500 text-red-700 bg-red-50"
              )}
            >
              {item.difficulty || "MEDIUM"}
            </Badge>
          </button>

          <div className="flex items-center gap-1 ml-2 border-l border-border/80 pl-2">
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={onDuplicate}
              title="Duplicate Item"
              className="text-muted-foreground hover:bg-muted cursor-pointer"
            >
              <CopyIcon className="size-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={onDelete}
              title="Delete Item from import"
              className="text-destructive hover:bg-destructive/10 cursor-pointer"
            >
              <Trash2Icon className="size-4" />
            </Button>
          </div>
        </div>
      </div>

      <div className="p-5 space-y-4">
        <EditableField
          label="Passage Content (Optional if options provided)"
          value={item.content || ""}
          multiline
          renderFormatted
          placeholder="Enter passage with (a) ___ blanks..."
          onSave={(newVal) => onChange({ ...item, content: newVal || null })}
        />

        <div className="border-t border-border/60 pt-3">
          <EditableField
            label={`Sentence Options (${item.options?.length || 0} sentence(s) - One per line, Optional)`}
            value={optionsString}
            multiline
            renderFormatted
            placeholder="(a) He is fond ___ reading books."
            onSave={handleSaveOptions}
          />
        </div>

        <div className="border-t border-border/60 pt-3">
          <EditableField
            label="Answers (Comma-separated in order - Optional)"
            value={answersString}
            placeholder="e.g. to, to, by, for, for"
            onSave={handleSaveAnswers}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-border/60 pt-3">
          <EditableField
            label="References (Comma-separated)"
            value={referenceString}
            placeholder="e.g. Dhaka Board 2024, Rajshahi Board 2023..."
            onSave={handleSaveReferences}
          />
          <EditableField
            label="Popularity Count"
            value={item.popularityCount !== undefined ? String(item.popularityCount) : "0"}
            placeholder="e.g. 0..."
            onSave={(newVal) =>
              onChange({
                ...item,
                popularityCount: newVal && !isNaN(Number(newVal)) ? Number(newVal) : 0,
              })
            }
          />
        </div>
      </div>
    </Card>
  )
}

export function ImportAppropriatePrepositionView() {
  const router = useRouter()
  const importMutation = useImportAppropriatePrepositions()

  const [jsonText, setJsonText] = useState<string>("")
  const [selectedAcademicClassId, setSelectedAcademicClassId] = useState<string>("")
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("")
  const [selectedChapterId, setSelectedChapterId] = useState<string>("")
  const [selectedSource, setSelectedSource] = useState<string>(DEFAULT_SOURCE)
  const [showSample, setShowSample] = useState<boolean>(false)
  const [parsedItems, setParsedItems] = useState<any[]>([])
  const [parseError, setParseError] = useState<string | null>(null)
  const [errorContext, setErrorContext] = useState<ReturnType<typeof findJsonErrorPosition>>(null)

  const { data: academicClasses = [] } = useAcademicClassesForSelection()
  const { data: subjects = [] } = useSubjectsForSelection(
    selectedAcademicClassId ? { academicClassId: selectedAcademicClassId } : undefined
  )
  const { data: chapters = [] } = useChaptersForSelection(
    selectedSubjectId ? { subjectId: selectedSubjectId } : undefined
  )

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      const content = event.target?.result as string
      if (content) {
        setJsonText(content)
        validateAndParseJson(
          content,
          selectedAcademicClassId,
          selectedSubjectId,
          selectedChapterId,
          selectedSource
        )
      }
    }
    reader.readAsText(file)
  }

  const validateAndParseJson = (
    text: string,
    overrideClassId: string,
    overrideSubjectId: string,
    overrideChapterId: string,
    overrideSource?: string
  ) => {
    setParseError(null)
    setErrorContext(null)
    setParsedItems([])

    if (!text.trim()) return

    let textToParse = text
    let rawData: any = null

    try {
      rawData = JSON.parse(textToParse)
    } catch (err: any) {
      const repaired = repairJsonSyntax(text)
      if (repaired && repaired !== text) {
        try {
          rawData = JSON.parse(repaired)
          textToParse = repaired
          setJsonText(repaired)
          toast.success("Auto-repaired JSON syntax!")
        } catch {
          // Ignore
        }
      }

      if (!rawData) {
        const errMsg = err.message || "Invalid JSON syntax"
        setParseError(`Syntax Error: ${errMsg}`)
        setErrorContext(findJsonErrorPosition(text, errMsg))
        return
      }
    }

    try {
      const itemsArray = Array.isArray(rawData) ? rawData : [rawData]
      if (itemsArray.length === 0) {
        setParseError("JSON array is empty.")
        return
      }

      const currentDefaultSource = overrideSource || selectedSource || DEFAULT_SOURCE
      const validated: any[] = []
      const errors: string[] = []

      itemsArray.forEach((item: any, idx: number) => {
        const itemNum = idx + 1
        const subjectId = item.subjectId || overrideSubjectId
        const chapterId = item.chapterId || overrideChapterId
        const rawContent = item.content !== undefined && item.content !== null ? String(item.content).trim() : ""

        const optionsArray = Array.isArray(item.options)
          ? item.options.map((o: any) => String(o).trim()).filter(Boolean)
          : typeof item.options === "string" && item.options.trim()
          ? item.options.split("\n").map((s: string) => s.trim()).filter(Boolean)
          : []

        const answersArray = Array.isArray(item.answers)
          ? item.answers.map((a: any) => String(a).trim()).filter(Boolean)
          : typeof item.answers === "string" && item.answers.trim()
          ? item.answers.split(",").map((s: string) => s.trim()).filter(Boolean)
          : []

        if (!rawContent && optionsArray.length === 0) {
          errors.push(`Item #${itemNum}: Must provide either 'content' or at least one sentence in 'options'.`)
        }
        if (!subjectId) {
          errors.push(`Item #${itemNum}: Missing 'subjectId'. Select default Subject or add to JSON.`)
        }

        validated.push({
          subjectId,
          chapterId: chapterId || null,
          content: rawContent || null,
          options: optionsArray,
          answers: answersArray,
          difficulty: item.difficulty || "MEDIUM",
          popularityCount:
            item.popularityCount !== undefined && item.popularityCount !== null
              ? Number(item.popularityCount)
              : 0,
          reference: Array.isArray(item.reference)
            ? item.reference
            : typeof item.reference === "string" && item.reference.trim()
            ? [item.reference.trim()]
            : [],
          source: item.source ? String(item.source).trim() : currentDefaultSource,
        })
      })

      if (errors.length > 0) {
        setParseError(
          errors.slice(0, 5).join(" | ") +
            (errors.length > 5 ? ` (+${errors.length - 5} more errors)` : "")
        )
      }

      setParsedItems(validated)
    } catch (err: any) {
      setParseError(`Validation Error: ${err.message || "Could not validate Appropriate Preposition items."}`)
    }
  }

  const syncParsedItemsToText = (newItems: any[]) => {
    setParsedItems(newItems)
    setParseError(null)
    setErrorContext(null)
    setJsonText(JSON.stringify(newItems, null, 2))
  }

  const handleImport = async () => {
    if (parsedItems.length === 0 || parseError) {
      toast.error("Please fix JSON errors before importing.")
      return
    }

    try {
      const payload = parsedItems.map((item) => ({
        subjectId: selectedSubjectId,
        chapterId: selectedChapterId || null,
        content: item.content?.trim() || null,
        options: Array.isArray(item.options) ? item.options : [],
        answers: Array.isArray(item.answers) ? item.answers : [],
        difficulty: item.difficulty as any,
        popularityCount: Number(item.popularityCount) || 0,
        reference: Array.isArray(item.reference) ? item.reference : [],
        source: item.source ? String(item.source).trim() : selectedSource || DEFAULT_SOURCE,
      }))

      const res = await importMutation.mutateAsync({ items: payload })
      toast.success(`Successfully imported ${res.importedCount} Appropriate Preposition items!`)
      setTimeout(() => {
        router.push("/appropriate-prepositions")
      }, 1000)
    } catch (err: any) {
      toast.error(err.message || "Failed to bulk import Appropriate Preposition items.")
    }
  }

  return (
    <div className="w-full max-w-5xl mx-auto pb-12">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end justify-between">
        <div>
          <nav className="mb-3 flex items-center space-x-2 text-muted-foreground">
            <Link
              href="/appropriate-prepositions"
              className="text-xs hover:text-primary transition-colors cursor-pointer"
            >
              Appropriate Preposition
            </Link>
            <ChevronRightIcon className="size-3 text-muted-foreground/70" />
            <span className="text-xs font-bold text-primary">JSON ইম্পোর্ট</span>
          </nav>
          <h2 className="mb-1.5 font-headline text-2xl sm:text-3xl font-extrabold text-primary">
            JSON থেকে অ্যাপ্রোপ্রিয়েট প্রিপজিশন ইম্পোর্ট
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            প্রশ্ন ব্যাংকে ইম্পোর্ট করার আগে বাল্ক অ্যাপ্রোপ্রিয়েট প্রিপজিশন প্রশ্ন আপলোড করুন অথবা প্রতিটি কার্ড সম্পাদনা করুন।
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => setShowSample(!showSample)}
          className="w-full md:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-semibold text-primary hover:bg-muted/40 cursor-pointer h-auto"
        >
          <CodeIcon className="size-4" />
          <span>{showSample ? "নমুনা লুকান" : "নমুনা JSON দেখুন"}</span>
        </Button>
      </div>

      {showSample && (
        <Card className="mb-8 overflow-hidden rounded-xl border border-primary/20 bg-indigo-600/10 p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
            <h4 className="font-headline text-base font-bold text-primary flex items-center gap-2">
              <FileCodeIcon className="size-5" />
              প্রত্যাশিত JSON কাঠামো
            </h4>
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={() => {
                navigator.clipboard.writeText(sampleJsonTemplate)
                toast.success("Sample JSON template copied!")
              }}
              className="w-full sm:w-auto font-bold text-primary border-primary/30 cursor-pointer justify-center"
            >
              টেমপ্লেট কপি করুন
            </Button>
          </div>
          <pre className="whitespace-pre-wrap break-all sm:break-normal overflow-x-auto rounded-lg bg-card p-3 sm:p-4 font-mono text-xs text-foreground leading-relaxed border border-border/80">
            {sampleJsonTemplate}
          </pre>
        </Card>
      )}

      <Card className="rounded-2xl border border-border/80 bg-card shadow-xs">
        <CardHeader className="border-b border-border/60 p-6 bg-muted/40/30">
          <CardTitle className="font-headline text-lg font-semibold text-foreground">
            Class, Subject, Chapter &amp; Source Hierarchy
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <Label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Academic Class
              </Label>
              <Select
                value={selectedAcademicClassId || "all"}
                onValueChange={(val) => {
                  const value = val === "all" ? "" : (val ?? "")
                  setSelectedAcademicClassId(value)
                  setSelectedSubjectId("")
                  setSelectedChapterId("")
                  if (jsonText) validateAndParseJson(jsonText, value, "", "", selectedSource)
                }}
              >
                <SelectTrigger className="w-full h-10 bg-white">
                  <SelectValue placeholder="Select Class..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Classes</SelectItem>
                  {academicClasses.map((cls) => (
                    <SelectItem key={cls.id} value={cls.id}>
                      {cls.nameBn || cls.nameEn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Default Subject
              </Label>
              <Select
                value={selectedSubjectId}
                onValueChange={(val) => {
                  const value = val ?? ""
                  setSelectedSubjectId(value)
                  setSelectedChapterId("")
                  if (jsonText) {
                    validateAndParseJson(jsonText, selectedAcademicClassId, value, "", selectedSource)
                  }
                }}
              >
                <SelectTrigger className="w-full h-10 bg-white">
                  <SelectValue placeholder="Select Subject..." />
                </SelectTrigger>
                <SelectContent>
                  {subjects.map((sub) => (
                    <SelectItem key={sub.id} value={sub.id}>
                      {sub.nameBn || sub.nameEn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Default Chapter (Optional)
              </Label>
              <Select
                disabled={!selectedSubjectId}
                value={selectedChapterId}
                onValueChange={(val) => {
                  const value = val ?? ""
                  setSelectedChapterId(value)
                  if (jsonText) {
                    validateAndParseJson(
                      jsonText,
                      selectedAcademicClassId,
                      selectedSubjectId,
                      value,
                      selectedSource
                    )
                  }
                }}
              >
                <SelectTrigger className="w-full h-10 bg-white">
                  <SelectValue placeholder={selectedSubjectId ? "Select Chapter..." : "Select Subject first"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">None / Optional</SelectItem>
                  {chapters.map((ch) => (
                    <SelectItem key={ch.id} value={ch.id}>
                      {ch.nameBn || ch.nameEn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Source (উৎস)
              </Label>
              <Select
                value={selectedSource}
                onValueChange={(val) => {
                  const nextSource = val ?? DEFAULT_SOURCE
                  setSelectedSource(nextSource)
                  if (parsedItems.length > 0) {
                    syncParsedItemsToText(
                      parsedItems.map((item) => ({ ...item, source: item.source || nextSource }))
                    )
                  }
                }}
              >
                <SelectTrigger className="w-full h-10 bg-white">
                  <SelectValue placeholder="Select Source..." />
                </SelectTrigger>
                <SelectContent>
                  {APPROPRIATE_PREPOSITION_SOURCE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-border/60">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <Label className="font-headline text-sm font-bold text-foreground">
                Paste JSON Array or Upload File
              </Label>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => {
                    if (!jsonText.trim()) return
                    const repaired = repairJsonSyntax(jsonText)
                    setJsonText(repaired)
                    validateAndParseJson(
                      repaired,
                      selectedAcademicClassId,
                      selectedSubjectId,
                      selectedChapterId,
                      selectedSource
                    )
                    toast.success("Attempted JSON syntax repair!")
                  }}
                  className="text-xs font-bold text-primary border-primary/30 cursor-pointer"
                >
                  <Wand2Icon className="size-3.5 mr-1" />
                  Auto-Fix Syntax
                </Button>
                <label className="cursor-pointer">
                  <Button type="button" variant="outline" size="xs" asChild className="text-xs font-bold">
                    <span>
                      <UploadIcon className="size-3.5 mr-1" />
                      Upload File
                    </span>
                  </Button>
                  <input type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>
            </div>

            <Textarea
              rows={8}
              value={jsonText}
              onChange={(e) => {
                const val = e.target.value
                setJsonText(val)
                validateAndParseJson(
                  val,
                  selectedAcademicClassId,
                  selectedSubjectId,
                  selectedChapterId,
                  selectedSource
                )
              }}
              placeholder="Paste JSON array containing content/options and answers here..."
              className="font-mono text-xs leading-relaxed bg-card/50 border-border/80"
            />

            {parseError && (
              <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 space-y-2">
                <div className="flex items-center gap-2 text-destructive font-bold text-xs">
                  <AlertTriangleIcon className="size-4 shrink-0" />
                  <span>{parseError}</span>
                </div>
                {errorContext && errorContext.linesContext && (
                  <div className="rounded-lg bg-card p-3 font-mono text-xs border border-destructive/20 overflow-x-auto">
                    {errorContext.linesContext.map((l) => (
                      <div
                        key={l.num}
                        className={cn(
                          "py-0.5 px-2 rounded",
                          l.isError && "bg-destructive/10 text-destructive font-bold"
                        )}
                      >
                        <span className="inline-block w-8 text-outline select-none">{l.num}:</span>
                        <span>{l.content}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {parsedItems.length > 0 && !parseError && (
        <div className="mt-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-headline text-lg font-bold text-foreground">
                Parsed Questions ({parsedItems.length})
              </h3>
              <p className="text-xs text-muted-foreground">
                Preview or double-click to edit any card before importing.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const newItem = {
                  content: "A good student is never indifferent (a) ___ his studies.",
                  options: [],
                  answers: ["to"],
                  difficulty: "MEDIUM",
                  popularityCount: 0,
                  reference: [],
                  source: selectedSource || DEFAULT_SOURCE,
                }
                syncParsedItemsToText([...parsedItems, newItem])
              }}
              className="text-xs font-bold text-primary border-primary/30 cursor-pointer"
            >
              <PlusIcon className="size-3.5 mr-1" />
              Add Another Card
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {parsedItems.map((item, idx) => (
              <EditableAppropriatePrepositionCard
                key={idx}
                index={idx}
                item={item}
                onChange={(updated) => {
                  const next = [...parsedItems]
                  next[idx] = updated
                  syncParsedItemsToText(next)
                }}
                onDelete={() => {
                  syncParsedItemsToText(parsedItems.filter((_, i) => i !== idx))
                  toast.info(`Removed question #${idx + 1} from import list.`)
                }}
                onDuplicate={() => {
                  const itemToCopy = parsedItems[idx]
                  if (!itemToCopy) return
                  const next = [...parsedItems]
                  next.splice(idx + 1, 0, { ...itemToCopy })
                  syncParsedItemsToText(next)
                  toast.success(`Duplicated question #${idx + 1}.`)
                }}
              />
            ))}
          </div>

          <div className="flex items-center justify-end gap-3 pt-6 border-t border-border/80">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/appropriate-prepositions")}
              className="rounded-xl border-border/80 px-6 py-2.5 text-sm font-bold cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={importMutation.isPending || parsedItems.length === 0 || !selectedSubjectId}
              onClick={handleImport}
              className="rounded-xl bg-primary text-white hover:bg-primary/90 px-6 py-2.5 text-sm font-bold shadow-sm cursor-pointer disabled:opacity-50"
            >
              {importMutation.isPending
                ? "Importing..."
                : `Import ${parsedItems.length} Question(s)`}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
