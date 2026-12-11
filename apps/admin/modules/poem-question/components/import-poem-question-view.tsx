"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { toast } from "@workspace/ui/components/sonner"
import {
  useImportPoemQuestions,
  useAcademicClassesForSelection,
  useSubjectsForSelection,
  useChaptersForSelection,
} from "../services/use-poem-question"
import { Card, CardHeader, CardTitle, CardContent } from "@workspace/ui/components/card"
import { Button } from "@workspace/ui/components/button"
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
import { QUESTION_DIFFICULTY } from "@workspace/utils"
import { POEM_QUESTION_SOURCE_OPTIONS, DEFAULT_SOURCE } from "../constants"
import { PageHeader } from "@/components/shared/page-header"
import {
  ArrowLeft,
  Copy,
  Wand2,
  AlertTriangle,
  Upload,
  Trash2,
  Loader2,
  FileCode,
} from "lucide-react"

const sampleJsonTemplate = `[
  {
    "question": "What does the poet mean by 'And miles to go before I sleep'?",
    "answer": "It symbolizes the poet's responsibilities and duties in life that he must fulfill before his death.",
    "reference": ["Dhaka Board 2024"],
    "difficulty": "MEDIUM",
    "popularityCount": 0
  },
  {
    "question": "Why does the poet stop by the woods on a snowy evening?",
    "reference": ["Rajshahi Board 2023"],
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

interface ParsedPoemItem {
  question: string
  answer?: string | null
  reference?: string[]
  source?: string | null
  session?: string | null
  difficulty?: "EASY" | "MEDIUM" | "HARD"
  popularityCount?: number
  isActive?: boolean
}

export function ImportPoemQuestionView() {
  const router = useRouter()
  const importMutation = useImportPoemQuestions()

  const [selectedClassId, setSelectedClassId] = useState("")
  const [selectedSubjectId, setSelectedSubjectId] = useState("")
  const [selectedChapterId, setSelectedChapterId] = useState("")
  const [defaultSource, setDefaultSource] = useState(DEFAULT_SOURCE)
  const [rawJson, setRawJson] = useState("")
  const [parsedItems, setParsedItems] = useState<ParsedPoemItem[]>([])
  const [parseError, setParseError] = useState<string | null>(null)

  const { data: academicClasses = [] } = useAcademicClassesForSelection()
  const { data: subjects = [] } = useSubjectsForSelection(
    selectedClassId ? { academicClassId: selectedClassId } : undefined
  )
  const { data: chapters = [] } = useChaptersForSelection(
    selectedSubjectId ? { subjectId: selectedSubjectId } : undefined
  )

  useEffect(() => {
    if (!rawJson.trim()) {
      setParsedItems([])
      setParseError(null)
      return
    }

    try {
      const parsed = JSON.parse(rawJson)
      const list = Array.isArray(parsed) ? parsed : [parsed]
      const valid: ParsedPoemItem[] = []

      for (let i = 0; i < list.length; i++) {
        const entry = list[i]
        if (!entry || typeof entry !== "object") {
          throw new Error(`আইটেম #${i + 1} সঠিক JSON অবজেক্ট নয়।`)
        }
        const q = String(entry.question || "").trim()
        if (!q) {
          throw new Error(`আইটেম #${i + 1}-এ "question" ফিল্ড আবশ্যক।`)
        }
        const rawDiff = String(entry.difficulty || "MEDIUM").toUpperCase()
        const difficulty: "EASY" | "MEDIUM" | "HARD" =
          rawDiff === "EASY" || rawDiff === "HARD" ? rawDiff : "MEDIUM"

        valid.push({
          question: q,
          answer: entry.answer ? String(entry.answer).trim() : null,
          reference: Array.isArray(entry.reference)
            ? entry.reference.map((r: unknown) => String(r).trim()).filter(Boolean)
            : [],
          source: entry.source ? String(entry.source).trim() : defaultSource,
          session: entry.session ? String(entry.session).trim() : null,
          difficulty,
          popularityCount: Number(entry.popularityCount) || 0,
          isActive: entry.isActive !== undefined ? Boolean(entry.isActive) : true,
        })
      }

      setParsedItems(valid)
      setParseError(null)
    } catch (err: unknown) {
      setParsedItems([])
      setParseError(err instanceof Error ? err.message : "JSON পার্স করতে সমস্যা হয়েছে।")
    }
  }, [rawJson, defaultSource])

  const handleAutoRepair = () => {
    if (!rawJson.trim()) return
    const repaired = repairJsonSyntax(rawJson)
    setRawJson(repaired)
    toast.success("JSON ফরম্যাট স্বয়ংক্রিয়ভাবে ঠিক করা হয়েছে।")
  }

  const handleLoadSample = () => {
    setRawJson(sampleJsonTemplate)
  }

  const handleCopySample = () => {
    navigator.clipboard.writeText(sampleJsonTemplate)
    toast.success("স্যাম্পল JSON কপি করা হয়েছে।")
  }

  const handleRemoveItem = (idx: number) => {
    const next = parsedItems.filter((_, i) => i !== idx)
    setRawJson(next.length > 0 ? JSON.stringify(next, null, 2) : "")
  }

  const handleImport = async () => {
    if (!selectedSubjectId) {
      toast.error("অনুগ্রহ করে বিষয় নির্বাচন করুন।")
      return
    }
    if (parsedItems.length === 0) {
      toast.error("ইমপোর্ট করার মতো কোনো সঠিক প্রশ্ন পাওয়া যায়নি।")
      return
    }

    try {
      const payload = parsedItems.map((item) => ({
        subjectId: selectedSubjectId,
        chapterId: selectedChapterId && selectedChapterId !== "none" ? selectedChapterId : null,
        question: item.question,
        answer: item.answer || null,
        reference: item.reference || [],
        source: item.source || defaultSource,
        session: item.session || null,
        difficulty:
          item.difficulty === "EASY"
            ? QUESTION_DIFFICULTY.EASY
            : item.difficulty === "HARD"
              ? QUESTION_DIFFICULTY.HARD
              : QUESTION_DIFFICULTY.MEDIUM,
        popularityCount: item.popularityCount || 0,
        isActive: item.isActive ?? true,
      }))

      const res = await importMutation.mutateAsync({ items: payload })
      toast.success(`${res.importedCount} টি কবিতার প্রশ্ন সফলভাবে ইমপোর্ট করা হয়েছে।`)
      router.push("/poem-questions")
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "ইমপোর্ট করতে সমস্যা হয়েছে।")
    }
  }

  return (
    <div className="space-y-6 pb-10">
      <PageHeader
        title="JSON থেকে কবিতার প্রশ্ন ইমপোর্ট করুন"
        description="একাধিক Poem Question একসাথে ইমপোর্ট করুন।"
        action={{
          label: "তালিকায় ফিরুন",
          href: "/poem-questions",
          icon: ArrowLeft,
        }}
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">ডিফল্ট একাডেমিক নির্বাচন</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-2">
            <Label>শ্রেণি *</Label>
            <Select
              value={selectedClassId}
              onValueChange={(val) => {
                setSelectedClassId(val)
                setSelectedSubjectId("")
                setSelectedChapterId("")
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="শ্রেণি নির্বাচন করুন" />
              </SelectTrigger>
              <SelectContent>
                {academicClasses.map((cls) => (
                  <SelectItem key={cls.id} value={cls.id}>
                    {cls.nameBn || cls.nameEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>বিষয় *</Label>
            <Select
              value={selectedSubjectId}
              disabled={!selectedClassId}
              onValueChange={(val) => {
                setSelectedSubjectId(val)
                setSelectedChapterId("")
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="বিষয় নির্বাচন করুন" />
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
            <Label>অধ্যায় (ঐচ্ছিক)</Label>
            <Select
              value={selectedChapterId || "none"}
              disabled={!selectedSubjectId}
              onValueChange={(val) => setSelectedChapterId(val === "none" ? "" : val)}
            >
              <SelectTrigger>
                <SelectValue placeholder="কোনো অধ্যায় নেই" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">কোনো অধ্যায় নেই</SelectItem>
                {chapters.map((ch) => (
                  <SelectItem key={ch.id} value={ch.id}>
                    {ch.nameBn || ch.nameEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>ডিফল্ট উৎস</Label>
            <Select value={defaultSource} onValueChange={setDefaultSource}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {POEM_QUESTION_SOURCE_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base flex items-center gap-2">
              <FileCode className="h-4 w-4 text-primary" />
              JSON ডেটা পেস্ট করুন
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={handleLoadSample}>
                স্যাম্পল লোড
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={handleCopySample}>
                <Copy className="h-3.5 w-3.5 mr-1" />
                কপি
              </Button>
              <Button type="button" variant="secondary" size="sm" onClick={handleAutoRepair}>
                <Wand2 className="h-3.5 w-3.5 mr-1" />
                ঠিক করুন
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <Textarea
              rows={16}
              className="font-mono text-xs"
              placeholder='[{"question": "...", "answer": "..."}]'
              value={rawJson}
              onChange={(e) => setRawJson(e.target.value)}
            />
            {parseError && (
              <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 flex items-start gap-2 text-xs text-destructive">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{parseError}</span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">
              প্রিভিউ ({parsedItems.length} টি প্রশ্ন)
            </CardTitle>
            <Button
              type="button"
              size="sm"
              className="gap-1.5"
              disabled={
                importMutation.isPending || parsedItems.length === 0 || !selectedSubjectId
              }
              onClick={handleImport}
            >
              {importMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              ইমপোর্ট করুন ({parsedItems.length})
            </Button>
          </CardHeader>
          <CardContent>
            {parsedItems.length === 0 ? (
              <div className="py-12 text-center text-sm text-muted-foreground">
                বাম পাশে সঠিক JSON পেস্ট করলে এখানে প্রিভিউ দেখাবে।
              </div>
            ) : (
              <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                {parsedItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border p-3 space-y-1.5 bg-muted/20 relative"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="outline" className="text-[10px]">
                        #{idx + 1}
                      </Badge>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-destructive"
                        onClick={() => handleRemoveItem(idx)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                    <p className="text-sm font-medium whitespace-pre-line">{item.question}</p>
                    {item.answer && (
                      <p className="text-xs text-muted-foreground whitespace-pre-line">
                        উত্তর: {item.answer}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
