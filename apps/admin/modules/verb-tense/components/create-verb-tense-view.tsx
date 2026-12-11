"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { ArrowLeft, Feather, Plus, Loader2 } from "lucide-react"

import { toast } from "@workspace/ui/components/sonner"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@workspace/ui/components/card"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Textarea } from "@workspace/ui/components/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { PageHeader } from "@/components/shared"
import { QUESTION_DIFFICULTY, QUESTION_DIFFICULTY_OPTIONS } from "@workspace/utils"
import { VERB_TENSE_SOURCE_OPTIONS } from "../constants"
import {
  useCreateVerbTense,
  useSubjectsForSelection,
  useAcademicClassesForSelection,
  useChaptersForSelection,
} from "../services/use-verb-tense"

const createVerbTenseFormSchema = z.object({
  classId: z.string().min(1, "Please select an academic class"),
  subjectId: z.string().min(1, "Please select a subject"),
  chapterId: z.string().optional(),
  verb: z.string().min(1, "Verb is required"),
  presentForm: z.string().optional(),
  pastForm: z.string().optional(),
  futureForm: z.string().optional(),
  content: z.string().optional(),
  referenceText: z.string().optional(),
  source: z.string().optional(),
  session: z.string().optional(),
  difficulty: z.enum([
    QUESTION_DIFFICULTY.EASY,
    QUESTION_DIFFICULTY.MEDIUM,
    QUESTION_DIFFICULTY.HARD,
  ]),
  popularityCount: z.string().refine((val) => !isNaN(Number(val)), {
    message: "Popularity count must be a number",
  }),
})

type CreateVerbTenseFormData = z.infer<typeof createVerbTenseFormSchema>

