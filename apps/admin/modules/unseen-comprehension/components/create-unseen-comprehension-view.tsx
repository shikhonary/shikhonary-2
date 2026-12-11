"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useForm, useFieldArray } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { ArrowLeft, Save, BookOpenCheck, AlertCircle, Plus, Trash2 } from "lucide-react"
import { toast } from "@workspace/ui/components/sonner"
import {
  COMPREHENSION_ITEM_TYPES,
  QUESTION_DIFFICULTY,
  QUESTION_DIFFICULTY_OPTIONS,
  type ComprehensionItemType,
} from "@workspace/utils"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"
import { Label } from "@workspace/ui/components/label"
import { Checkbox } from "@workspace/ui/components/checkbox"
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
  useCreateUnseenComprehension,
  useAcademicClassesForSelection,
  useSubjectsForSelection,
  useChaptersForSelection,
} from "../services/use-unseen-comprehension"
import {
  DEFAULT_INFO_TRANSFER_TABLE,
  InformationTransferEditor,
  InformationTransferPreview,
  SubQuestionAnswersEditor,
  countBlanksInTable,
  countBlanksInText,
  parseInformationTransferTable,
  serializeInformationTransferTable,
} from "@/modules/seen-comprehension/components/information-transfer-editor"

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

const createUnseenSchema = z.object({
  classId: z.string().min(1, "শ্রেণি নির্বাচন করুন"),
  subjectId: z.string().min(1, "বিষয় নির্বাচন করুন"),
  chapterId: z.string().optional(),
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

type CreateUnseenFormData = z.infer<typeof createUnseenSchema>

const difficultyLabels: Record<string, string> = {
  EASY: "সহজ (Easy)",
  MEDIUM: "মাঝারি (Medium)",
  HARD: "কঠিন (Hard)",
}

export function CreateUnseenComprehensionView() {
  const router = useRouter()
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [previewPassage, setPreviewPassage] = useState(false)
  const createMutation = useCreateUnseenComprehension()

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors, isSubmitting: isFormSubmitting },
  } = useForm<CreateUnseenFormData>({
    resolver: zodResolver(createUnseenSchema),
    defaultValues: {
      classId: "",
      subjectId: "",
      chapterId: "",
      title: "",
      passage: "",
      instruction: "Read the following passage carefully and answer questions 4 & 5.",
      source: "",
      referenceText: "",
      session: new Date().getFullYear().toString(),
      difficulty: QUESTION_DIFFICULTY.MEDIUM,
      isActive: true,
      questions: [
        {
          groupNumber: 1,
          groupTitle: "Complete the table below with the information from the passage.",
          itemLabel: "",
          type: COMPREHENSION_ITEM_TYPES.INFORMATION_TRANSFER,
          question: "Complete the table below with the information from the passage.",
          optionsText: serializeInformationTransferTable(DEFAULT_INFO_TRANSFER_TABLE),
          answer: "",
          answers: ["", "", "", "", ""],
          explanation: "",
          marks: 5,
        },
      ],
    },
  })

  const { fields, append, remove } = useFieldArray({
    control,
    name: "questions",
  })

  const selectedClassId = watch("classId")
  const selectedSubjectId = watch("subjectId")
  const selectedChapterId = watch("chapterId")
  const selectedDifficulty = watch("difficulty")
  const isActive = watch("isActive")
  const watchedPassage = watch("passage")
  const watchedQuestions = watch("questions") || []

  const { data: classesData } = useAcademicClassesForSelection()
  const { data: subjectsData } = useSubjectsForSelection(
    selectedClassId ? { academicClassId: selectedClassId } : undefined
  )
  const { data: chaptersData } = useChaptersForSelection(
    selectedSubjectId ? { subjectId: selectedSubjectId } : undefined
  )

  const classes = Array.isArray(classesData) ? classesData : []
  const subjects = Array.isArray(subjectsData) ? subjectsData : []
  const chapters = Array.isArray(chaptersData) ? chaptersData : []

  const isSubmitting = createMutation.isPending || isFormSubmitting
  const totalCalculatedMarks = watchedQuestions.reduce((sum, q) => sum + (Number(q.marks) || 0), 0)

  const addQuestion = (
    type: ComprehensionItemType = COMPREHENSION_ITEM_TYPES.INFORMATION_TRANSFER,
    marks = 5
  ) => {
    const existing = Array.from(new Set(watchedQuestions.map((q) => q.groupNumber || 1)))
    const sameGroup = watchedQuestions.find((q) => q.type === type)
    const groupNum = sameGroup ? sameGroup.groupNumber : Math.max(...existing, 0) + 1
    const countInGroup = watchedQuestions.filter((q) => (q.groupNumber || 1) === groupNum).length

    let groupTitle = ""
    let defaultQuestion = ""
    if (type === COMPREHENSION_ITEM_TYPES.INFORMATION_TRANSFER) {
      groupTitle = "Complete the table below with the information from the passage."
      defaultQuestion = groupTitle
    } else if (type === COMPREHENSION_ITEM_TYPES.SUMMARY) {
      groupTitle = "Write a summary of the above passage in your own words."
      defaultQuestion = groupTitle
    } else if (type === COMPREHENSION_ITEM_TYPES.TRUE_FALSE) {
      groupTitle = "Write 'True' for correct statement and 'False' for incorrect statement."
    } else if (type === COMPREHENSION_ITEM_TYPES.FILL_IN_THE_GAP) {
      groupTitle = "Fill in the gaps with appropriate words from the text:"
    } else if (type === COMPREHENSION_ITEM_TYPES.MCQ) {
      groupTitle = "Choose the correct answer from the following alternatives:"
    } else {
      groupTitle = "Answer the following questions:"
    }

    append({
      groupNumber: groupNum,
      groupTitle,
      itemLabel:
        type === COMPREHENSION_ITEM_TYPES.INFORMATION_TRANSFER ||
        type === COMPREHENSION_ITEM_TYPES.SUMMARY
          ? ""
          : String.fromCharCode(97 + (countInGroup % 26)),
      type,
      question: defaultQuestion,
      optionsText:
        type === "MCQ"
          ? "Option 1, Option 2, Option 3, Option 4"
          : type === COMPREHENSION_ITEM_TYPES.INFORMATION_TRANSFER
          ? serializeInformationTransferTable(DEFAULT_INFO_TRANSFER_TABLE)
          : "",
      answer: type === "TRUE_FALSE" ? "True" : "",
      answers: type === COMPREHENSION_ITEM_TYPES.INFORMATION_TRANSFER ? ["", "", "", "", ""] : [],
      explanation: "",
      marks,
    })
  }

  const onSubmit = async (data: CreateUnseenFormData) => {
    setErrorMessage(null)

    try {
      const referenceArray = data.referenceText
        ? data.referenceText
            .split(",")
            .map((r) => r.trim())
            .filter(Boolean)
        : []

      const formattedQuestions = data.questions.map((q, idx) => {
        let optionsJson: any = []
        if (q.type === "MCQ" && q.optionsText) {
          optionsJson = q.optionsText
            .split(/,|\n/)
            .map((opt) => opt.trim())
            .filter(Boolean)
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

      await createMutation.mutateAsync({
        subjectId: data.subjectId,
        academicChapterId: data.chapterId || null,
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

      toast.success("Unseen Comprehension সফলভাবে যোগ করা হয়েছে।")
      router.push("/unseen-comprehensions")
    } catch (err: any) {
      const msg = err?.message || "Unseen Comprehension তৈরি করতে সমস্যা হয়েছে।"
      setErrorMessage(msg)
      toast.error(msg)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="নতুন Unseen Comprehension যোগ করুন"
        description="আনসিন প্যাসেজ, ইনফরমেশন ট্রান্সফার টেবিল, সারাংশ ও অন্যান্য প্রশ্ন তৈরি করুন।"
        icon={BookOpenCheck}
        breadcrumbs={[
          { label: "Unseen Comprehension", href: "/unseen-comprehensions" },
          { label: "নতুন যোগ করুন" },
        ]}
      >
        <Button asChild variant="outline" size="sm" className="h-9 gap-2 rounded-lg">
          <Link href="/unseen-comprehensions">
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
            <CardTitle className="text-base font-bold">শ্রেণি, বিষয় ও অধ্যায়</CardTitle>
          </CardHeader>
          <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>
                শ্রেণি <span className="text-destructive">*</span>
              </Label>
              <Select
                value={selectedClassId}
                onValueChange={(val) => {
                  setValue("classId", val, { shouldValidate: true })
                  setValue("subjectId", "")
                  setValue("chapterId", "")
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
              {errors.classId && <p className="text-xs text-destructive">{errors.classId.message}</p>}
            </div>

            <div className="space-y-2">
              <Label>
                বিষয় <span className="text-destructive">*</span>
              </Label>
              <Select
                value={selectedSubjectId}
                disabled={!selectedClassId}
                onValueChange={(val) => {
                  setValue("subjectId", val, { shouldValidate: true })
                  setValue("chapterId", "")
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
              {errors.subjectId && (
                <p className="text-xs text-destructive">{errors.subjectId.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>অধ্যায় (ঐচ্ছিক)</Label>
              <Select
                value={selectedChapterId || ""}
                disabled={!selectedSubjectId}
                onValueChange={(val) => setValue("chapterId", val)}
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
            <CardTitle className="text-base font-bold">আনসিন প্যাসেজ ও নির্দেশনা</CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPreviewPassage((v) => !v)}
              className="h-8 text-xs cursor-pointer"
            >
              {previewPassage ? "এডিট মোড" : "প্রিভিউ দেখুন"}
            </Button>
          </CardHeader>
          <CardContent className="pt-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="title">শিরোনাম (ঐচ্ছিক)</Label>
                <Input id="title" placeholder="যেমন: Begum Khaleda Zia" {...register("title")} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="instruction">নির্দেশনা (ঐচ্ছিক)</Label>
                <Input
                  id="instruction"
                  placeholder="Read the following passage carefully and answer questions 4 & 5."
                  {...register("instruction")}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="passage">
                প্যাসেজ <span className="text-destructive">*</span>
              </Label>
              {previewPassage ? (
                <div className="rounded-xl border border-border bg-muted/30 p-4 text-sm leading-relaxed whitespace-pre-wrap">
                  <RenderMath text={watchedPassage} />
                </div>
              ) : (
                <Textarea
                  id="passage"
                  rows={8}
                  placeholder="আনসিন প্যাসেজটি এখানে লিখুন..."
                  {...register("passage")}
                />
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
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => addQuestion(COMPREHENSION_ITEM_TYPES.INFORMATION_TRANSFER, 5)}
                className="h-8 gap-1 text-xs border-indigo-300 text-indigo-700 dark:text-indigo-300 cursor-pointer"
              >
                <Plus className="size-3.5" /> Info Transfer Table
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => addQuestion(COMPREHENSION_ITEM_TYPES.SUMMARY, 10)}
                className="h-8 gap-1 text-xs cursor-pointer"
              >
                <Plus className="size-3.5" /> Summary
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => addQuestion(COMPREHENSION_ITEM_TYPES.TRUE_FALSE, 1)}
                className="h-8 gap-1 text-xs cursor-pointer"
              >
                <Plus className="size-3.5" /> True/False
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => addQuestion(COMPREHENSION_ITEM_TYPES.SHORT_ANSWER, 2)}
                className="h-8 gap-1 text-xs cursor-pointer"
              >
                <Plus className="size-3.5" /> Short Answer
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => addQuestion(COMPREHENSION_ITEM_TYPES.FILL_IN_THE_GAP, 1)}
                className="h-8 gap-1 text-xs cursor-pointer"
              >
                <Plus className="size-3.5" /> Fill in the Gap
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => addQuestion(COMPREHENSION_ITEM_TYPES.MCQ, 1)}
                className="h-8 gap-1 text-xs cursor-pointer"
              >
                <Plus className="size-3.5" /> MCQ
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
                      className="h-7 px-2 text-destructive hover:text-destructive cursor-pointer"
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
                      <Textarea rows={3} {...register(`questions.${index}.question`)} />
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
                        onChange={(val) => setValue(`questions.${index}.optionsText`, val)}
                        disabled={isSubmitting}
                      />
                      <SubQuestionAnswersEditor
                        answers={watch(`questions.${index}.answers`) || []}
                        onChange={(next) => setValue(`questions.${index}.answers`, next)}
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
                      onChange={(next) => setValue(`questions.${index}.answers`, next)}
                      detectedCount={countBlanksInText(watch(`questions.${index}.question`))}
                      useRoman={false}
                      disabled={isSubmitting}
                    />
                  )}

                  {qType !== "INFORMATION_TRANSFER" && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs">
                          {qType === "SUMMARY"
                            ? "মডেল সারাংশ (Model Summary Answer)"
                            : "উত্তর (Answer)"}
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
                  value={selectedDifficulty}
                  onValueChange={(val) => setValue("difficulty", val)}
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
                <Input id="source" placeholder="যেমন: ঢাকা বোর্ড" {...register("source")} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="session">সাল / সেশন</Label>
                <Input id="session" placeholder="যেমন: 2026" {...register("session")} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="referenceText">রেফারেন্স (কমা দিয়ে)</Label>
                <Input
                  id="referenceText"
                  placeholder="যেমন: DB-24, RB-23"
                  {...register("referenceText")}
                />
              </div>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <Checkbox
                id="isActive"
                checked={isActive}
                onCheckedChange={(checked) => setValue("isActive", checked === true)}
              />
              <Label htmlFor="isActive" className="cursor-pointer font-medium">
                প্রশ্নটি সক্রিয় (Active) রাখুন
              </Label>
            </div>
          </CardContent>
        </Card>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button asChild type="button" variant="outline" className="rounded-lg">
            <Link href="/unseen-comprehensions">বাতিল করুন</Link>
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting}
            className="gap-2 rounded-lg font-semibold cursor-pointer"
          >
            <Save className="size-4" />
            <span>{isSubmitting ? "সংরক্ষণ হচ্ছে..." : "সংরক্ষণ করুন"}</span>
          </Button>
        </div>
      </form>
    </div>
  )
}
