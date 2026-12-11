"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { ArrowLeft, BookOpen, Plus, Loader2 } from "lucide-react"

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
  useCreateSynonym,
  useAcademicClassesForSelection,
  useSubjectsForSelection,
  useChaptersForSelection,
} from "../services/use-synonym"

const createSynonymFormSchema = z.object({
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

type CreateSynonymFormData = z.infer<typeof createSynonymFormSchema>

export function CreateSynonymView() {
  const router = useRouter()
  const createMutation = useCreateSynonym()
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting: isFormSubmitting },
  } = useForm<CreateSynonymFormData>({
    resolver: zodResolver(createSynonymFormSchema),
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
  })

  const selectedClassId = watch("classId")
  const selectedSubjectId = watch("subjectId")
  const selectedChapterId = watch("chapterId")
  const selectedDifficulty = watch("difficulty")
  const selectedSource = watch("source")

  const { data: academicClasses = [] } = useAcademicClassesForSelection()
  const { data: subjects = [] } = useSubjectsForSelection(
    selectedClassId ? { academicClassId: selectedClassId } : undefined
  )
  const { data: chapters = [] } = useChaptersForSelection(
    selectedSubjectId ? { subjectId: selectedSubjectId } : undefined
  )

  const isSubmitting = createMutation.isPending || isFormSubmitting

  const onSubmit = async (data: CreateSynonymFormData) => {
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

      await createMutation.mutateAsync({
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

      toast.success("Synonym entry created successfully.")
      router.push("/synonyms")
    } catch (err: any) {
      const msg = err.message || "Failed to create synonym entry"
      setErrorMessage(msg)
      toast.error(msg)
    }
  }

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="নতুন সমার্থক শব্দ যোগ করুন"
        description="Add a new word, primary synonym, synonyms list, difficulty, and references."
        icon={BookOpen}
        breadcrumbs={[
          { label: "ড্যাশবোর্ড", href: "/" },
          { label: "Synonyms", href: "/synonyms" },
          { label: "নতুন যোগ" },
        ]}
      >
        <Button variant="outline" size="sm" asChild className="gap-2">
          <Link href="/synonyms">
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
                  Enter the target word and its synonyms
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
                  <Label htmlFor="synonymWord">Primary Synonym (সমার্থক শব্দ)</Label>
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
                      value={selectedSource || ""}
                      onValueChange={(value) =>
                        setValue("source", value, { shouldDirty: true })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="উৎস নির্বাচন করুন" />
                      </SelectTrigger>
                      <SelectContent>
                        {SYNONYM_SOURCE_OPTIONS.map((opt) => (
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
                        value as CreateSynonymFormData["difficulty"],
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
                  <Plus className="h-4 w-4" />
                )}
                সমার্থক শব্দ সংরক্ষণ করুন
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => router.push("/synonyms")}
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
