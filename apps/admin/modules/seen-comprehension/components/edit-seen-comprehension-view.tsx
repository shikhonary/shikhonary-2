"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import { useForm, useFieldArray } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { ArrowLeft, Save, BookOpen, AlertCircle, Plus, Trash2 } from "lucide-react"
import { toast } from "@workspace/ui/components/sonner"
import {
  COMPREHENSION_ITEM_TYPES,
  QUESTION_DIFFICULTY,
  QUESTION_DIFFICULTY_OPTIONS,
  SEEN_COMPREHENSION_TYPES,
  type ComprehensionItemType,
} from "@workspace/utils"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"
import { Label } from "@workspace/ui/components/label"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { RenderMath } from "@workspace/ui/components/render-math"
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { PageHeader } from "@/components/shared/page-header"
import {
  useSeenComprehensionById,
  useUpdateSeenComprehension,
  useAcademicClassesForSelection,
  useSubjectsForSelection,
  useChaptersForSelection,
} from "../services/use-seen-comprehension"
import {
  DEFAULT_INFO_TRANSFER_TABLE,
  InformationTransferEditor,
  InformationTransferPreview,
  SubQuestionAnswersEditor,
  countBlanksInTable,
  countBlanksInText,
  parseInformationTransferTable,
  serializeInformationTransferTable,
} from "./information-transfer-editor"

const subQuestionSchema = z.object({
  groupNumber: z.number().int(),
  groupTitle: z.string().optional(),
  itemLabel: z.string().optional(),
  type: z.string(),
  question: z.string().min(1, "প্রশ্ন লিখুন"),
  optionsText: z.string().optional(),
  answer: z.string().optional(),
  answers: z.array(z.string()).optional(),
  explanation: z.string().optional(),
  marks: z.number(),
})

const editSeenComprehensionSchema = z.object({
  classId: z.string().min(1, "শ্রেণি নির্বাচন করুন"),
  subjectId: z.string().min(1, "বিষয় নির্বাচন করুন"),
  chapterId: z.string().optional(),
  comprehensionType: z.string(),
  title: z.string().optional(),
  passage: z.string().min(1, "প্যাসেজ আবশ্যক"),
  instruction: z.string().optional(),
  source: z.string().optional(),
  referenceText: z.string().optional(),
  session: z.string().optional(),
  difficulty: z.string(),
  isActive: z.boolean(),
  questions: z.array(subQuestionSchema).min(1, "অন্তত একটি প্রশ্ন যোগ করুন"),
})

type EditSeenComprehensionFormData = z.infer<typeof editSeenComprehensionSchema>

const difficultyLabels: Record<string, string> = {
  EASY: "সহজ (Easy)",
  MEDIUM: "মাঝারি (Medium)",
  HARD: "কঠিন (Hard)",
}

