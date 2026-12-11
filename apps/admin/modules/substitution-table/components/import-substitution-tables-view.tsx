"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { toast } from "@workspace/ui/components/sonner"
import {
  useImportSubstitutionTables,
  useAcademicClassesForSelection,
  useSubjectsForSelection,
} from "../services/use-substitution-tables"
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
  TableProperties,
} from "lucide-react"
import { SubstitutionTableGrid } from "./substitution-tables-table"

const sampleJsonTemplate = `[
  {
    "columnA": [
      "(a) Education",
      "(b) It",
      "(c) Nobody",
      "(d) An educated person",
      "(e) We"
    ],
    "columnB": [
      "is",
      "enables",
      "can prosper",
      "plays",
      "should take"
    ],
    "columnC": [
      "the backbone of a nation.",
      "a man to distinguish between right and wrong.",
      "in life without education.",
      "a vital role in developing the nation.",
      "proper steps to eradicate illiteracy."
    ],
    "answers": [
      "Education is the backbone of a nation.",
      "It enables a man to distinguish between right and wrong.",
      "Nobody can prosper in life without education.",
      "An educated person plays a vital role in developing the nation.",
      "We should take proper steps to eradicate illiteracy."
    ],
    "reference": ["Dhaka Board 2024", "Rajshahi Board 2023"],
    "difficulty": "MEDIUM",
    "popularityCount": 0
  }
]`

export function repairJsonSyntax(raw: string): string {
  let cleaned = raw.trim()

  // 1. Strip markdown code fencing
  cleaned = cleaned.replace(/^```(?:json)?\s*/gi, "").replace(/\s*```$/g, "").trim()

  // 2. Normalize quotes
  cleaned = cleaned
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")

  // 3. Strip single-line comments
  cleaned = cleaned.replace(/^\s*\/\/.*$/gm, "")

  // 4. Remove trailing commas
  cleaned = cleaned.replace(/,\s*([\]}])/g, "$1")

  // 5. Wrap single object in array
  if (cleaned.startsWith("{") && cleaned.endsWith("}")) {
    cleaned = `[\n${cleaned}\n]`
  }

  return cleaned
}

export function findJsonErrorPosition(raw: string, errMessage: string) {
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

interface EditableFieldProps {
  label?: string
  value: string
  placeholder?: string
  multiline?: boolean
  onSave: (newValue: string) => void
  className?: string
  textClassName?: string
  badge?: React.ReactNode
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
}: EditableFieldProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editValue, setEditValue] = useState(value || "")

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
              {value || placeholder}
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

interface EditableCardProps {
  index: number
  item: any
  onChange: (updated: any) => void
  onDelete: () => void
  onDuplicate: () => void
}

