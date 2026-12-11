"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { toast } from "@workspace/ui/components/sonner"
import {
  useImportRightFormOfVerbs,
  useAcademicClassesForSelection,
  useSubjectsForSelection,
  useChaptersForSelection,
} from "../services/use-right-form-of-verb"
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
  CheckCircle2Icon,
  Wand2Icon,
  AlertTriangleIcon,
  ChevronRightIcon,
  CodeIcon,
  FileCodeIcon,
  UploadIcon,
} from "lucide-react"

const sampleJsonTemplate = `[
  {
    "words": ["learn", "waste", "know", "utilize", "succeed"],
    "content": "Fill in the blanks with the correct form of verbs from the box:\\nAn ideal student always (a) ________ his lessons properly. He never (b) ________ his valuable time in idleness. He (c) ________ that time once gone is gone forever. So, he (d) ________ every moment in useful work. Thus he (e) ________ in life.",
    "answers": ["learns", "wastes", "knows", "utilizes", "succeeds"],
    "reference": ["Dhaka Board 2024", "Rajshahi Board 2023"],
    "difficulty": "MEDIUM",
    "popularityCount": 0
  },
  {
    "content": "An ideal student always (learn) his lessons properly. He never (waste) his valuable time.",
    "answers": ["learns", "wastes"],
    "reference": ["Cumilla Board 2023"],
    "difficulty": "EASY",
    "popularityCount": 0
  }
]`

// Smart JSON Syntax Repair Engine
export function repairJsonSyntax(raw: string): string {
  let cleaned = raw.trim()

  // 1. Strip markdown code fencing (```json ... ``` or ``` ...)
  cleaned = cleaned.replace(/^```(?:json)?\s*/gi, "").replace(/\s*```$/g, "").trim()

  // 2. Normalize smart quotes to standard quotes
  cleaned = cleaned
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")

  // 3. Strip single-line comments (// comment)
  cleaned = cleaned.replace(/^\s*\/\/.*$/gm, "")

  // 4. Remove trailing commas in objects & arrays (e.g. , ] -> ] and , } -> })
  cleaned = cleaned.replace(/,\s*([\]}])/g, "$1")

  // 5. Wrap single object in array if not already an array
  if (cleaned.startsWith("{") && cleaned.endsWith("}")) {
    cleaned = `[\n${cleaned}\n]`
  }

  return cleaned
}

// Line & Column Position Diagnostic Extractor
export function findJsonErrorPosition(raw: string, errMessage: string) {
  const lines = raw.split("\n")
  const posMatch = errMessage.match(/position\s+(\d+)/i)
  let charPos = -1
  if (posMatch && posMatch[1]) {
    charPos = parseInt(posMatch[1], 10)
  }

  // Try line number e.g. "at line 12 column 4" or "line 12"
  const lineMatch = errMessage.match(/line\s+(\d+)/i)
  const colMatch = errMessage.match(/column\s+(\d+)/i)

  let errorLine = lineMatch && lineMatch[1] ? parseInt(lineMatch[1], 10) : -1
  let errorCol = colMatch && colMatch[1] ? parseInt(colMatch[1], 10) : -1

  if (charPos >= 0 && errorLine === -1) {
    let count = 0
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      if (line === undefined) continue
      const lineLen = line.length + 1 // +1 for newline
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
    const line = lines[i]
    linesContext.push({
      num: i + 1,
      content: line || "",
      isError: i === targetLineIdx,
    })
  }

  return {
    line: errorLine,
    col: errorCol,
    linesContext,
  }
}

