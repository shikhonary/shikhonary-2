"use client"

import { useState, useMemo } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { ArrowLeft, BookOpen, Save, Loader2 } from "lucide-react"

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { PageHeader } from "@/components/shared"
import { QUESTION_DIFFICULTY, QUESTION_DIFFICULTY_OPTIONS } from "@workspace/utils"
import { SYNONYM_SOURCE_OPTIONS, DEFAULT_SOURCE } from "../constants"
import {
  useSynonymById,
  useUpdateSynonym,
  useAcademicClassesForSelection,
  useSubjectsForSelection,
  useChaptersForSelection,
} from "../services/use-synonym"

const editSynonymFormSchema = z.object({
  classId: z.string().min(1, "Please select an academic class"),
  subjectId: z.string().min(1, "Please select a subject"),
  chapterId: z.string().optional(),
  word: z.string().min(1, "Word text is required"),
  synonymWord: z.string().optional(),
  synonymsText: z.string().optional(),
  difficulty: z.enum([
    QUESTION_DIFFICULTY.EASY,
    QUESTION_DIFFICULTY.MEDIUM,
    QUESTION_DIFFICULTY.HARD,
  ]),
  referenceText: z.string().optional(),
  source: z.string().optional(),
  session: z.string().optional(),
})

type EditSynonymFormData = z.infer<typeof editSynonymFormSchema>

interface EditSynonymViewProps {
  id: string
}

export function EditSynonymView({ id }: EditSynonymViewProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const qs = searchParams.toString()
  const listHref = qs ? `/synonyms?${qs}` : "/synonyms"

  const { data: rawItem, isLoading, isError } = useSynonymById(id)
  const item = rawItem as any
  const updateMutation = useUpdateSynonym()
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const initialClassId =
    item?.subject?.classSubjects?.[0]?.classId ||
    item?.subject?.academicClassId ||
    item?.academicChapter?.academicClassId ||
    ""

  const formValues = useMemo<EditSynonymFormData | undefined>(() => {
    if (!item) return undefined

    const rawDifficulty = item.difficulty as string
    const validDifficulty: EditSynonymFormData["difficulty"] =
      rawDifficulty === QUESTION_DIFFICULTY.EASY ||
      rawDifficulty === QUESTION_DIFFICULTY.MEDIUM ||
      rawDifficulty === QUESTION_DIFFICULTY.HARD
        ? rawDifficulty
        : QUESTION_DIFFICULTY.MEDIUM

    return {
      classId: initialClassId,
      subjectId: item.subjectId || "",
      chapterId: item.academicChapterId || item.chapterId || "",
      word: item.word || "",
      synonymWord: item.synonymWord || "",
      synonymsText: Array.isArray(item.synonyms) ? item.synonyms.join(", ") : "",
      difficulty: validDifficulty,
      referenceText: Array.isArray(item.reference)
        ? item.reference.join(", ")
        : "",
      source: item.source || DEFAULT_SOURCE,
      session: item.session || "",
    }
  }, [item, initialClassId])

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting: isFormSubmitting },
  } = useForm<EditSynonymFormData>({
    resolver: zodResolver(editSynonymFormSchema),
    defaultValues: {
      classId: "",
      subjectId: "",
      chapterId: "",
      word: "",
      synonymWord: "",
      synonymsText: "",
      difficulty: QUESTION_DIFFICULTY.MEDIUM,
      referenceText: "",
      source: DEFAULT_SOURCE,
      session: new Date().getFullYear().toString(),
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
    const options = [...SYNONYM_SOURCE_OPTIONS] as {
      value: string
      label: string
    }[]
    if (item?.source && !options.some((o) => o.value === item.source)) {
      options.push({ value: item.source, label: item.source })
    }
    return options
  }, [item])

  const isSubmitting = updateMutation.isPending || isFormSubmitting

  const onSubmit = async (data: EditSynonymFormData) => {
    setErrorMessage(null)

    try {
      const referenceArray = data.referenceText
        ? data.referenceText
            .split(",")
            .map((r) => r.trim())
            .filter((r) => r.length > 0)
        : []

      const synonymsArray = data.synonymsText
        ? data.synonymsText
            .split(",")
            .map((s) => s.trim())
            .filter((s) => s.length > 0)
        : []

      const primarySynonym = data.synonymWord?.trim() || null

      await updateMutation.mutateAsync({
        id,
        subjectId: data.subjectId,
        chapterId: data.chapterId || null,
        academicChapterId: data.chapterId || null,
        word: data.word.trim(),
        synonymWord: primarySynonym,
        synonyms:
          synonymsArray.length > 0
            ? synonymsArray
            : primarySynonym
              ? [primarySynonym]
              : [],
        difficulty: data.difficulty,
        reference: referenceArray,
        source: data.source?.trim() || null,
        session: data.session?.trim() || null,
      })

      toast.success("Synonym entry updated successfully.")
      router.push(listHref)
    } catch (err: any) {
      const msg = err.message || "Failed to update synonym entry"
      setErrorMessage(msg)
      toast.error(msg)
    }
  }

  if (isLoading) {
    return (
      <div className="py-20 text-center text-muted-foreground flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="text-sm font-medium">
          Loading synonym entry details...
        </span>
      </div>
    )
  }

  if (isError || !item) {
    return (
      <div className="py-20 text-center text-destructive border border-destructive/30 rounded-xl bg-destructive/5">
        <p className="font-bold text-base">Error loading synonym entry</p>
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
        title="সমার্থক শব্দ সম্পাদনা করুন"
        description="Modify the word details, primary synonym, synonyms list, difficulty, or reference."
        icon={BookOpen}
        breadcrumbs={[
          { label: "ড্যাশবোর্ড", href: "/" },
          { label: "Synonyms", href: listHref },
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
                <CardTitle className="text-lg">শব্দ ও সমার্থক শব্দ</CardTitle>
                <CardDescription>
                  Edit the target word and its synonyms
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="word">
                    Word (শব্দ) <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="word"
                    placeholder="e.g., অগ্নি"
                    {...register("word")}
                  />
                  {errors.word && (
                    <p className="text-sm text-destructive">
                      {errors.word.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="synonymWord">
                    Primary Synonym (সমার্থক শব্দ)
                  </Label>
                  <Input
                    id="synonymWord"
                    placeholder="e.g., আগুন"
                    {...register("synonymWord")}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="synonymsText">
                    All Synonyms (Comma-separated)
                  </Label>
                  <Input
                    id="synonymsText"
                    placeholder="e.g., আগুন, অনল, পাবক, বহ্নি"
                    {...register("synonymsText")}
                  />
                  <p className="text-xs text-muted-foreground">
                    Separate multiple synonyms with commas
                  </p>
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
                        value as EditSynonymFormData["difficulty"],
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