function EditableCard({
  index,
  item,
  onChange,
  onDelete,
  onDuplicate,
}: EditableCardProps) {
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

  const handleSaveColumn = (colKey: "columnA" | "columnB" | "columnC" | "answers", val: string) => {
    const rows = val
      .split("\n")
      .map((r) => r.trim())
      .filter(Boolean)
    onChange({
      ...item,
      [colKey]: rows,
    })
  }

  const referenceString = Array.isArray(item.reference) ? item.reference.join(", ") : ""
  const colAString = Array.isArray(item.columnA) ? item.columnA.join("\n") : ""
  const colBString = Array.isArray(item.columnB) ? item.columnB.join("\n") : ""
  const colCString = Array.isArray(item.columnC) ? item.columnC.join("\n") : ""
  const answersString = Array.isArray(item.answers) ? item.answers.join("\n") : ""

  return (
    <Card className="overflow-hidden rounded-xl border border-border/80 bg-white shadow-xs transition-shadow hover:shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 bg-muted/40/60 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex size-7 items-center justify-center rounded-lg bg-indigo-600 font-headline text-xs font-bold text-white">
            #{index + 1}
          </span>
          <span className="text-xs font-semibold uppercase tracking-wider text-outline flex items-center gap-1.5">
            <TableProperties className="size-4 text-primary" />
            টেবিল প্রিভিউ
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
        {/* Rendered Live Table Grid Preview */}
        <div>
          <span className=" text-xs font-bold uppercase tracking-wider text-outline block mb-1">
            Table Preview
          </span>
          <SubstitutionTableGrid
            columnA={Array.isArray(item.columnA) ? item.columnA : []}
            columnB={Array.isArray(item.columnB) ? item.columnB : []}
            columnC={Array.isArray(item.columnC) ? item.columnC : []}
          />
        </div>

        {/* 3 Column Editors */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-border/60">
          <EditableField
            label="Column A (One row per line)"
            value={colAString}
            multiline
            placeholder="(a) Clause 1&#10;(b) Clause 2..."
            onSave={(val) => handleSaveColumn("columnA", val)}
          />
          <EditableField
            label="Column B (One row per line)"
            value={colBString}
            multiline
            placeholder="Verb 1&#10;Verb 2..."
            onSave={(val) => handleSaveColumn("columnB", val)}
          />
          <EditableField
            label="Column C (One row per line)"
            value={colCString}
            multiline
            placeholder="Extension 1&#10;Extension 2..."
            onSave={(val) => handleSaveColumn("columnC", val)}
          />
        </div>

        {/* Answers */}
        <div className="border-t border-border/60 pt-3">
          <EditableField
            label="Answers (One matched sentence per line - Optional)"
            value={answersString}
            multiline
            placeholder={"Education is the backbone of a nation.\nIt enables a man to distinguish between right and wrong."}
            onSave={(val) => handleSaveColumn("answers", val)}
          />
        </div>

        {/* References & Popularity */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-border/60 pt-3">
          <EditableField
            label="References (Comma-separated)"
            value={referenceString}
            placeholder="e.g. Dhaka Board 2024, Rajshahi Board..."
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

export function ImportSubstitutionTablesView() {
  const router = useRouter()
  const importMutation = useImportSubstitutionTables()

  const [jsonText, setJsonText] = useState<string>("")
  const [selectedAcademicClassId, setSelectedAcademicClassId] = useState<string>("")
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("")
  const [showSample, setShowSample] = useState<boolean>(false)
  const [parsedItems, setParsedItems] = useState<any[]>([])
  const [parseError, setParseError] = useState<string | null>(null)
  const [errorContext, setErrorContext] = useState<ReturnType<typeof findJsonErrorPosition>>(null)

  const { data: academicClasses = [] } = useAcademicClassesForSelection()
  const { data: subjects = [] } = useSubjectsForSelection(
    selectedAcademicClassId ? { academicClassId: selectedAcademicClassId } : undefined
  )

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      const content = event.target?.result as string
      if (content) {
        setJsonText(content)
        validateAndParseJson(content, selectedAcademicClassId, selectedSubjectId)
      }
    }
    reader.readAsText(file)
  }

  const validateAndParseJson = (
    text: string,
    overrideClassId: string,
    overrideSubjectId: string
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

        const colA = Array.isArray(item.columnA)
          ? item.columnA
          : typeof item.columnA === "string"
          ? item.columnA.split("\n").map((s: string) => s.trim()).filter(Boolean)
          : []

        const colB = Array.isArray(item.columnB)
          ? item.columnB
          : typeof item.columnB === "string"
          ? item.columnB.split("\n").map((s: string) => s.trim()).filter(Boolean)
          : []

        const colC = Array.isArray(item.columnC)
          ? item.columnC
          : typeof item.columnC === "string"
          ? item.columnC.split("\n").map((s: string) => s.trim()).filter(Boolean)
          : []

        const answers = Array.isArray(item.answers)
          ? item.answers.map((s: any) => String(s).trim()).filter(Boolean)
          : typeof item.answers === "string"
          ? item.answers.split("\n").map((s: string) => s.trim()).filter(Boolean)
          : []

        if (colA.length === 0 || colB.length === 0 || colC.length === 0) {
          errors.push(`Item #${itemNum}: Missing columnA, columnB, or columnC row items.`)
        }
        if (!subjectId) {
          errors.push(`Item #${itemNum}: Missing 'subjectId'. Select default Subject or add to JSON.`)
        }

        validated.push({
          subjectId,
          columnA: colA,
          columnB: colB,
          columnC: colC,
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
        `Validation Error: ${err.message || "Could not validate items."}`
      )
    }
  }

  const handleAutoFixJson = () => {
    if (!jsonText.trim()) return
    const repaired = repairJsonSyntax(jsonText)
    setJsonText(repaired)
    validateAndParseJson(repaired, selectedAcademicClassId, selectedSubjectId)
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
    validateAndParseJson(val, selectedAcademicClassId, selectedSubjectId)
  }

  const handleAcademicClassChange = (val: string) => {
    const value = val === "all" ? "" : (val ?? "")
    setSelectedAcademicClassId(value)
    setSelectedSubjectId("")
    if (jsonText) {
      validateAndParseJson(jsonText, value, "")
    }
  }

  const handleSubjectChange = (val: string | null) => {
    const value = val ?? ""
    setSelectedSubjectId(value)
    if (jsonText) {
      validateAndParseJson(jsonText, selectedAcademicClassId, value)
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
    toast.info(`Removed table #${idx + 1} from import list.`)
  }

  const handleDuplicateParsedItem = (idx: number) => {
    const itemToCopy = parsedItems[idx]
    if (!itemToCopy) return
    const next = [...parsedItems]
    next.splice(idx + 1, 0, {
      ...itemToCopy,
    })
    syncParsedItemsToText(next)
    toast.success(`Duplicated table #${idx + 1}.`)
  }

  const handleAddNewQuestionCard = () => {
    const newItem = {
      columnA: ["(a) Education", "(b) It", "(c) Nobody", "(d) An educated person", "(e) We"],
      columnB: ["is", "enables", "can prosper", "plays", "should take"],
      columnC: [
        "the backbone of a nation.",
        "a man to distinguish between right and wrong.",
        "in life without education.",
        "a vital role in developing the nation.",
        "proper steps to eradicate illiteracy.",
      ],
      answers: [
        "Education is the backbone of a nation.",
        "It enables a man to distinguish between right and wrong.",
        "Nobody can prosper in life without education.",
        "An educated person plays a vital role in developing the nation.",
        "We should take proper steps to eradicate illiteracy.",
      ],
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
        columnA: Array.isArray(item.columnA) ? item.columnA : [],
        columnB: Array.isArray(item.columnB) ? item.columnB : [],
        columnC: Array.isArray(item.columnC) ? item.columnC : [],
        answers: Array.isArray(item.answers) ? item.answers.map((s: any) => String(s).trim()).filter(Boolean) : [],
        difficulty: item.difficulty as any,
        popularityCount: Number(item.popularityCount) || 0,
        reference: Array.isArray(item.reference) ? item.reference : [],
      }))

      const res = await importMutation.mutateAsync({ items: payload })
      toast.success(`Successfully imported ${res.importedCount} substitution tables!`)
      setTimeout(() => {
        router.push("/substitution-tables")
      }, 1000)
    } catch (err: any) {
      toast.error(err.message || "Failed to bulk import substitution tables.")
    }
  }

  return (
    <div className="w-full max-w-5xl mx-auto pb-12">
      {/* Header Section */}
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end justify-between">
        <div>
          <nav className="mb-3 flex items-center space-x-2 text-muted-foreground">
            <Link
              href="/substitution-tables"
              className=" text-xs hover:text-primary transition-colors cursor-pointer"
            >
              Substitution Tables
            </Link>
            <ChevronRightIcon className="size-3 text-muted-foreground/70" />
            <span className=" text-xs font-bold text-primary">JSON ইম্পোর্ট</span>
          </nav>
          <h2 className="mb-1.5 font-headline text-2xl sm:text-3xl font-extrabold text-primary">
            JSON থেকে সাবস্টিটিউশন টেবিল ইম্পোর্ট
          </h2>
          <p className=" text-xs sm:text-sm text-muted-foreground leading-relaxed">
            ইম্পোর্ট করার আগে ৩-কলামের সাবস্টিটিউশন টেবিল বাল্ক আপলোড বা সম্পাদনা করুন।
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
            শ্রেণি ও বিষয় নির্বাচন (ডিফল্ট নির্ধারণ)
          </CardTitle>
          <p className=" text-xs text-muted-foreground mt-1">
            শ্রেণি ও বিষয় নির্বাচন করুন। টেবিলগুলোতে নিচের নির্বাচিত বিষয় যুক্ত হবে।
          </p>
        </CardHeader>
        <CardContent className="p-6 space-y-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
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
          </div>

          {/* JSON Textarea / File Upload */}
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
                  onClick={handleAutoFixJson}
                  className="text-xs font-bold text-primary border-primary/30 hover:bg-indigo-600 cursor-pointer"
                >
                  <Wand2Icon className="size-3.5 mr-1" />
                  Auto-Fix Syntax
                </Button>
                <label className="cursor-pointer">
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    asChild
                    className="text-xs font-bold border-border/80 cursor-pointer"
                  >
                    <span>
                      <UploadIcon className="size-3.5 mr-1" />
                      Upload File
                    </span>
                  </Button>
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <Textarea
              rows={8}
              value={jsonText}
              onChange={(e) => handleJsonChange(e.target.value)}
              placeholder="Paste JSON array containing columnA, columnB, columnC here..."
              className="font-mono text-xs leading-relaxed bg-card/50 border-border/80 focus:border-primary"
            />

            {/* Error Diagnostics Context */}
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
                        <span className="inline-block w-8 text-outline select-none">
                          {l.num}:
                        </span>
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

      {/* Visual Item Cards Preview & Edit */}
      {parsedItems.length > 0 && !parseError && (
        <div className="mt-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-headline text-lg font-bold text-foreground">
                Parsed Substitution Tables ({parsedItems.length})
              </h3>
              <p className="text-xs text-muted-foreground">
                Preview or double-click to edit any card before importing.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddNewQuestionCard}
              className="text-xs font-bold text-primary border-primary/30 hover:bg-indigo-600 cursor-pointer"
            >
              <PlusIcon className="size-3.5 mr-1" />
              Add Another Card
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {parsedItems.map((item, idx) => (
              <EditableCard
                key={idx}
                index={idx}
                item={item}
                onChange={(updated) => handleUpdateParsedItem(idx, updated)}
                onDelete={() => handleDeleteParsedItem(idx)}
                onDuplicate={() => handleDuplicateParsedItem(idx)}
              />
            ))}
          </div>

          {/* Action Footer */}
          <div className="flex items-center justify-end gap-3 pt-6 border-t border-border/80">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/substitution-tables")}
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
                : `Import ${parsedItems.length} Table(s)`}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