export function CreateVerbTenseView() {
  const router = useRouter()
  const createMutation = useCreateVerbTense()
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const { data: academicClasses = [] } = useAcademicClassesForSelection()

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting: isFormSubmitting },
  } = useForm<CreateVerbTenseFormData>({
    resolver: zodResolver(createVerbTenseFormSchema),
    defaultValues: {
      classId: "",
      subjectId: "",
      chapterId: "",
      verb: "",
      presentForm: "",
      pastForm: "",
      futureForm: "",
      content: "",
      referenceText: "",
      source: "গাইড বুক",
      session: "",
      difficulty: QUESTION_DIFFICULTY.MEDIUM,
      popularityCount: "0",
    },
  })

  const selectedClassId = watch("classId")
  const selectedSubjectId = watch("subjectId")
  const selectedChapterId = watch("chapterId")
  const selectedDifficulty = watch("difficulty")
  const selectedSource = watch("source")

  const { data: subjects = [] } = useSubjectsForSelection(
    selectedClassId ? { academicClassId: selectedClassId } : undefined
  )
  const { data: chapters = [] } = useChaptersForSelection(
    selectedSubjectId ? { subjectId: selectedSubjectId } : undefined
  )

  const isSubmitting = createMutation.isPending || isFormSubmitting

  const onSubmit = async (data: CreateVerbTenseFormData) => {
    setErrorMessage(null)

    try {
      const referenceArray = data.referenceText
        ? data.referenceText
            .split(",")
            .map((r) => r.trim())
            .filter((r) => r.length > 0)
        : []

      await createMutation.mutateAsync({
        subjectId: data.subjectId,
        academicChapterId: data.chapterId || null,
        verb: data.verb.trim(),
        presentForm: data.presentForm ? data.presentForm.trim() : null,
        pastForm: data.pastForm ? data.pastForm.trim() : null,
        futureForm: data.futureForm ? data.futureForm.trim() : null,
        content: data.content ? data.content.trim() : null,
        reference: referenceArray,
        source: data.source ? data.source.trim() : null,
        session: data.session ? data.session.trim() : null,
        difficulty: data.difficulty,
        popularityCount: Number(data.popularityCount) || 0,
      })

      toast.success("Verb Tense entry created successfully.")
      router.push("/verb-tense")
    } catch (err: any) {
      const msg = err.message || "Failed to create verb tense entry"
      setErrorMessage(msg)
      toast.error(msg)
    }
  }

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="নতুন ক্রিয়ার কাল যোগ করুন"
        description="Add a base verb, its present/past/future conjugation forms, and notes."
        icon={Feather}
        breadcrumbs={[
          { label: "ড্যাশবোর্ড", href: "/" },
          { label: "Verb Tenses", href: "/verb-tense" },
          { label: "নতুন যোগ" },
        ]}
      >
        <Button variant="outline" size="sm" asChild className="gap-2">
          <Link href="/verb-tense">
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
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">মূল ক্রিয়া ও কাল রূপ</CardTitle>
                <CardDescription>
                  Enter the base verb and its tense conjugation forms
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="verb">
                    Base Verb (মূল ক্রিয়া) <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="verb"
                    placeholder="e.g., করা / do"
                    {...register("verb")}
                  />
                  {errors.verb && (
                    <p className="text-sm text-destructive">
                      {errors.verb.message}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="presentForm">Present Form (বর্তমান)</Label>
                    <Input
                      id="presentForm"
                      placeholder="e.g., করে / does"
                      {...register("presentForm")}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="pastForm">Past Form (অতীত)</Label>
                    <Input
                      id="pastForm"
                      placeholder="e.g., করেছিল / did"
                      {...register("pastForm")}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="futureForm">Future Form (ভবিষ্যৎ)</Label>
                    <Input
                      id="futureForm"
                      placeholder="e.g., করবে / will do"
                      {...register("futureForm")}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="content">Example Sentence / Notes</Label>
                  <Textarea
                    id="content"
                    rows={3}
                    placeholder="Optional example sentences or grammar notes..."
                    {...register("content")}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">উৎস ও রেফারেন্স</CardTitle>
                <CardDescription>
                  Optional exam source, session, and reference tags
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>উৎস (Source)</Label>
                    <Select
                      value={selectedSource || ""}
                      onValueChange={(value) =>
                        setValue("source", value, { shouldDirty: true })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="উৎস নির্বাচন করুন" />
                      </SelectTrigger>
                      <SelectContent>
                        {VERB_TENSE_SOURCE_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="session">সেশন / সাল</Label>
                    <Input
                      id="session"
                      placeholder="e.g., 2024"
                      {...register("session")}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="referenceText">রেফারেন্স</Label>
                  <Input
                    id="referenceText"
                    placeholder="Comma-separated, e.g., ঢাঃ বোঃ ২৩, রাঃ বোঃ ২২"
                    {...register("referenceText")}
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">শ্রেণি ও বিষয় নির্বাচন</CardTitle>
                <CardDescription>
                  Assign class, subject, chapter, and difficulty
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>
                    Class <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={selectedClassId}
                    onValueChange={(value) => {
                      setValue("classId", value, { shouldValidate: true })
                      setValue("subjectId", "")
                      setValue("chapterId", "")
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="শ্রেণি নির্বাচন করুন" />
                    </SelectTrigger>
                    <SelectContent>
                      {academicClasses.map((c: any) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.nameBn || c.nameEn}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.classId && (
                    <p className="text-sm text-destructive">
                      {errors.classId.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>
                    Subject <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={selectedSubjectId}
                    onValueChange={(value) => {
                      setValue("subjectId", value, { shouldValidate: true })
                      setValue("chapterId", "")
                    }}
                    disabled={!selectedClassId}
                  >
                    <SelectTrigger>
                      <SelectValue
                        placeholder={
                          !selectedClassId
                            ? "প্রথমে শ্রেণি নির্বাচন করুন"
                            : "Select subject"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {subjects.map((s: any) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.nameBn || s.nameEn}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.subjectId && (
                    <p className="text-sm text-destructive">
                      {errors.subjectId.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>Chapter (Optional)</Label>
                  <Select
                    value={selectedChapterId || ""}
                    onValueChange={(value) =>
                      setValue("chapterId", value, { shouldDirty: true })
                    }
                    disabled={!selectedSubjectId}
                  >
                    <SelectTrigger>
                      <SelectValue
                        placeholder={
                          !selectedSubjectId
                            ? "প্রথমে বিষয় নির্বাচন করুন"
                            : "Select chapter"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {chapters.map((c: any) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.nameBn || c.nameEn}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>কঠিন্য</Label>
                  <Select
                    value={selectedDifficulty}
                    onValueChange={(value) =>
                      setValue(
                        "difficulty",
                        value as CreateVerbTenseFormData["difficulty"],
                        { shouldDirty: true }
                      )
                    }
                  >
                    <SelectTrigger>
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

                <div className="space-y-2">
                  <Label htmlFor="popularityCount">জনপ্রিয়তা সংখ্যা</Label>
                  <Input
                    id="popularityCount"
                    type="number"
                    min="0"
                    {...register("popularityCount")}
                  />
                </div>
              </CardContent>
            </Card>

            <div className="flex flex-col gap-2">
              <Button
                type="submit"
                className="w-full gap-2"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                ক্রিয়ার কাল সংরক্ষণ করুন
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => router.push("/verb-tense")}
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  )
}
