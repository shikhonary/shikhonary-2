"use client"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "@workspace/ui/components/sonner"
import {
  useStoryQuestionById,
  useUpdateStoryQuestion,
  useAcademicClassesForSelection,
  useSubjectsForSelection,
  useChaptersForSelection,
} from "../services/use-story-question"
import { Card, CardHeader, CardTitle, CardContent } from "@workspace/ui/components/card"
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
import { QUESTION_DIFFICULTY, QUESTION_DIFFICULTY_OPTIONS } from "@workspace/utils"
import { STORY_QUESTION_SOURCE_OPTIONS, DEFAULT_SOURCE } from "../constants"
import { PageHeader } from "@/components/shared/page-header"
import { ArrowLeft, BookText, AlertCircle, Loader2, Save } from "lucide-react"

const editStoryQuestionFormSchema = z.object({
  classId: z.string().min(1, "শ্রেণি নির্বাচন করুন"),
  subjectId: z.string().min(1, "বিষয় নির্বাচন করুন"),
  chapterId: z.string().optional(),
  question: z.string().min(1, "প্রশ্নটি আবশ্যক"),
  answer: z.string().optional(),
  referenceText: z.string().optional(),
  difficulty: z.enum([
    QUESTION_DIFFICULTY.EASY,
    QUESTION_DIFFICULTY.MEDIUM,
    QUESTION_DIFFICULTY.HARD,
  ]),
  popularityCount: z.string().refine((val) => !isNaN(Number(val)), {
    message: "জনপ্রিয়তা সংখ্যা হতে হবে",
  }),
  source: z.string().optional(),
  session: z.string().optional(),
  isActive: z.boolean(),
})

type EditStoryQuestionFormData = z.infer<typeof editStoryQuestionFormSchema>

const difficultyLabels: Record<string, string> = {
  EASY: "সহজ (Easy)",
  MEDIUM: "মাঝারি (Medium)",
  HARD: "কঠিন (Hard)",
}

interface EditStoryQuestionViewProps {
  id: string
}

