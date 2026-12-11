"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, Copy, Upload, Wand2, AlertCircle, CheckCircle2 } from "lucide-react"
import { toast } from "@workspace/ui/components/sonner"
import { COMPREHENSION_ITEM_TYPES, type ComprehensionItemType } from "@workspace/utils"
import { Button } from "@workspace/ui/components/button"
import { Label } from "@workspace/ui/components/label"
import { Textarea } from "@workspace/ui/components/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import {
  useImportUnseenComprehensions,
  useAcademicClassesForSelection,
  useSubjectsForSelection,
  useChaptersForSelection,
} from "../services/use-unseen-comprehension"

const sampleJsonTemplate = `[
  {
    "title": "Begum Khaleda Zia",
    "instruction": "Read the following passage carefully and answer questions 4 & 5.",
    "passage": "Begum Khaleda Zia was one of the most influential political leaders in the history of Bangladesh. She was born into a Bengali Muslim family in 1946 in Jalpaiguri and moved to East Bengal, present-day Bangladesh, in 1950.",
    "reference": ["Model Test 2026"],
    "source": "গাইড বুক",
    "session": "2026",
    "difficulty": "MEDIUM",
    "questions": [
      {
        "groupNumber": 1,
        "groupTitle": "Complete the table below with the information from the passage.",
        "type": "INFORMATION_TRANSFER",
        "question": "Complete the table below with the information from the passage.",
        "options": {
          "headers": ["Who/What", "Events", "Where/Place", "When/Time"],
          "rows": [
            ["Begum Khaleda Zia", "was born", "(i) ............", "15 August 1946"],
            ["She", "entered politics", "Bangladesh", "(ii) ............"],
            ["She", "(iii) ............", "", "1984"],
            ["She", "became the first woman Prime Minister", "Bangladesh", "(iv) ............"],
            ["She", "(v) ............", "", "30 December 2025"]
          ]
        },
        "answers": ["Jalpaiguri", "1982", "became chairperson of BNP", "1991", "died"],
        "marks": 5
      },
      {
        "groupNumber": 2,
        "groupTitle": "Write a summary of the above passage in your own words.",
        "type": "SUMMARY",
        "question": "Write a summary of the above passage in your own words.",
        "answer": "Begum Khaleda Zia was a prominent Bangladeshi political leader and the country's first woman Prime Minister.",
        "marks": 10
      }
    ]
  }
]`

function repairJsonSyntax(raw: string): string {
  let cleaned = raw.trim()
  cleaned = cleaned.replace(/^```(?:json)?\s*/gi, "").replace(/\s*```$/g, "").trim()
  cleaned = cleaned.replace(/[“”]/g, '"').replace(/[‘’]/g, "'")
  cleaned = cleaned.replace(/,\s*([\]}])/g, "$1")
  if (cleaned.startsWith("{") && cleaned.endsWith("}")) {
    cleaned = `[\n${cleaned}\n]`
  }
  return cleaned
}