export function EditSeenComprehensionView({ id: propId }: { id?: string } = {}) {
  const router = useRouter()
  const routeParams = useParams()
  const id = propId || (routeParams?.id as string) || ""
  const searchParams = useSearchParams()
  const qs = searchParams.toString()
  const listHref = qs ? `/seen-comprehensions?${qs}` : "/seen-comprehensions"

  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [previewPassage, setPreviewPassage] = useState(false)

  const { data: item, isLoading: isItemLoading, isError: isItemError } = useSeenComprehensionById(id)
  const updateMutation = useUpdateSeenComprehension()

  const initialClassId =
    (item as any)?.subject?.classSubjects?.[0]?.classId ||
    (item as any)?.subject?.academicClassId ||
    (item as any)?.academicChapter?.academicClassId ||
    ""

  const formValues = useMemo<EditSeenComprehensionFormData | undefined>(() => {
    if (!item) return undefined

    const mappedQuestions = (item.questions || []).map((q: any) => {
      let optText = ""
      if (q.type === COMPREHENSION_ITEM_TYPES.INFORMATION_TRANSFER) {
        optText = serializeInformationTransferTable(parseInformationTransferTable(q.options))
      } else if (q.options) {
        try {
          const parsed = typeof q.options === "string" ? JSON.parse(q.options) : q.options
          if (Array.isArray(parsed)) {
            optText = parsed.map((o: any) => (typeof o === "string" ? o : o.text || "")).join(", ")
          }
        } catch {
          optText = String(q.options)
        }
      }

      return {
        groupNumber: Number(q.groupNumber ?? 1),
        groupTitle: q.groupTitle || "",
        itemLabel: q.itemLabel || "",
        type: q.type || "SHORT_ANSWER",
        question: q.question || "",
        optionsText: optText,
        answer: q.answer || "",
        answers: Array.isArray(q.answers) ? q.answers : [],
        explanation: q.explanation || "",
        marks: Number(q.marks ?? 1),
      }
    })

    return {
      classId: initialClassId,
      subjectId: item.subjectId || "",
      chapterId: item.academicChapterId || "",
      comprehensionType: item.comprehensionType || SEEN_COMPREHENSION_TYPES.SEEN_COMPREHENSION_1,
      title: item.title || "",
      passage: item.passage || "",
      instruction: item.instruction || "",
      source: item.source || "",
      referenceText: Array.isArray(item.reference) ? item.reference.join(", ") : "",
      session: item.session || "",
      difficulty: item.difficulty || QUESTION_DIFFICULTY.MEDIUM,
      isActive: Boolean(item.isActive),
      questions:
        mappedQuestions.length > 0
          ? mappedQuestions
          : [
              {
                groupNumber: 1,
                groupTitle: "",
                itemLabel: "a",
                type: "SHORT_ANSWER",
                question: "",
                optionsText: "",
                answer: "",
                answers: [],
                explanation: "",
                marks: 1,
              },
            ],
    }
  }, [item, initialClassId])

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors, isSubmitting: isFormSubmitting },
  } = useForm<EditSeenComprehensionFormData>({
    resolver: zodResolver(editSeenComprehensionSchema),
    defaultValues: {
      classId: "",
      subjectId: "",
      chapterId: "",
      comprehensionType: SEEN_COMPREHENSION_TYPES.SEEN_COMPREHENSION_1,
      title: "",
      passage: "",
      instruction: "",
      source: "",
      referenceText: "",
      session: "",
      difficulty: QUESTION_DIFFICULTY.MEDIUM,
      isActive: true,
      questions: [],
    },
    values: formValues,
    resetOptions: { keepDirtyValues: true },
  })

  const { fields, append, remove } = useFieldArray({
    control,
    name: "questions",
  })

  const selectedClassId = watch("classId")
  const selectedSubjectId = watch("subjectId")
  const selectedChapterId = watch("chapterId")
  const selectedType = watch("comprehensionType")
  const selectedDifficulty = watch("difficulty")
  const isActive = watch("isActive")
  const watchedPassage = watch("passage")
  const watchedQuestions = watch("questions") || []

  const activeClassId = selectedClassId || formValues?.classId || ""
  const activeSubjectId = selectedSubjectId || formValues?.subjectId || ""

  const { data: classesData } = useAcademicClassesForSelection()
  const { data: subjectsData } = useSubjectsForSelection(
    activeClassId ? { academicClassId: activeClassId } : undefined
  )
  const { data: chaptersData } = useChaptersForSelection(
    activeSubjectId ? { subjectId: activeSubjectId } : undefined
  )

  const combinedClasses = useMemo(() => {
    const list = Array.isArray(classesData) ? [...classesData] : []
    const itemCls = (item as any)?.subject?.academicClass
    if (activeClassId && itemCls && !list.some((c: any) => c.id === activeClassId)) {
      list.unshift(itemCls)
    }
    return list
  }, [classesData, activeClassId, item])

  const combinedSubjects = useMemo(() => {
    const list = Array.isArray(subjectsData) ? [...subjectsData] : []
    const itemSub = item?.subject
    if (activeSubjectId && itemSub && !list.some((s: any) => s.id === activeSubjectId)) {
      list.unshift(itemSub as any)
    }
    return list
  }, [subjectsData, activeSubjectId, item])

  const combinedChapters = useMemo(() => {
    const list = Array.isArray(chaptersData) ? [...chaptersData] : []
    const activeChapterId = selectedChapterId || formValues?.chapterId || ""
    const itemCh = item?.academicChapter
    if (activeChapterId && itemCh && !list.some((ch: any) => ch.id === activeChapterId)) {
      list.unshift(itemCh as any)
    }
    return list
  }, [chaptersData, selectedChapterId, formValues?.chapterId, item])

  const isSubmitting = updateMutation.isPending || isFormSubmitting
  const totalCalculatedMarks = watchedQuestions.reduce((sum, q) => sum + (Number(q.marks) || 0), 0)

  const addQuestion = (type: ComprehensionItemType = COMPREHENSION_ITEM_TYPES.SHORT_ANSWER, marks = 1) => {
    let groupNum = 1
    let title = ""
    if (type === COMPREHENSION_ITEM_TYPES.MCQ) {
      groupNum = 1
      title = "1. Choose the correct answer from the following alternatives:"
    } else if (type === COMPREHENSION_ITEM_TYPES.TRUE_FALSE) {
      const existing = Array.from(new Set(watchedQuestions.map((q) => q.groupNumber || 1)))
      const tfGroup = watchedQuestions.find((q) => q.type === COMPREHENSION_ITEM_TYPES.TRUE_FALSE)
      groupNum = tfGroup ? tfGroup.groupNumber : Math.max(...existing, 1) + 1
      title = `${groupNum}. Write 'True' for correct statement and 'False' for incorrect statement.`
    } else if (type === COMPREHENSION_ITEM_TYPES.FILL_IN_THE_GAP) {
      const existing = Array.from(new Set(watchedQuestions.map((q) => q.groupNumber || 1)))
      const gapGroup = watchedQuestions.find(
        (q) =>
          q.type === COMPREHENSION_ITEM_TYPES.FILL_IN_THE_GAP ||
          q.type === COMPREHENSION_ITEM_TYPES.FILL_IN_THE_BLANKS
      )
      groupNum = gapGroup ? gapGroup.groupNumber : Math.max(...existing, 1) + 1
      title = `${groupNum}. Fill in the gaps with appropriate words from the text:`
    } else if (type === COMPREHENSION_ITEM_TYPES.INFORMATION_TRANSFER) {
      const existing = Array.from(new Set(watchedQuestions.map((q) => q.groupNumber || 1)))
      const itGroup = watchedQuestions.find(
        (q) => q.type === COMPREHENSION_ITEM_TYPES.INFORMATION_TRANSFER
      )
      groupNum = itGroup ? itGroup.groupNumber : Math.max(...existing, 1) + 1
      title = `${groupNum}. Complete the table below with the information from the passage:`
    } else if (type === COMPREHENSION_ITEM_TYPES.SUMMARY) {
      const existing = Array.from(new Set(watchedQuestions.map((q) => q.groupNumber || 1)))
      const sumGroup = watchedQuestions.find((q) => q.type === COMPREHENSION_ITEM_TYPES.SUMMARY)
      groupNum = sumGroup ? sumGroup.groupNumber : Math.max(...existing, 1) + 1
      title = `${groupNum}. Write a summary of the above passage in your own words.`
    } else {
      const existing = Array.from(new Set(watchedQuestions.map((q) => q.groupNumber || 1)))
      const saGroup = watchedQuestions.find((q) => q.type === COMPREHENSION_ITEM_TYPES.SHORT_ANSWER)
      groupNum = saGroup ? saGroup.groupNumber : Math.max(...existing, 1) + 1
      title = `${groupNum}. Answer the following questions:`
    }
    const countInGroup = watchedQuestions.filter((q) => (q.groupNumber || 1) === groupNum).length

    append({
      groupNumber: groupNum,
      groupTitle: title,
      itemLabel:
        type === COMPREHENSION_ITEM_TYPES.INFORMATION_TRANSFER ||
        type === COMPREHENSION_ITEM_TYPES.SUMMARY
          ? ""
          : String.fromCharCode(97 + (countInGroup % 26)),
      type,
      question:
        type === COMPREHENSION_ITEM_TYPES.INFORMATION_TRANSFER
          ? "Complete the table below with the information from the passage."
          : type === COMPREHENSION_ITEM_TYPES.SUMMARY
          ? "Write a summary of the above passage in your own words."
          : "",
      optionsText:
        type === "MCQ"
          ? "Option 1, Option 2, Option 3, Option 4"
          : type === COMPREHENSION_ITEM_TYPES.INFORMATION_TRANSFER
          ? serializeInformationTransferTable(DEFAULT_INFO_TRANSFER_TABLE)
          : "",
      answer: type === "TRUE_FALSE" ? "True" : "",
      answers: [],
      explanation: "",
      marks,
    })
  }

  const onSubmit = async (data: EditSeenComprehensionFormData) => {
    setErrorMessage(null)

    try {
      const referenceArray = data.referenceText
        ? data.referenceText
            .split(",")
            .map((r) => r.trim())
            .filter((r) => r.length > 0)
        : []

      const formattedQuestions = data.questions.map((q, idx) => {
        let optionsJson: any = []
        if (q.type === "MCQ" && q.optionsText) {
          optionsJson = q.optionsText
            .split(/,|\n/)
            .map((opt) => opt.trim())
            .filter((opt) => opt.length > 0)
            .map((opt, oIdx) => ({
              key: String.fromCharCode(105 + oIdx),
              text: opt,
            }))
        } else if (q.type === COMPREHENSION_ITEM_TYPES.INFORMATION_TRANSFER && q.optionsText) {
          optionsJson = parseInformationTransferTable(q.optionsText)
        }

        return {
          groupNumber: q.groupNumber,
          groupTitle: q.groupTitle || null,
          itemLabel: q.itemLabel || null,
          orderIndex: idx,
          type: q.type as ComprehensionItemType,
          question: q.question,
          options: optionsJson,
          answer: q.answer || null,
          answers: (q.answers ?? []).map((a) => a.trim()).filter(Boolean),
          explanation: q.explanation || null,
          marks: q.marks,
        }
      })

      await updateMutation.mutateAsync({
        id,
        subjectId: data.subjectId,
        academicChapterId: data.chapterId || null,
        comprehensionType: data.comprehensionType,
        title: data.title?.trim() || null,
        passage: data.passage,
        instruction: data.instruction?.trim() || null,
        source: data.source?.trim() || null,
        reference: referenceArray,
        session: data.session?.trim() || null,
        difficulty: data.difficulty,
        totalMarks: totalCalculatedMarks,
        isActive: data.isActive,
        questions: formattedQuestions,
      })

      toast.success("Seen Comprehension সফলভাবে আপডেট করা হয়েছে।")
      router.push(listHref)
    } catch (err: any) {
      const msg = err?.message || "Seen Comprehension আপডেট করতে সমস্যা হয়েছে।"
      setErrorMessage(msg)
      toast.error(msg)
    }
  }

  if (isItemLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }

  if (isItemError || !item) {
    return (
      <div className="bg-destructive/5 border border-destructive/20 rounded-2xl p-10 text-center space-y-4">
        <AlertCircle className="size-10 text-destructive mx-auto" />
        <h3 className="text-lg font-bold text-destructive">প্যাসেজটি খুঁজে পাওয়া যায়নি</h3>
        <Button asChild variant="outline">
          <Link href={listHref}>তালিকায় ফিরে যান</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Seen Comprehension সম্পাদনা"
        description="প্যাসেজ, সাব-প্রশ্নসমূহ এবং মেটাডেটা আপডেট করুন।"
        icon={BookOpen}
        breadcrumbs={[
          { label: "Seen Comprehension", href: listHref },
          { label: "সম্পাদনা" },
        ]}
      >
        <Button asChild variant="outline" size="sm" className="h-9 gap-2 rounded-lg">
          <Link href={listHref}>
            <ArrowLeft className="size-4" />
            <span>ফিরে যান</span>
          </Link>
        </Button>
      </PageHeader>

      {errorMessage && (
        <div className="bg-destructive/10 border border-destructive/20 text-destructive px-4 py-3 rounded-xl flex items-center gap-3 text-sm font-medium">
          <AlertCircle className="size-5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Card className="border-border shadow-xs">
          <CardHeader className="border-b border-border/60 pb-4">
            <CardTitle className="text-base font-bold">শ্রেণি, বিষয়, অধ্যায় ও ধরন</CardTitle>
          </CardHeader>
          <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label>
                শ্রেণি <span className="text-destructive">*</span>
              </Label>
              <Select
                key={`cls-${activeClassId || "empty"}-${combinedClasses.length}`}
                value={activeClassId}
                onValueChange={(val) => {
                  setValue("classId", val, { shouldValidate: true, shouldDirty: true })
                  setValue("subjectId", "", { shouldDirty: true })
                  setValue("chapterId", "", { shouldDirty: true })
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="শ্রেণি নির্বাচন করুন" />
                </SelectTrigger>
                <SelectContent>
                  {combinedClasses.map((cls: any) => (
                    <SelectItem key={cls.id} value={cls.id}>
                      {cls.nameBn || cls.nameEn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.classId && <p className="text-xs text-destructive">{errors.classId.message}</p>}
            </div>

            <div className="space-y-2">
              <Label>
                বিষয় <span className="text-destructive">*</span>
              </Label>
              <Select
                key={`sub-${activeSubjectId || "empty"}-${combinedSubjects.length}`}
                value={activeSubjectId}
                disabled={!activeClassId}
                onValueChange={(val) => {
                  setValue("subjectId", val, { shouldValidate: true, shouldDirty: true })
                  setValue("chapterId", "", { shouldDirty: true })
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="বিষয় নির্বাচন করুন" />
                </SelectTrigger>
                <SelectContent>
                  {combinedSubjects.map((sub: any) => (
                    <SelectItem key={sub.id} value={sub.id}>
                      {sub.nameBn || sub.nameEn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.subjectId && <p className="text-xs text-destructive">{errors.subjectId.message}</p>}
            </div>

            <div className="space-y-2">
              <Label>অধ্যায় (ঐচ্ছিক)</Label>
              <Select
                key={`ch-${selectedChapterId || formValues?.chapterId || "empty"}-${combinedChapters.length}`}
                value={selectedChapterId || formValues?.chapterId || ""}
                disabled={!activeSubjectId}
                onValueChange={(val) => setValue("chapterId", val, { shouldDirty: true })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="অধ্যায় নির্বাচন করুন" />
                </SelectTrigger>
                <SelectContent>
                  {combinedChapters.map((ch: any) => (
                    <SelectItem key={ch.id} value={ch.id}>
                      {ch.nameBn || ch.nameEn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>ধরন</Label>
              <Select
                key={`type-${selectedType || formValues?.comprehensionType || "SEEN_COMPREHENSION_1"}`}
                value={selectedType || formValues?.comprehensionType || SEEN_COMPREHENSION_TYPES.SEEN_COMPREHENSION_1}
                onValueChange={(val) => setValue("comprehensionType", val, { shouldDirty: true })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="ধরন নির্বাচন করুন" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={SEEN_COMPREHENSION_TYPES.SEEN_COMPREHENSION_1}>
                    Seen 1 (MCQ/SA)
                  </SelectItem>
                  <SelectItem value={SEEN_COMPREHENSION_TYPES.SEEN_COMPREHENSION_2}>
                    Seen 2 (Cloze/Flow)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border shadow-xs">
          <CardHeader className="border-b border-border/60 pb-4 flex flex-row items-center justify-between">
            <CardTitle className="text-base font-bold">প্যাসেজ ও নির্দেশনা</CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPreviewPassage((v) => !v)}
              className="h-8 text-xs"
            >
              {previewPassage ? "এডিট মোড" : "প্রিভিউ দেখুন"}
            </Button>
          </CardHeader>
          <CardContent className="pt-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="title">শিরোনাম (ঐচ্ছিক)</Label>
                <Input id="title" {...register("title")} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="instruction">নির্দেশনা (ঐচ্ছিক)</Label>
                <Input id="instruction" {...register("instruction")} />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="passage">
                প্যাসেজ <span className="text-destructive">*</span>
              </Label>
              {previewPassage ? (
                <div className="rounded-xl border border-border bg-muted/30 p-4 text-sm leading-relaxed">
                  <RenderMath text={watchedPassage} />
                </div>
              ) : (
                <Textarea id="passage" rows={7} {...register("passage")} />
              )}
              {errors.passage && <p className="text-xs text-destructive">{errors.passage.message}</p>}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border shadow-xs">
          <CardHeader className="border-b border-border/60 pb-4 flex flex-wrap flex-row items-center justify-between gap-3">
            <CardTitle className="text-base font-bold">
              সাব-প্রশ্নসমূহ ({fields.length}) — মোট নম্বর: {totalCalculatedMarks}
            </CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => addQuestion(COMPREHENSION_ITEM_TYPES.MCQ, 1)} className="h-8 gap-1 text-xs">
                <Plus className="size-3.5" /> MCQ
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => addQuestion(COMPREHENSION_ITEM_TYPES.TRUE_FALSE, 1)} className="h-8 gap-1 text-xs">
                <Plus className="size-3.5" /> True/False
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => addQuestion(COMPREHENSION_ITEM_TYPES.FILL_IN_THE_GAP, 1)} className="h-8 gap-1 text-xs">
                <Plus className="size-3.5" /> Fill in the Gap
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => addQuestion(COMPREHENSION_ITEM_TYPES.SHORT_ANSWER, 2)} className="h-8 gap-1 text-xs">
                <Plus className="size-3.5" /> Short Answer
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => addQuestion(COMPREHENSION_ITEM_TYPES.INFORMATION_TRANSFER, 5)} className="h-8 gap-1 text-xs border-indigo-300 text-indigo-700 dark:text-indigo-300">
                <Plus className="size-3.5" /> Info Transfer Table
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => addQuestion(COMPREHENSION_ITEM_TYPES.SUMMARY, 10)} className="h-8 gap-1 text-xs">
                <Plus className="size-3.5" /> Summary
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-6 space-y-4">
            {fields.map((field, index) => {
              const qType = watch(`questions.${index}.type`)
              return (
                <div key={field.id} className="rounded-xl border border-border bg-muted/20 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-primary">
                      প্রশ্ন #{index + 1} ({qType})
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={fields.length <= 1}
                      onClick={() => remove(index)}
                      className="h-7 px-2 text-destructive hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Group #</Label>
                      <Input
                        type="number"
                        {...register(`questions.${index}.groupNumber`, { valueAsNumber: true })}
                      />
                    </div>
                    <div className="space-y-1 md:col-span-2">
                      <Label className="text-xs">Group Title</Label>
                      <Input {...register(`questions.${index}.groupTitle`)} />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Label</Label>
                        <Input {...register(`questions.${index}.itemLabel`)} />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Marks</Label>
                        <Input
                          type="number"
                          step="0.5"
                          {...register(`questions.${index}.marks`, { valueAsNumber: true })}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">
                      প্রশ্ন <span className="text-destructive">*</span>
                    </Label>
                    {qType === "FILL_IN_THE_GAP" || qType === "FILL_IN_THE_BLANKS" ? (
                      <Textarea
                        rows={3}
                        placeholder="প্যাসেজ/কনটেন্ট-ভিত্তিক বা বাক্য-ভিত্তিক শূন্যস্থান লিখুন, যেমন: He was born in (a) _____ under Gopalganj district. His father was a (b) _____ ..."
                        {...register(`questions.${index}.question`)}
                      />
                    ) : (
                      <Input {...register(`questions.${index}.question`)} />
                    )}
                    {errors.questions?.[index]?.question && (
                      <p className="text-xs text-destructive">
                        {errors.questions[index]?.question?.message}
                      </p>
                    )}
                  </div>

                  {qType === "MCQ" && (
                    <div className="space-y-1">
                      <Label className="text-xs">অপশনসমূহ (কমা বা নতুন লাইন দিয়ে)</Label>
                      <Input {...register(`questions.${index}.optionsText`)} />
                    </div>
                  )}

                  {qType === "INFORMATION_TRANSFER" && (
                    <div className="space-y-3">
                      <InformationTransferEditor
                        value={watch(`questions.${index}.optionsText`) || ""}
                        onChange={(val) =>
                          setValue(`questions.${index}.optionsText`, val, { shouldDirty: true })
                        }
                        disabled={isSubmitting}
                      />
                      <SubQuestionAnswersEditor
                        answers={watch(`questions.${index}.answers`) || []}
                        onChange={(next) =>
                          setValue(`questions.${index}.answers`, next, { shouldDirty: true })
                        }
                        detectedCount={countBlanksInTable(
                          parseInformationTransferTable(watch(`questions.${index}.optionsText`))
                        )}
                        useRoman={true}
                        disabled={isSubmitting}
                      />
                      <InformationTransferPreview
                        tableData={parseInformationTransferTable(
                          watch(`questions.${index}.optionsText`)
                        )}
                        answers={watch(`questions.${index}.answers`) || []}
                      />
                    </div>
                  )}

                  {(qType === "FILL_IN_THE_GAP" || qType === "FILL_IN_THE_BLANKS") && (
                    <SubQuestionAnswersEditor
                      answers={watch(`questions.${index}.answers`) || []}
                      onChange={(next) =>
                        setValue(`questions.${index}.answers`, next, { shouldDirty: true })
                      }
                      detectedCount={countBlanksInText(watch(`questions.${index}.question`))}
                      useRoman={false}
                      disabled={isSubmitting}
                    />
                  )}

                  {qType !== "INFORMATION_TRANSFER" && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs">
                          {qType === "SUMMARY" ? "মডেল সারাংশ (Model Summary Answer)" : "উত্তর (Answer)"}
                        </Label>
                        {qType === "SUMMARY" ? (
                          <Textarea rows={4} {...register(`questions.${index}.answer`)} />
                        ) : (
                          <Input {...register(`questions.${index}.answer`)} />
                        )}
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">ব্যাখ্যা (Explanation)</Label>
                        <Input {...register(`questions.${index}.explanation`)} />
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </CardContent>
        </Card>

        <Card className="border-border shadow-xs">
          <CardHeader className="border-b border-border/60 pb-4">
            <CardTitle className="text-base font-bold">মেটাডেটা ও রেফারেন্স</CardTitle>
          </CardHeader>
          <CardContent className="pt-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label>কঠিন্য</Label>
                <Select
                  key={`diff-${selectedDifficulty || formValues?.difficulty || "MEDIUM"}`}
                  value={selectedDifficulty || formValues?.difficulty || QUESTION_DIFFICULTY.MEDIUM}
                  onValueChange={(val) => setValue("difficulty", val, { shouldDirty: true })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="কঠিন্য নির্বাচন করুন" />
                  </SelectTrigger>
                  <SelectContent>
                    {QUESTION_DIFFICULTY_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {difficultyLabels[opt.value] || opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="source">উৎস (Source)</Label>
                <Input id="source" {...register("source")} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="session">সাল / সেশন</Label>
                <Input id="session" {...register("session")} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="referenceText">রেফারেন্স (কমা দিয়ে)</Label>
                <Input id="referenceText" {...register("referenceText")} />
              </div>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <Checkbox
                id="isActive"
                checked={isActive}
                onCheckedChange={(checked) => setValue("isActive", checked === true, { shouldDirty: true })}
              />
              <Label htmlFor="isActive" className="cursor-pointer font-medium">
                প্রশ্নটি সক্রিয় (Active) রাখুন
              </Label>
            </div>
          </CardContent>
        </Card>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button asChild type="button" variant="outline" className="rounded-lg">
            <Link href={listHref}>বাতিল করুন</Link>
          </Button>
          <Button type="submit" disabled={isSubmitting} className="gap-2 rounded-lg font-semibold">
            <Save className="size-4" />
            <span>{isSubmitting ? "আপডেট হচ্ছে..." : "আপডেট করুন"}</span>
          </Button>
        </div>
      </form>
    </div>
  )
}
