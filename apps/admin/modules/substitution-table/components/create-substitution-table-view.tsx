"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Plus, Trash2, TableProperties, ArrowLeft, Loader2, Save } from "lucide-react"

import { toast } from "@workspace/ui/components/sonner"
import { Card, CardHeader, CardTitle, CardContent } from "@workspace/ui/components/card"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { QUESTION_DIFFICULTY, QUESTION_DIFFICULTY_OPTIONS } from "@workspace/utils"
import { PageHeader } from "@/components/shared"
import {
  useCreateSubstitutionTable,
  useSubjectsForSelection,
  useAcademicClassesForSelection,
} from "../services/use-substitution-tables"
import { SubstitutionTableGrid } from "./substitution-tables-table"
import { SubstitutionTableAnswersSection } from "./substitution-table-answers-section"

const createSubstitutionTableFormSchema = z.object({
  classId: z.string().min(1, "Please select an academic class"),
  subjectId: z.string().min(1, "Please select a subject"),
  referenceText: z.string().optional(),
  difficulty: z.enum([
    QUESTION_DIFFICULTY.EASY,
    QUESTION_DIFFICULTY.MEDIUM,
    QUESTION_DIFFICULTY.HARD,
  ]),
  popularityCount: z.string().refine((val) => !isNaN(Number(val)), {
    message: "Popularity count must be a number",
  }),
})

type CreateSubstitutionTableFormData = z.infer<typeof createSubstitutionTableFormSchema>