export function ImportUnseenComprehensionView() {
  const router = useRouter()
  const importMutation = useImportUnseenComprehensions()

  const [selectedClassId, setSelectedClassId] = useState("")
  const [selectedSubjectId, setSelectedSubjectId] = useState("")
  const [selectedChapterId, setSelectedChapterId] = useState("")
  const [jsonInput, setJsonInput] = useState("")
  const [parsedItems, setParsedItems] = useState<any[]>([])
  const [parseError, setParseError] = useState<string | null>(null)

  const { data: classes = [] } = useAcademicClassesForSelection()
  const { data: subjects = [] } = useSubjectsForSelection(
    selectedClassId ? { academicClassId: selectedClassId } : undefined
  )
  const { data: chapters = [] } = useChaptersForSelection(
    selectedSubjectId ? { subjectId: selectedSubjectId } : undefined
  )

  const handleParse = () => {
    setParseError(null)
    setParsedItems([])
    if (!jsonInput.trim()) {
      setParseError("Please paste JSON data first.")
      return
    }
    try {
      const parsed = JSON.parse(repairJsonSyntax(jsonInput))
      const arr = Array.isArray(parsed) ? parsed : [parsed]
      if (arr.length === 0) throw new Error("JSON array is empty.")
      for (let i = 0; i < arr.length; i++) {
        if (!arr[i]?.passage?.trim()) {
          throw new Error(`Item #${i + 1} is missing required "passage" field.`)
        }
      }
      setParsedItems(arr)
      toast.success(`Successfully parsed ${arr.length} unseen comprehension(s)!`)
    } catch (err: any) {
      setParseError(err?.message || "Invalid JSON syntax.")
      toast.error(err?.message || "JSON parsing error")
    }
  }

  const handleImport = async () => {
    if (!selectedSubjectId) {
      toast.error("Please select an academic subject first.")
      return
    }
    if (parsedItems.length === 0) {
      toast.error("Please parse and validate the JSON items first.")
      return
    }

    try {
      const payload = parsedItems.map((item) => ({
        subjectId: selectedSubjectId,
        academicChapterId: selectedChapterId || null,
        title: item.title || null,
        passage: item.passage,
        instruction: item.instruction || null,
        source: item.source || null,
        reference: Array.isArray(item.reference) ? item.reference : [],
        session: item.session || null,
        difficulty: item.difficulty || "MEDIUM",
        totalMarks: typeof item.totalMarks === "number" ? item.totalMarks : null,
        isActive: item.isActive !== undefined ? Boolean(item.isActive) : true,
        questions: Array.isArray(item.questions)
          ? item.questions.map((q: any, qIdx: number) => ({
              groupNumber: q.groupNumber ?? 1,
              groupTitle: q.groupTitle ?? null,
              itemLabel: q.itemLabel ?? null,
              orderIndex: q.orderIndex ?? qIdx,
              type: (q.type || COMPREHENSION_ITEM_TYPES.INFORMATION_TRANSFER) as ComprehensionItemType,
              question: q.question || q.groupTitle || "Complete the table.",
              options: q.options || [],
              answer: q.answer ?? null,
              answers: Array.isArray(q.answers)
                ? q.answers.map((a: any) => String(a).trim()).filter(Boolean)
                : [],
              explanation: q.explanation ?? null,
              marks: Number(q.marks) || 1.0,
            }))
          : [],
      }))

      await importMutation.mutateAsync({ items: payload })
      toast.success(`Successfully imported ${payload.length} Unseen Comprehension(s)!`)
      router.push("/unseen-comprehensions")
    } catch (err: any) {
      toast.error(err?.message || "Failed to import Unseen Comprehensions")
    }
  }

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 pb-12">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button asChild variant="outline" size="icon" className="rounded-xl h-9 w-9 border-border/80">
            <Link href="/unseen-comprehensions">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold font-headline text-primary">
              আনসিন কম্প্রিহেনশন বাল্ক ইম্পোর্ট
            </h1>
            <p className="text-xs text-muted-foreground">
              JSON-এর মাধ্যমে একাধিক আনসিন প্যাসেজ ও ইনফরমেশন ট্রান্সফার টেবিল ইম্পোর্ট করুন
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            navigator.clipboard.writeText(sampleJsonTemplate)
            toast.success("Sample JSON template copied!")
          }}
          className="rounded-xl h-9 text-xs font-bold gap-1.5 cursor-pointer"
        >
          <Copy className="h-3.5 w-3.5" />
          নমুনা JSON কপি করুন
        </Button>
      </div>

      <Card className="border-border shadow-xs">
        <CardHeader className="border-b border-border/60 pb-4">
          <CardTitle className="text-base font-bold">শ্রেণি, বিষয় ও অধ্যায় নির্বাচন</CardTitle>
        </CardHeader>
        <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label>শ্রেণি</Label>
            <Select
              value={selectedClassId}
              onValueChange={(val) => {
                setSelectedClassId(val)
                setSelectedSubjectId("")
                setSelectedChapterId("")
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="শ্রেণি নির্বাচন করুন" />
              </SelectTrigger>
              <SelectContent>
                {classes.map((cls: any) => (
                  <SelectItem key={cls.id} value={cls.id}>
                    {cls.nameBn || cls.nameEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>
              বিষয় <span className="text-destructive">*</span>
            </Label>
            <Select
              value={selectedSubjectId}
              disabled={!selectedClassId}
              onValueChange={(val) => {
                setSelectedSubjectId(val)
                setSelectedChapterId("")
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="বিষয় নির্বাচন করুন" />
              </SelectTrigger>
              <SelectContent>
                {subjects.map((sub: any) => (
                  <SelectItem key={sub.id} value={sub.id}>
                    {sub.nameBn || sub.nameEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>অধ্যায় (ঐচ্ছিক)</Label>
            <Select
              value={selectedChapterId}
              disabled={!selectedSubjectId}
              onValueChange={setSelectedChapterId}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="অধ্যায় নির্বাচন করুন" />
              </SelectTrigger>
              <SelectContent>
                {chapters.map((ch: any) => (
                  <SelectItem key={ch.id} value={ch.id}>
                    {ch.nameBn || ch.nameEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border shadow-xs">
        <CardHeader className="border-b border-border/60 pb-4 flex flex-row items-center justify-between">
          <CardTitle className="text-base font-bold">JSON ইনপুট</CardTitle>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setJsonInput(repairJsonSyntax(jsonInput))
                toast.success("Repaired JSON syntax.")
              }}
              className="h-8 text-xs gap-1.5 cursor-pointer"
            >
              <Wand2 className="h-3.5 w-3.5" />
              Auto Repair
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleParse}
              className="h-8 text-xs font-semibold cursor-pointer"
            >
              Validate &amp; Parse
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-6 space-y-4">
          <Textarea
            rows={12}
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            placeholder="Paste Unseen Comprehension JSON array here..."
            className="font-mono text-xs"
          />

          {parseError && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0" />
              <span>{parseError}</span>
            </div>
          )}

          {parsedItems.length > 0 && !parseError && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 text-sm font-semibold">
                <CheckCircle2 className="size-4" />
                <span>{parsedItems.length}টি Unseen Comprehension ইম্পোর্টের জন্য প্রস্তুত</span>
              </div>
              <Button
                type="button"
                disabled={importMutation.isPending || !selectedSubjectId}
                onClick={handleImport}
                className="gap-2 rounded-xl cursor-pointer"
              >
                <Upload className="size-4" />
                <span>
                  {importMutation.isPending
                    ? "ইম্পোর্ট হচ্ছে..."
                    : `Import ${parsedItems.length} Item(s)`}
                </span>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