export function EditStoryQuestionView({ id }: EditStoryQuestionViewProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const queryString = searchParams.toString()
  const backHref = `/story-questions${queryString ? `?${queryString}` : ""}`

  const { data: item, isLoading } = useStoryQuestionById(id)
  const updateMutation = useUpdateStoryQuestion()
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isHydrated, setIsHydrated] = useState(false)

  const { data: academicClasses = [] } = useAcademicClassesForSelection()

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting: isFormSubmitting },
  } = useForm<EditStoryQuestionFormData>({
    resolver: zodResolver(editStoryQuestionFormSchema),
    defaultValues: {
      classId: "",
      subjectId: "",
      chapterId: "",
      question: "",
      answer: "",
      referenceText: "",
      difficulty: QUESTION_DIFFICULTY.MEDIUM,
      popularityCount: "0",
      source: DEFAULT_SOURCE,
      session: new Date().getFullYear().toString(),
      isActive: true,
    },
  })

  useEffect(() => {
    if (item && !isHydrated) {
      reset({
        classId:
          item.subject?.classSubjects?.[0]?.classId ||
          item.subject?.classSubjects?.[0]?.academicClass?.id ||
          "",
        subjectId: item.subjectId || "",
        chapterId: item.academicChapterId || "",
        question: item.question || "",
        answer: item.answer || "",
        referenceText: Array.isArray(item.reference) ? item.reference.join(", ") : "",
        difficulty:
          (item.difficulty as
            | typeof QUESTION_DIFFICULTY.EASY
            | typeof QUESTION_DIFFICULTY.MEDIUM
            | typeof QUESTION_DIFFICULTY.HARD) || QUESTION_DIFFICULTY.MEDIUM,
        popularityCount: String(item.popularityCount ?? 0),
        source: item.source || DEFAULT_SOURCE,
        session: item.session || "",
        isActive: item.isActive ?? true,
      })
      setIsHydrated(true)
    }
  }, [item, isHydrated, reset])

  const selectedClassId = watch("classId")
  const selectedSubjectId = watch("subjectId")

  const { data: subjects = [] } = useSubjectsForSelection(
    selectedClassId ? { academicClassId: selectedClassId } : undefined
  )
  const { data: chapters = [] } = useChaptersForSelection(
    selectedSubjectId ? { subjectId: selectedSubjectId } : undefined
  )

  const isSubmitting = updateMutation.isPending || isFormSubmitting

  const onSubmit = async (data: EditStoryQuestionFormData) => {
    setErrorMessage(null)

    const referenceList = data.referenceText
      ? data.referenceText
          .split(",")
          .map((r) => r.trim())
          .filter(Boolean)
      : []

    try {
      await updateMutation.mutateAsync({
        id,
        subjectId: data.subjectId,
        chapterId: data.chapterId && data.chapterId !== "none" ? data.chapterId : null,
        question: data.question.trim(),
        answer: data.answer?.trim() || null,
        reference: referenceList,
        difficulty: data.difficulty,
        popularityCount: Number(data.popularityCount) || 0,
        source: data.source?.trim() || DEFAULT_SOURCE,
        session: data.session?.trim() || null,
        isActive: data.isActive,
      })

      toast.success("গল্পের প্রশ্নটি সফলভাবে আপডেট করা হয়েছে।")
      setTimeout(() => {
        router.push(backHref)
      }, 600)
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "প্রশ্ন আপডেট করতে সমস্যা হয়েছে।"
      setErrorMessage(msg)
      toast.error(msg)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-muted-foreground gap-2">
        <Loader2 className="h-5 w-5 animate-spin" />
        <span>লোড হচ্ছে...</span>
      </div>
    )
  }

  if (!item) {
    return (
      <div className="py-20 text-center space-y-4">
        <p className="text-muted-foreground">প্রশ্নটি পাওয়া যায়নি।</p>
        <Link href={backHref}>
          <Button variant="outline">তালিকায় ফিরুন</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6 pb-10">
      <PageHeader
        title="গল্পের প্রশ্ন সম্পাদনা করুন"
        description="প্রশ্ন, উত্তর বা একাডেমিক তথ্য পরিবর্তন করুন।"
        action={{
          label: "তালিকায় ফিরুন",
          href: backHref,
          icon: ArrowLeft,
        }}
      />

      {errorMessage && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 flex items-center gap-3 text-destructive">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <p className="text-sm font-medium">{errorMessage}</p>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <BookText className="h-4 w-4 text-primary" />
                প্রশ্ন ও উত্তর
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="question">
                  প্রশ্ন (Question) <span className="text-destructive">*</span>
                </Label>
                <Textarea id="question" rows={5} {...register("question")} />
                {errors.question && (
                  <p className="text-xs text-destructive">{errors.question.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="answer">উত্তর (Answer - ঐচ্ছিক)</Label>
                <Textarea id="answer" rows={5} {...register("answer")} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="referenceText">রেফারেন্স (কমা দিয়ে আলাদা করুন)</Label>
                <Input id="referenceText" {...register("referenceText")} />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">একাডেমিক ও মেটাডেটা</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>
                  শ্রেণি <span className="text-destructive">*</span>
                </Label>
                <Controller
                  control={control}
                  name="classId"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(val) => {
                        field.onChange(val)
                        setValue("subjectId", "")
                        setValue("chapterId", "")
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
                  )}
                />
                {errors.classId && (
                  <p className="text-xs text-destructive">{errors.classId.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label>
                  বিষয় <span className="text-destructive">*</span>
                </Label>
                <Controller
                  control={control}
                  name="subjectId"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      disabled={!selectedClassId}
                      onValueChange={(val) => {
                        field.onChange(val)
                        setValue("chapterId", "")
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
                  )}
                />
                {errors.subjectId && (
                  <p className="text-xs text-destructive">{errors.subjectId.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label>অধ্যায় (ঐচ্ছিক)</Label>
                <Controller
                  control={control}
                  name="chapterId"
                  render={({ field }) => (
                    <Select
                      value={field.value || "none"}
                      disabled={!selectedSubjectId}
                      onValueChange={(val) => field.onChange(val === "none" ? "" : val)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="কোনো অধ্যায় নেই (ঐচ্ছিক)" />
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
                  )}
                />
              </div>

              <div className="space-y-2">
                <Label>কঠিনতা</Label>
                <Controller
                  control={control}
                  name="difficulty"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {QUESTION_DIFFICULTY_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {difficultyLabels[opt.value] || opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <div className="space-y-2">
                <Label>উৎস (Source)</Label>
                <Controller
                  control={control}
                  name="source"
                  render={({ field }) => (
                    <Select value={field.value || DEFAULT_SOURCE} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STORY_QUESTION_SOURCE_OPTIONS.map((opt) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="session">সেশন / সাল</Label>
                  <Input id="session" {...register("session")} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="popularityCount">জনপ্রিয়তা</Label>
                  <Input id="popularityCount" type="number" {...register("popularityCount")} />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  id="isActive"
                  type="checkbox"
                  className="h-4 w-4 rounded border-input accent-primary"
                  {...register("isActive")}
                />
                <Label htmlFor="isActive" className="cursor-pointer">
                  সক্রিয় (Active)
                </Label>
              </div>

              <Button type="submit" className="w-full gap-2" disabled={isSubmitting}>
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                আপডেট করুন
              </Button>
            </CardContent>
          </Card>
        </div>
      </form>
    </div>
  )
}