export function CreateSubstitutionTableView() {
  const router = useRouter()
  const createMutation = useCreateSubstitutionTable()
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // 3-Column Rows State (default 5 rows)
  const [rows, setRows] = useState<Array<{ a: string; b: string; c: string }>>([
    { a: "", b: "", c: "" },
    { a: "", b: "", c: "" },
    { a: "", b: "", c: "" },
    { a: "", b: "", c: "" },
    { a: "", b: "", c: "" },
  ])
  const [answers, setAnswers] = useState<string[]>([])

  const { data: academicClasses = [] } = useAcademicClassesForSelection()

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting: isFormSubmitting },
  } = useForm<CreateSubstitutionTableFormData>({
    resolver: zodResolver(createSubstitutionTableFormSchema),
    defaultValues: {
      classId: "",
      subjectId: "",
      referenceText: "",
      difficulty: QUESTION_DIFFICULTY.MEDIUM,
      popularityCount: "0",
    },
  })

  const selectedClassId = watch("classId")
  const { data: subjects = [] } = useSubjectsForSelection(
    selectedClassId ? { academicClassId: selectedClassId } : undefined
  )
  const selectedSubjectId = watch("subjectId")
  const selectedDifficulty = watch("difficulty")

  const isSubmitting = createMutation.isPending || isFormSubmitting

  const handleRowChange = (index: number, col: "a" | "b" | "c", val: string) => {
    setRows((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [col]: val } : row))
    )
  }

  const handleAddRow = () => {
    setRows([...rows, { a: "", b: "", c: "" }])
  }

  const handleRemoveRow = (index: number) => {
    if (rows.length <= 1) return
    setRows(rows.filter((_, i) => i !== index))
  }

  const columnA = rows.map((r) => r.a.trim()).filter(Boolean)
  const columnB = rows.map((r) => r.b.trim()).filter(Boolean)
  const columnC = rows.map((r) => r.c.trim()).filter(Boolean)

  const onSubmit = async (data: CreateSubstitutionTableFormData) => {
    setErrorMessage(null)

    if (columnA.length === 0 || columnB.length === 0 || columnC.length === 0) {
      setErrorMessage(
        "Please provide at least one entry in each column of the substitution table."
      )
      return
    }

    try {
      const referenceArray = data.referenceText
        ? data.referenceText
            .split(",")
            .map((r) => r.trim())
            .filter((r) => r.length > 0)
        : []

      await createMutation.mutateAsync({
        subjectId: data.subjectId,
        columnA: rows.map((r) => r.a.trim()),
        columnB: rows.map((r) => r.b.trim()),
        columnC: rows.map((r) => r.c.trim()),
        answers: answers.map((a) => a.trim()).filter(Boolean),
        difficulty: data.difficulty,
        popularityCount: Number(data.popularityCount) || 0,
        reference: referenceArray,
      })

      toast.success("Substitution Table created successfully!")
      router.push("/substitution-tables")
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to create substitution table")
    }
  }

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="নতুন Substitution Table যোগ করুন"
        description="Define the 3 columns (Column A, Column B, Column C) and associate with a subject."
        icon={TableProperties}
        breadcrumbs={[
          { label: "ড্যাশবোর্ড", href: "/" },
          { label: "Substitution Tables", href: "/substitution-tables" },
          { label: "নতুন যোগ" },
        ]}
      >
        <Button variant="outline" size="sm" asChild className="gap-2">
          <Link href="/substitution-tables">
            <ArrowLeft className="h-4 w-4" />
            তালিকায় ফিরে যান
          </Link>
        </Button>
      </PageHeader>

      {errorMessage && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-xs font-semibold text-destructive">
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main 3-Column Editor (2 Cols) */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader className="pb-4 border-b">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <TableProperties className="h-5 w-5 text-primary" />
                    <CardTitle className="text-base font-bold">
                      3-Column Table Entries
                    </CardTitle>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddRow}
                    className="h-8 gap-1.5 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Row
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="pt-5 space-y-4">
                <div className="space-y-3">
                  {rows.map((row, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 p-2.5 rounded-lg border bg-background"
                    >
                      <span className="font-mono text-xs font-bold text-muted-foreground w-6 text-center shrink-0">
                        {idx + 1}
                      </span>

                      <Input
                        type="text"
                        placeholder={`Column A (Row ${idx + 1})`}
                        value={row.a}
                        onChange={(e) => handleRowChange(idx, "a", e.target.value)}
                        className="flex-1 text-xs sm:text-sm h-9"
                      />

                      <Input
                        type="text"
                        placeholder={`Column B (Row ${idx + 1})`}
                        value={row.b}
                        onChange={(e) => handleRowChange(idx, "b", e.target.value)}
                        className="flex-1 text-xs sm:text-sm h-9"
                      />

                      <Input
                        type="text"
                        placeholder={`Column C (Row ${idx + 1})`}
                        value={row.c}
                        onChange={(e) => handleRowChange(idx, "c", e.target.value)}
                        className="flex-1 text-xs sm:text-sm h-9"
                      />

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={rows.length <= 1}
                        onClick={() => handleRemoveRow(idx)}
                        className="h-8 w-8 text-muted-foreground hover:text-destructive shrink-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t">
                  <Label className="text-xs font-bold uppercase tracking-wider block mb-2">
                    Live Table Preview
                  </Label>
                  <SubstitutionTableGrid
                    columnA={rows.map((r) => r.a)}
                    columnB={rows.map((r) => r.b)}
                    columnC={rows.map((r) => r.c)}
                  />
                </div>
              </CardContent>
            </Card>

            <SubstitutionTableAnswersSection
              answers={answers}
              onChange={setAnswers}
              rows={rows}
              disabled={isSubmitting}
            />
          </div>

          {/* Sidebar Metadata (1 Col) */}
          <div className="space-y-6">
            <Card>
              <CardHeader className="pb-4 border-b">
                <CardTitle className="text-base font-bold">
                  Academic Classification
                </CardTitle>
              </CardHeader>

              <CardContent className="pt-5 space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Academic Class *</Label>
                  <Select
                    value={selectedClassId}
                    onValueChange={(val) => {
                      setValue("classId", val ?? "", { shouldValidate: true })
                      setValue("subjectId", "")
                    }}
                  >
                    <SelectTrigger className="w-full text-xs sm:text-sm">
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
                  {errors.classId && (
                    <p className="text-[11px] text-destructive font-medium">
                      {errors.classId.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Subject *</Label>
                  <Select
                    value={selectedSubjectId}
                    disabled={!selectedClassId}
                    onValueChange={(val) =>
                      setValue("subjectId", val ?? "", { shouldValidate: true })
                    }
                  >
                    <SelectTrigger className="w-full text-xs sm:text-sm">
                      <SelectValue
                        placeholder={
                          !selectedClassId
                            ? "প্রথমে শ্রেণি নির্বাচন করুন"
                            : "Select Subject"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {subjects.map((sub) => (
                        <SelectItem key={sub.id} value={sub.id}>
                          {sub.nameBn || sub.nameEn}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.subjectId && (
                    <p className="text-[11px] text-destructive font-medium">
                      {errors.subjectId.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">কঠিন্য</Label>
                  <Select
                    value={selectedDifficulty}
                    onValueChange={(val) =>
                      setValue(
                        "difficulty",
                        val as CreateSubstitutionTableFormData["difficulty"],
                        { shouldValidate: true }
                      )
                    }
                  >
                    <SelectTrigger className="w-full text-xs sm:text-sm">
                      <SelectValue placeholder="কঠিন্য নির্বাচন করুন" />
                    </SelectTrigger>
                    <SelectContent>
                      {QUESTION_DIFFICULTY_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-bold">রেফারেন্স</Label>
                    <span className="text-[10px] text-muted-foreground">
                      Comma-separated
                    </span>
                  </div>
                  <Input
                    type="text"
                    placeholder="e.g. Dhaka Board 2024, Rajshahi Board 2023"
                    {...register("referenceText")}
                    className="w-full text-xs sm:text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">জনপ্রিয়তা সংখ্যা</Label>
                  <Input
                    type="number"
                    min="0"
                    {...register("popularityCount")}
                    className="w-full text-xs sm:text-sm"
                  />
                </div>
              </CardContent>
            </Card>

            <div className="flex items-center gap-3">
              <Button asChild variant="outline" className="flex-1">
                <Link href="/substitution-tables">বাতিল</Link>
              </Button>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 gap-2"
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                টেবিল সংরক্ষণ করুন
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  )
}
