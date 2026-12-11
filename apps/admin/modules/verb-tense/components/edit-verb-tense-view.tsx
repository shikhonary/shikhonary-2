"use client"

import { useState, useMemo } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { ArrowLeft, Feather, Save, Loader2 } from "lucide-react"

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
  useVerbTenseById,
  useUpdateVerbTense,
  useSubjectsForSelection,
  useAcademicClassesForSelection,
  useChaptersForSelection,
} from "../services/use-verb-tense"

const editVerbTenseFormSchema = z.object({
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

type EditVerbTenseFormData = z.infer<typeof editVerbTenseFormSchema>

interface EditVerbTenseViewProps {
  id: string
}

export function EditVerbTenseView({ id }: EditVerbTenseViewProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const qs = searchParams.toString()
  const listHref = qs ? `/verb-tense?${qs}` : "/verb-tense"

  const { data: rawItem, isLoading: isItemLoading, isError } = useVerbTenseById(id)
  const item = rawItem as any
  const updateMutation = useUpdateVerbTense()
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const initialClassId =
    item?.subject?.classSubjects?.[0]?.classId ||
    item?.subject?.academicClassId ||
    item?.academicChapter?.academicClassId ||
    ""

  const formValues = useMemo<EditVerbTenseFormData | undefined>(() => {
    if (!item) return undefined

    const rawDifficulty = item.difficulty as string
    const validDifficulty: EditVerbTenseFormData["difficulty"] =
      rawDifficulty === QUESTION_DIFFICULTY.EASY ||
      rawDifficulty === QUESTION_DIFFICULTY.MEDIUM ||
      rawDifficulty === QUESTION_DIFFICULTY.HARD
        ? rawDifficulty
        : QUESTION_DIFFICULTY.MEDIUM

    return {
      classId: initialClassId,
      subjectId: item.subjectId || "",
      chapterId: item.academicChapterId || item.chapterId || "",
      verb: item.verb || "",
      presentForm: item.presentForm || "",
      pastForm: item.pastForm || "",
      futureForm: item.futureForm || "",
      content: item.content || "",
      referenceText: Array.isArray(item.reference)
        ? item.reference.join(", ")
        : "",
      source: item.source || "গাইড বুক",
      session: item.session || "",
      difficulty: validDifficulty,
      popularityCount: String(item.popularityCount ?? 0),
    }
  }, [item, initialClassId])

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting: isFormSubmitting },
  } = useForm<EditVerbTenseFormData>({
    resolver: zodResolver(editVerbTenseFormSchema),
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
    values: formValues,
    resetOptions: { keepDirtyValues: true },
  })

  const selectedClassId = watch("classId")
  const selectedSubjectId = watch("subjectId")
  const selectedChapterId = watch("chapterId")
  const selectedDifficulty = watch("difficulty")
  const selectedSource = watch("source")

  const activeClassId = selectedClassId || formValues?.classId || ""
  const activeSubjectId = selectedSubjectId || formValues?.subjectId || ""
  const activeChapterId = selectedChapterId || formValues?.chapterId || ""

  const { data: academicClasses = [] } = useAcademicClassesForSelection()
  const { data: subjects = [] } = useSubjectsForSelection(
    activeClassId ? { academicClassId: activeClassId } : undefined
  )
  const { data: chapters = [] } = useChaptersForSelection(
    activeSubjectId ? { subjectId: activeSubjectId } : undefined
  )

  const combinedClasses = useMemo(() => {
    const list = Array.isArray(academicClasses) ? [...academicClasses] : []
    const itemCls =
      item?.subject?.classSubjects?.[0]?.academicClass ||
      item?.subject?.academicClass
    if (
      activeClassId &&
      itemCls &&
      !list.some((c: any) => c.id === activeClassId)
    ) {
      list.unshift(itemCls)
    }
    return list
  }, [academicClasses, activeClassId, item])

  const combinedSubjects = useMemo(() => {
    const list = Array.isArray(subjects) ? [...subjects] : []
    const itemSub = item?.subject
    if (
      activeSubjectId &&
      itemSub &&
      !list.some((s: any) => s.id === activeSubjectId)
    ) {
      list.unshift(itemSub)
    }
    return list
  }, [subjects, activeSubjectId, item])

  const combinedChapters = useMemo(() => {
    const list = Array.isArray(chapters) ? [...chapters] : []
    const itemChap = item?.academicChapter || item?.chapter
    if (
      activeChapterId &&
      itemChap &&
      !list.some((c: any) => c.id === activeChapterId)
    ) {
      list.unshift(itemChap)
    }
    return list
  }, [chapters, activeChapterId, item])

  const combinedSources = useMemo(() => {
    const options = [...VERB_TENSE_SOURCE_OPTIONS] as {
      value: string
      label: string
    }[]
    if (item?.source && !options.some((o) => o.value === item.source)) {
      options.push({ value: item.source, label: item.source })
    }
    return options
  }, [item])

  const isSubmitting = updateMutation.isPending || isFormSubmitting

  const onSubmit = async (data: EditVerbTenseFormData) => {
    setErrorMessage(null)

    try {
      const referenceArray = data.referenceText
        ? data.referenceText
            .split(",")
            .map((r) => r.trim())
            .filter((r) => r.length > 0)
        : []

      await updateMutation.mutateAsync({
        id,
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

      toast.success("Verb Tense entry updated successfully.")
      router.push(listHref)
    } catch (err: any) {
      const msg = err.message || "Failed to update verb tense entry"
      setErrorMessage(msg)
      toast.error(msg)
    }
  }

  if (isItemLoading) {
    return (
      <div className="py-20 text-center text-muted-foreground flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="text-sm font-medium">
          Loading verb tense entry details...
        </span>
      </div>
    )
  }

  if (isError || !item) {
    return (
      <div className="py-20 text-center text-destructive border border-destructive/30 rounded-xl bg-destructive/5">
        <p className="font-bold text-base">Error loading verb tense entry</p>
        <p className="text-xs mt-1">
          The requested entry with ID &quot;{id}&quot; was not found.
        </p>
        <Button asChild variant="outline" className="mt-4" size="sm">
          <Link href={listHref}>তালিকায় ফিরে যান</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="ক্রিয়ার কাল সম্পাদনা করুন"
        description="Modify the base verb, tense conjugation forms, notes, difficulty, or references."
        icon={Feather}
        breadcrumbs={[
          { label: "ড্যাশবোর্ড", href: "/" },
          { label: "Verb Tenses", href: listHref },
          { label: "সম্পাদনা" },
        ]}
      >
        <Button variant="outline" size="sm" asChild className="gap-2">
          <Link href={listHref}>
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
                  Edit the base verb and its tense conjugation forms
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
                      key={`source-${selectedSource || "empty"}-${combinedSources.length}`}
                      value={selectedSource || ""}
                      onValueChange={(value) =>
                        setValue("source", value, { shouldDirty: true })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="উৎস নির্বাচন করুন" />
                      </SelectTrigger>
                      <SelectContent>
                        {combinedSources.map((opt) => (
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
                    key={`class-${activeClassId || "empty"}-${combinedClasses.length}`}
                    value={activeClassId}
                    onValueChange={(value) => {
                      setValue("classId", value, {
                        shouldValidate: true,
                        shouldDirty: true,
                      })
                      setValue("subjectId", "", { shouldDirty: true })
                      setValue("chapterId", "", { shouldDirty: true })
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="শ্রেণি নির্বাচন করুন" />
                    </SelectTrigger>
                    <SelectContent>
                      {combinedClasses.map((c: any) => (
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
                    key={`subject-${activeSubjectId || "empty"}-${combinedSubjects.length}`}
                    value={activeSubjectId}
                    onValueChange={(value) => {
                      setValue("subjectId", value, {
                        shouldValidate: true,
                        shouldDirty: true,
                      })
                      setValue("chapterId", "", { shouldDirty: true })
                    }}
                    disabled={!activeClassId}
                  >
                    <SelectTrigger>
                      <SelectValue
                        placeholder={
                          !activeClassId
                            ? "প্রথমে শ্রেণি নির্বাচন করুন"
                            : "Select subject"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {combinedSubjects.map((s: any) => (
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
                    key={`chapter-${activeChapterId || "empty"}-${combinedChapters.length}`}
                    value={activeChapterId}
                    onValueChange={(value) =>
                      setValue("chapterId", value, { shouldDirty: true })
                    }
                    disabled={!activeSubjectId}
                  >
                    <SelectTrigger>
                      <SelectValue
                        placeholder={
                          !activeSubjectId
                            ? "প্রথমে বিষয় নির্বাচন করুন"
                            : "Select chapter"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {combinedChapters.map((c: any) => (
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
                    key={`diff-${selectedDifficulty || "empty"}`}
                    value={selectedDifficulty}
                    onValueChange={(value) =>
                      setValue(
                        "difficulty",
                        value as EditVerbTenseFormData["difficulty"],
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
                  <Save className="h-4 w-4" />
                )}
                পরিবর্তন সংরক্ষণ করুন
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => router.push(listHref)}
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