function RenderContentWithBracketHighlights({ text }: { text: string }) {
  if (!text) return null
  const parts = text.split(/(\([a-zA-Z\s\/]+\))/g)
  return (
    <span>
      {parts.map((part, index) => {
        if (/^\([a-zA-Z\s\/]+\)$/.test(part)) {
          return (
            <span
              key={index}
              className="inline-block px-1.5 py-0.5 mx-0.5 rounded font-bold font-mono text-xs bg-amber-500/10 text-amber-900 border border-amber-500/20"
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

interface EditableFieldProps {
  label?: string
  value: string
  placeholder?: string
  multiline?: boolean
  onSave: (newValue: string) => void
  className?: string
  textClassName?: string
  badge?: React.ReactNode
  renderFormatted?: boolean
}

function EditableField({
  label,
  value,
  placeholder = "Click to edit...",
  multiline = false,
  onSave,
  className = "",
  textClassName = "",
  badge,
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
          <span className=" text-xs font-bold uppercase tracking-wider text-outline flex items-center gap-1">
            {label}
          </span>
          {badge}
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
              className={cn(
                "w-full rounded-lg border-2 border-primary bg-white p-2.5 text-sm font-medium focus:outline-hidden",
                editValue && /[\u0980-\u09FF]/.test(editValue) && "font-solaiman"
              )}
            />
          ) : (
            <Input
              autoFocus
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              onBlur={handleBlur}
              onKeyDown={handleKeyDown}
              className={cn(
                "w-full rounded-lg border-2 border-primary bg-white px-3 py-2 text-sm font-medium focus:outline-hidden",
                editValue && /[\u0980-\u09FF]/.test(editValue) && "font-solaiman"
              )}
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
            !value && "italic text-outline-variant",
            textClassName
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <span
              className={cn(
                "flex-1 whitespace-pre-wrap font-medium text-foreground text-sm leading-relaxed",
                value && /[\u0980-\u09FF]/.test(value) && "font-solaiman"
              )}
            >
              {renderFormatted ? (
                <RenderContentWithBracketHighlights text={value || placeholder} />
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
              className="opacity-100 md:opacity-0 md:group-hover/edit:opacity-100 transition-opacity text-[10px] uppercase font-bold text-primary shrink-0 bg-indigo-600/80 hover:bg-primary/20 px-2 py-0.5 rounded-full select-none cursor-pointer border-0 outline-hidden animate-fade-in"
            >
              Edit
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

interface EditableRightFormOfVerbCardProps {
  index: number
  item: any
  onChange: (updated: any) => void
  onDelete: () => void
  onDuplicate: () => void
}

function EditableRightFormOfVerbCard({
  index,
  item,
  onChange,
  onDelete,
  onDuplicate,
}: EditableRightFormOfVerbCardProps) {
  const handleToggleDifficulty = () => {
    const difficulties = ["EASY", "MEDIUM", "HARD"]
    const nextIdx = (difficulties.indexOf(item.difficulty || "MEDIUM") + 1) % difficulties.length
    onChange({
      ...item,
      difficulty: difficulties[nextIdx],
    })
  }

  const handleSaveReferences = (val: string) => {
    const refs = val
      .split(",")
      .map((r) => r.trim())
      .filter(Boolean)
    onChange({
      ...item,
      reference: refs,
    })
  }

  const handleSaveWords = (val: string) => {
    const words = val
      .split(",")
      .map((w) => w.trim())
      .filter(Boolean)
    onChange({
      ...item,
      words,
    })
  }

  const handleSaveAnswers = (val: string) => {
    const answers = val
      .split(",")
      .map((a) => a.trim())
      .filter(Boolean)
    onChange({
      ...item,
      answers,
    })
  }

  const referenceString = Array.isArray(item.reference) ? item.reference.join(", ") : ""
  const wordsString = Array.isArray(item.words) ? item.words.join(", ") : ""
  const answersString = Array.isArray(item.answers) ? item.answers.join(", ") : ""

  return (
    <Card className="overflow-hidden rounded-xl border border-border/80 bg-white shadow-xs transition-shadow hover:shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 bg-muted/40/60 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex size-7 items-center justify-center rounded-lg bg-indigo-600 font-headline text-xs font-bold text-white">
            #{index + 1}
          </span>
          <span className="text-xs font-semibold uppercase tracking-wider text-outline">
            রাইট ফর্ম অব ভার্বস প্রিভিউ
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Difficulty Toggle */}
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

          {/* Duplicate & Delete Buttons */}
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
        {/* Words Box */}
        <EditableField
          label="Words in the Box (Comma-separated - Optional)"
          value={wordsString}
          placeholder="e.g. learn, waste, know, utilize, succeed"
          onSave={handleSaveWords}
        />

        {/* Content with Bracket Highlights */}
        <EditableField
          label="Question / Passage Content with (Bracketed Verbs)"
          value={item.content || item.name || ""}
          multiline
          renderFormatted
          placeholder="Enter passage text with (verbs) in brackets..."
          onSave={(newVal) => onChange({ ...item, content: newVal })}
        />

        {/* Answers */}
        <EditableField
          label="Answers (Comma-separated in blank/verb order - Optional)"
          value={answersString}
          placeholder="e.g. learns, wastes, knows, utilizes, succeeds"
          onSave={handleSaveAnswers}
        />

        {/* References & Popularity */}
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

export function ImportRightFormOfVerbView() {
  const router = useRouter()
  const importMutation = useImportRightFormOfVerbs()

  const [jsonText, setJsonText] = useState<string>("")
  const [selectedAcademicClassId, setSelectedAcademicClassId] = useState<string>("")
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("")
  const [selectedChapterId, setSelectedChapterId] = useState<string>("")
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
        validateAndParseJson(content, selectedAcademicClassId, selectedSubjectId, selectedChapterId)
      }
    }
    reader.readAsText(file)
  }

  const validateAndParseJson = (
    text: string,
    overrideClassId: string,
    overrideSubjectId: string,
    overrideChapterId: string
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
          toast.success("Auto-repaired JSON formatting (smart quotes / trailing commas)!")
        } catch {
          // Both failed
        }
      }

      if (!rawData) {
        const errMsg = err.message || "Invalid JSON syntax"
        setParseError(`Syntax Error: ${errMsg}`)
        const errLoc = findJsonErrorPosition(text, errMsg)
        setErrorContext(errLoc)
        return
      }
    }

    try {
      const itemsArray = Array.isArray(rawData) ? rawData : [rawData]

      if (itemsArray.length === 0) {
        setParseError("JSON array is empty.")
        return
      }

      const validated: any[] = []
      const errors: string[] = []

      itemsArray.forEach((item: any, idx: number) => {
        const itemNum = idx + 1
        const subjectId = item.subjectId || overrideSubjectId
        const chapterId = item.chapterId || overrideChapterId
        const contentText = item.content || item.name

        if (!contentText || typeof contentText !== "string" || !contentText.trim()) {
          errors.push(`Item #${itemNum}: Missing or invalid 'content' text.`)
        }
        if (!subjectId) {
          errors.push(`Item #${itemNum}: Missing 'subjectId'. Select default Subject or add to JSON.`)
        }

        const words = Array.isArray(item.words)
          ? item.words.map((w: any) => String(w).trim()).filter(Boolean)
          : typeof item.words === "string" && item.words.trim()
          ? item.words.split(",").map((w: string) => w.trim()).filter(Boolean)
          : []

        const answers = Array.isArray(item.answers)
          ? item.answers.map((a: any) => String(a).trim()).filter(Boolean)
          : typeof item.answers === "string" && item.answers.trim()
          ? item.answers.split(",").map((a: string) => a.trim()).filter(Boolean)
          : []

        validated.push({
          subjectId,
          chapterId: chapterId || null,
          content: String(contentText || "").trim(),
          words,
          answers,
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
      setParseError(
        `Validation Error: ${err.message || "Could not validate Right Form of Verbs items."}`
      )
    }
  }

  const handleAutoFixJson = () => {
    if (!jsonText.trim()) return
    const repaired = repairJsonSyntax(jsonText)
    setJsonText(repaired)
    validateAndParseJson(repaired, selectedAcademicClassId, selectedSubjectId, selectedChapterId)
    toast.success("Attempted JSON syntax repair & formatting!")
  }

  const syncParsedItemsToText = (newItems: any[]) => {
    setParsedItems(newItems)
    setParseError(null)
    setErrorContext(null)
    setJsonText(JSON.stringify(newItems, null, 2))
  }

  const handleJsonChange = (val: string) => {
    setJsonText(val)
    validateAndParseJson(val, selectedAcademicClassId, selectedSubjectId, selectedChapterId)
  }

  const handleAcademicClassChange = (val: string) => {
    const value = val === "all" ? "" : (val ?? "")
    setSelectedAcademicClassId(value)
    setSelectedSubjectId("")
    setSelectedChapterId("")
    if (jsonText) {
      validateAndParseJson(jsonText, value, "", "")
    }
  }

  const handleSubjectChange = (val: string | null) => {
    const value = val ?? ""
    setSelectedSubjectId(value)
    setSelectedChapterId("")
    if (jsonText) {
      validateAndParseJson(jsonText, selectedAcademicClassId, value, "")
    }
  }

  const handleChapterChange = (val: string | null) => {
    const value = val ?? ""
    setSelectedChapterId(value)
    if (jsonText) {
      validateAndParseJson(jsonText, selectedAcademicClassId, selectedSubjectId, value)
    }
  }

  const handleUpdateParsedItem = (idx: number, updated: any) => {
    const next = [...parsedItems]
    next[idx] = updated
    syncParsedItemsToText(next)
  }

  const handleDeleteParsedItem = (idx: number) => {
    const next = parsedItems.filter((_, i) => i !== idx)
    syncParsedItemsToText(next)
    toast.info(`Removed question #${idx + 1} from import list.`)
  }

  const handleDuplicateParsedItem = (idx: number) => {
    const itemToCopy = parsedItems[idx]
    if (!itemToCopy) return
    const next = [...parsedItems]
    next.splice(idx + 1, 0, {
      ...itemToCopy,
      content: `${itemToCopy.content} (Copy)`,
    })
    syncParsedItemsToText(next)
    toast.success(`Duplicated question #${idx + 1}.`)
  }

  const handleAddNewQuestionCard = () => {
    const newItem = {
      words: ["learn", "waste"],
      content: "Fill in the blanks with the correct form of verbs:\nAn ideal student always (a) ________ his lessons and never (b) ________ time.",
      answers: ["learns", "wastes"],
      difficulty: "MEDIUM",
      popularityCount: 0,
      reference: [],
    }
    const next = [...parsedItems, newItem]
    syncParsedItemsToText(next)
  }

  const handleCopyTemplate = () => {
    navigator.clipboard.writeText(sampleJsonTemplate)
    toast.success("Sample JSON template copied to clipboard!")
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
        content: item.content.trim(),
        words: Array.isArray(item.words) ? item.words.map((w: any) => String(w).trim()).filter(Boolean) : [],
        answers: Array.isArray(item.answers) ? item.answers.map((a: any) => String(a).trim()).filter(Boolean) : [],
        difficulty: item.difficulty as any,
        popularityCount: Number(item.popularityCount) || 0,
        reference: Array.isArray(item.reference) ? item.reference : [],
      }))

      const res = await importMutation.mutateAsync({ rightFormOfVerbs: payload })
      toast.success(`Successfully imported ${res.importedCount} Right Form of Verbs questions!`)
      setTimeout(() => {
        router.push("/right-form-of-verbs")
      }, 1000)
    } catch (err: any) {
      toast.error(err.message || "Failed to bulk import questions.")
    }
  }

  return (
    <div className="w-full max-w-5xl mx-auto pb-12">
      {/* Header Section */}
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end justify-between">
        <div>
          <nav className="mb-3 flex items-center space-x-2 text-muted-foreground">
            <Link
              href="/right-form-of-verbs"
              className=" text-xs hover:text-primary transition-colors cursor-pointer"
            >
              Right Form of Verbs
            </Link>
            <ChevronRightIcon className="size-3 text-muted-foreground/70" />
            <span className=" text-xs font-bold text-primary">JSON ইম্পোর্ট</span>
          </nav>
          <h2 className="mb-1.5 font-headline text-2xl sm:text-3xl font-extrabold text-primary">
            JSON থেকে রাইট ফর্ম অব ভার্বস ইম্পোর্ট
          </h2>
          <p className=" text-xs sm:text-sm text-muted-foreground leading-relaxed">
            প্রশ্ন ব্যাংকে ইম্পোর্ট করার আগে বাল্ক প্রশ্ন আপলোড করুন অথবা প্রতিটি কার্ড সম্পাদনা করুন।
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

      {/* Sample JSON Template Card */}
      {showSample && (
        <Card className="mb-8 overflow-hidden rounded-xl border border-primary/20 bg-indigo-600/10 p-4 sm:p-6 animate-fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
            <h4 className="font-headline text-base font-bold text-primary flex items-center gap-2">
              <FileCodeIcon className="size-5" />
              প্রত্যাশিত JSON কাঠামো
            </h4>
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={handleCopyTemplate}
              className="w-full sm:w-auto font-bold text-primary border-primary/30 hover:bg-indigo-600 cursor-pointer justify-center"
            >
              টেমপ্লেট কপি করুন
            </Button>
          </div>
          <pre className="whitespace-pre-wrap break-all sm:break-normal overflow-x-auto rounded-lg bg-card p-3 sm:p-4 font-mono text-xs text-foreground leading-relaxed border border-border/80/50">
            {sampleJsonTemplate}
          </pre>
        </Card>
      )}

      {/* Main Hierarchy & Input Section */}
      <Card className="rounded-2xl border border-border/80 bg-card shadow-xs">
        <CardHeader className="border-b border-border/60 p-6 bg-muted/40/30">
          <CardTitle className="font-headline text-lg font-semibold text-foreground">
            শ্রেণি, বিষয় ও অধ্যায় নির্বাচন
          </CardTitle>
          <p className=" text-xs text-muted-foreground mt-1">
            শ্রেণি ও বিষয় নির্বাচন করুন। অধ্যায় ঐচ্ছিক। নিচের নির্বাচন অনুযায়ী প্রশ্নগুলো যুক্ত হবে।
          </p>
        </CardHeader>
        <CardContent className="p-6 space-y-6">
          {/* Academic Class, Subject & Chapter dropdowns */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {/* Academic Class */}
            <div className="space-y-2">
              <Label className="block  text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Academic Class
              </Label>
              <Select
                value={selectedAcademicClassId || "all"}
                onValueChange={handleAcademicClassChange}
              >
                <SelectTrigger className="w-full rounded-lg border border-border/80 py-2.5 px-4  text-sm text-foreground transition-all bg-white focus:border-primary focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:outline-hidden h-10 cursor-pointer">
                  <SelectValue placeholder="Select Class (All Classes)..." />
                </SelectTrigger>
                <SelectContent className="bg-white text-neutral-900 border border-border/80">
                  <SelectItem value="all" className="text-neutral-900">All Classes</SelectItem>
                  {academicClasses.map((cls) => (
                    <SelectItem key={cls.id} value={cls.id} className="text-neutral-900">
                      {cls.nameEn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Default Subject */}
            <div className="space-y-2">
              <Label className="block  text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Default Subject
              </Label>
              <Select
                value={selectedSubjectId}
                onValueChange={handleSubjectChange}
              >
                <SelectTrigger className="w-full rounded-lg border border-border/80 py-2.5 px-4  text-sm text-foreground transition-all bg-white focus:border-primary focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:outline-hidden h-10 cursor-pointer">
                  <SelectValue placeholder="Select Default Subject..." />
                </SelectTrigger>
                <SelectContent className="bg-white text-neutral-900 border border-border/80">
                  {subjects.map((sub) => (
                    <SelectItem key={sub.id} value={sub.id} className="text-neutral-900">
                      {sub.nameEn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Default Chapter */}
            <div className="space-y-2">
              <Label className="block  text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Default Chapter (Optional)
              </Label>
              <Select
                disabled={!selectedSubjectId}
                value={selectedChapterId}
                onValueChange={handleChapterChange}
              >
                <SelectTrigger className="w-full rounded-lg border border-border/80 py-2.5 px-4  text-sm text-foreground transition-all bg-white focus:border-primary focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:outline-hidden h-10 cursor-pointer disabled:opacity-50">
                  <SelectValue
                    placeholder={
                      selectedSubjectId
                        ? "Select Default Chapter..."
                        : "Select Subject first"
                    }
                  />
                </SelectTrigger>
                <SelectContent className="bg-white text-neutral-900 border border-border/80">
                  <SelectItem value="" className="text-neutral-900">None / Optional</SelectItem>
                  {chapters.map((ch) => (
                    <SelectItem key={ch.id} value={ch.id} className="text-neutral-900">
                      {ch.nameEn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Helper Warning if Class & Subject are not selected */}
          {(!selectedAcademicClassId || !selectedSubjectId) && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-800 text-xs font-semibold">
              <AlertTriangleIcon className="size-4 text-amber-600 shrink-0" />
              <span>Please select a Default Class and Default Subject above to unlock JSON file upload and text input.</span>
            </div>
          )}

          {/* JSON File Uploader */}
          <div className="border-t border-border/60 pt-6">
            <Label className="block  text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2">
              Upload JSON File
            </Label>
            <input
              type="file"
              accept=".json,application/json"
              disabled={!selectedAcademicClassId || !selectedSubjectId}
              onChange={handleFileUpload}
              className="block w-full text-sm text-foreground file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-primary hover:file:text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed file:disabled:pointer-events-none"
            />
          </div>

          {/* Or Paste JSON Textarea */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="block  text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Or Paste JSON Content Below
              </Label>
              {jsonText.trim() && (
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={handleAutoFixJson}
                  className="text-xs font-bold text-primary border-primary/30 hover:bg-indigo-600 cursor-pointer"
                >
                  <Wand2Icon className="size-3.5 mr-1" />
                  ⚡ Auto-Fix & Format JSON
                </Button>
              )}
            </div>
            <Textarea
              rows={6}
              disabled={!selectedAcademicClassId || !selectedSubjectId}
              placeholder={
                !selectedAcademicClassId || !selectedSubjectId
                  ? "Select Class and Subject above first to enable JSON input..."
                  : "Paste JSON array here..."
              }
              value={jsonText}
              onChange={(e) => handleJsonChange(e.target.value)}
              className="w-full rounded-lg border border-border/80 bg-white p-3 font-mono text-xs text-foreground focus:ring-2 focus:ring-primary/20 disabled:bg-muted/40 disabled:opacity-60 disabled:cursor-not-allowed"
            />
          </div>

          {/* Validation Status / Diagnostics */}
          {parseError && (
            <div className="space-y-3 rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-destructive">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <AlertTriangleIcon className="size-5 text-destructive shrink-0" />
                  <p className="font-bold text-sm">JSON Parsing Diagnostic Error</p>
                </div>
                <Button
                  type="button"
                  size="xs"
                  onClick={handleAutoFixJson}
                  className="bg-destructive text-white hover:bg-destructive/90 font-bold text-xs cursor-pointer shadow-xs w-full sm:w-auto justify-center"
                >
                  <Wand2Icon className="size-3.5 mr-1" />
                  Auto-Fix JSON Syntax
                </Button>
              </div>

              <p className="font-mono text-xs leading-relaxed bg-white/80 p-2.5 rounded-lg border border-destructive/20 text-destructive">
                {parseError}
              </p>

              {/* Code Snippet Error Pointer */}
              {errorContext && errorContext.linesContext.length > 0 && (
                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-destructive/80">
                    Syntax Error Location (Line {errorContext.line}
                    {errorContext.col > 0 ? `, Column ${errorContext.col}` : ""}):
                  </p>
                  <div className="overflow-x-auto rounded-lg bg-gray-900 p-3 font-mono text-xs text-gray-200">
                    {errorContext.linesContext.map((l) => (
                      <div
                        key={l.num}
                        className={cn(
                          "flex items-center gap-3 px-2 py-0.5 rounded",
                          l.isError && "bg-red-900/80 text-white font-bold border-l-4 border-red-500"
                        )}
                      >
                        <span className="w-8 shrink-0 text-right text-gray-500 select-none">
                          {l.num}
                        </span>
                        <span className="whitespace-pre">{l.content}</span>
                        {l.isError && (
                          <span className="ml-auto text-[10px] uppercase tracking-wider bg-red-600 text-white px-1.5 py-0.5 rounded shrink-0">
                            Error Here
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {!parseError && parsedItems.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-emerald-800 text-sm">
              <div className="flex items-center gap-3">
                <CheckCircle2Icon className="size-5 text-emerald-600 shrink-0" />
                <div>
                  <p className="font-bold">JSON Parsed & Valid!</p>
                  <p className="text-xs">
                    {parsedItems.length} question(s) parsed successfully.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddNewQuestionCard}
                className="bg-white border-emerald-300 text-emerald-800 hover:bg-emerald-100 font-bold text-xs cursor-pointer shrink-0 w-full sm:w-auto justify-center"
              >
                <PlusIcon className="size-3.5 mr-1" />
                Add Question Card
              </Button>
            </div>
          )}

          {/* Parsed Items Card-based Preview */}
          {parsedItems.length > 0 && (
            <div className="border-t border-border/60 pt-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h4 className="font-headline text-base font-bold text-foreground flex items-center gap-2">
                    <CodeIcon className="size-4 text-primary shrink-0" />
                    Card Preview ({parsedItems.length} Questions)
                  </h4>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddNewQuestionCard}
                  className="font-bold text-xs text-primary border-primary/30 hover:bg-indigo-600 cursor-pointer w-full sm:w-auto justify-center"
                >
                  <PlusIcon className="size-3.5 mr-1" />
                  Add Question
                </Button>
              </div>

              {/* Grid of Right Form of Verbs Preview Cards */}
              <div className="space-y-6">
                {parsedItems.map((item, idx) => (
                  <EditableRightFormOfVerbCard
                    key={idx}
                    index={idx}
                    item={item}
                    onChange={(updated) => handleUpdateParsedItem(idx, updated)}
                    onDelete={() => handleDeleteParsedItem(idx)}
                    onDuplicate={() => handleDuplicateParsedItem(idx)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Submit Actions */}
          <div className="flex flex-col-reverse sm:flex-row gap-3 sm:items-center sm:justify-between border-t border-border/80 pt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/right-form-of-verbs")}
              className="w-full sm:w-auto rounded-lg border border-border px-6 py-2.5 text-sm font-bold text-primary hover:bg-muted/40 cursor-pointer h-auto justify-center"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={parsedItems.length === 0 || Boolean(parseError) || importMutation.isPending}
              onClick={handleImport}
              className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-8 py-2.5 text-sm font-bold text-white shadow-md hover:bg-primary hover:text-white disabled:opacity-50 cursor-pointer h-auto"
            >
              {importMutation.isPending ? (
                <Wand2Icon className="size-4 animate-spin shrink-0" />
              ) : (
                <UploadIcon className="size-4 shrink-0" />
              )}
              <span>
                {importMutation.isPending
                  ? "Importing..."
                  : `Import ${parsedItems.length} Questions`}
              </span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
