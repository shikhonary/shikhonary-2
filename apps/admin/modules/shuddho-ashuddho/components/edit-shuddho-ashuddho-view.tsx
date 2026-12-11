"use client";

import { useState, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, CheckSquare, Save, Loader2 } from "lucide-react";

import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Textarea } from "@workspace/ui/components/textarea";
import { Label } from "@workspace/ui/components/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { toast } from "@workspace/ui/components/sonner";
import { PageHeader } from "@/components/shared";
import { QUESTION_DIFFICULTY } from "@workspace/utils";
import {
  SHUDDHO_ASHUDDHO_SOURCE_OPTIONS,
  SHUDDHO_ASHUDDHO_ANSWER_OPTIONS,
  type ShuddhoAshuddhoSource,
} from "../constants";
import {
  useShuddhoAshuddhoById,
  useUpdateShuddhoAshuddho,
  useAcademicClassesForSelection,
  useSubjectsForSelection,
  useChaptersForSelection,
} from "../services/use-shuddho-ashuddho";

const formSchema = z.object({
  classId: z.string().min(1, "Please select an academic class"),
  subjectId: z.string().min(1, "Please select a subject"),
  chapterId: z.string().min(1, "Please select a chapter"),
  sentence: z.string().min(1, "Sentence is required"),
  answer: z.string().optional(),
  difficulty: z.enum([
    QUESTION_DIFFICULTY.EASY,
    QUESTION_DIFFICULTY.MEDIUM,
    QUESTION_DIFFICULTY.HARD,
  ]),
  reference: z.string().optional(),
  source: z.string().optional(),
  session: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface EditShuddhoAshuddhoViewProps {
  id: string;
}

export function EditShuddhoAshuddhoView({ id }: EditShuddhoAshuddhoViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const listQueryString = searchParams.toString();
  const listHref = listQueryString
    ? `/shuddho-ashuddho?${listQueryString}`
    : "/shuddho-ashuddho";

  const { data: item, isLoading: isItemLoading } = useShuddhoAshuddhoById(id);
  const updateMutation = useUpdateShuddhoAshuddho();

  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");

  const initialClassId =
    (item as any)?.subject?.classSubjects?.[0]?.classId ||
    (item as any)?.subject?.academicClassId ||
    (item as any)?.academicChapter?.academicClassId ||
    "";

  const effectiveClassId = selectedClassId || initialClassId;
  const effectiveSubjectId = selectedSubjectId || item?.subjectId || "";

  const { data: classesData, isLoading: isClassesLoading } =
    useAcademicClassesForSelection();
  const { data: subjectsData, isLoading: isSubjectsLoading } =
    useSubjectsForSelection({
      academicClassId: effectiveClassId || undefined,
    });
  const { data: chaptersData, isLoading: isChaptersLoading } =
    useChaptersForSelection({
      subjectId: effectiveSubjectId || undefined,
    });

  const combinedClasses = useMemo(() => {
    const list: any[] = classesData ? [...classesData] : [];
    const itemClass =
      (item as any)?.subject?.classSubjects?.[0]?.academicClass ||
      (item as any)?.subject?.academicClass;
    if (itemClass && !list.some((c) => c.id === itemClass.id)) {
      list.push(itemClass);
    }
    return list;
  }, [classesData, item]);

  const combinedSubjects = useMemo(() => {
    const list: any[] = subjectsData ? [...subjectsData] : [];
    if (item?.subject && !list.some((s) => s.id === item.subject!.id)) {
      list.push(item.subject);
    }
    return list;
  }, [subjectsData, item]);

  const combinedChapters = useMemo(() => {
    const list: any[] = chaptersData ? [...chaptersData] : [];
    const itemChapter =
      (item as any)?.academicChapter || (item as any)?.chapter;
    if (itemChapter && !list.some((c) => c.id === itemChapter.id)) {
      list.push(itemChapter);
    }
    return list;
  }, [chaptersData, item]);

  const combinedSources = useMemo(() => {
    const options = [...SHUDDHO_ASHUDDHO_SOURCE_OPTIONS] as {
      value: string;
      label: string;
    }[];
    if (item?.source && !options.some((o) => o.value === item.source)) {
      options.push({ value: item.source, label: item.source });
    }
    return options;
  }, [item]);

  const formValues = useMemo<FormValues | undefined>(() => {
    if (!item) return undefined;
    const rawDiff = item.difficulty;
    const validDiff: FormValues["difficulty"] =
      rawDiff === QUESTION_DIFFICULTY.EASY ||
      rawDiff === QUESTION_DIFFICULTY.MEDIUM ||
      rawDiff === QUESTION_DIFFICULTY.HARD
        ? rawDiff
        : QUESTION_DIFFICULTY.MEDIUM;

    return {
      classId: initialClassId,
      subjectId: item.subjectId || "",
      chapterId:
        (item as any).academicChapterId || (item as any).chapterId || "",
      sentence: item.sentence || "",
      answer: item.answer || "",
      difficulty: validDiff,
      reference: Array.isArray(item.reference)
        ? item.reference.join(", ")
        : item.reference || "",
      source: item.source || "",
      session: item.session || "",
    };
  }, [item, initialClassId]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting: isFormSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      classId: "",
      subjectId: "",
      chapterId: "",
      sentence: "",
      answer: "",
      difficulty: QUESTION_DIFFICULTY.MEDIUM,
      reference: "",
      source: "",
      session: "",
    },
    values: formValues,
    resetOptions: {
      keepDirtyValues: true,
    },
  });

  const classIdValue = watch("classId");
  const subjectIdValue = watch("subjectId");
  const chapterIdValue = watch("chapterId");
  const answerValue = watch("answer");
  const sourceValue = watch("source");
  const difficultyValue = watch("difficulty");

  const isSubmitting = updateMutation.isPending || isFormSubmitting;

  const onSubmit = (data: FormValues) => {
    const referenceArray = data.reference
      ? data.reference
          .split(",")
          .map((r) => r.trim())
          .filter(Boolean)
      : [];

    updateMutation.mutate(
      {
        id,
        subjectId: data.subjectId,
        chapterId: data.chapterId,
        academicChapterId: data.chapterId,
        sentence: data.sentence.trim(),
        answer: data.answer?.trim() || null,
        difficulty: data.difficulty,
        reference: referenceArray,
        source: (data.source?.trim() as ShuddhoAshuddhoSource) || null,
        session: data.session?.trim() || null,
      },
      {
        onSuccess: () => {
          toast.success("Shuddho-Ashuddho question updated successfully");
          router.push(listHref);
        },
        onError: (err) => {
          toast.error(err.message || "Failed to update question");
        },
      }
    );
  };

  if (isItemLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-16 w-full rounded-xl" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Skeleton className="h-64 w-full rounded-xl" />
            <Skeleton className="h-48 w-full rounded-xl" />
          </div>
          <Skeleton className="h-80 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="শুদ্ধ-অশুদ্ধ প্রশ্ন সম্পাদনা করুন"
        description="Update শুদ্ধ-অশুদ্ধ (correct/incorrect sentence) question details."
        icon={CheckSquare}
        breadcrumbs={[
          { label: "ড্যাশবোর্ড", href: "/" },
          { label: "Shuddho-Ashuddho", href: listHref },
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

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">প্রশ্নের বিবরণ</CardTitle>
                <CardDescription>
                  Edit the sentence and its শুদ্ধ/অশুদ্ধ answer
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="sentence">
                    Sentence / Statement{" "}
                    <span className="text-destructive">*</span>
                  </Label>
                  <Textarea
                    id="sentence"
                    placeholder="বাক্যটি লিখুন..."
                    rows={4}
                    className="resize-y"
                    {...register("sentence")}
                  />
                  {errors.sentence && (
                    <p className="text-sm text-destructive">
                      {errors.sentence.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>Correct Answer (শুদ্ধ / অশুদ্ধ)</Label>
                  <Select
                    key={`answer-${answerValue || "empty"}`}
                    value={answerValue || ""}
                    onValueChange={(value) =>
                      setValue("answer", value, { shouldDirty: true })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="উত্তর নির্বাচন করুন (শুদ্ধ / অশুদ্ধ)" />
                    </SelectTrigger>
                    <SelectContent>
                      {SHUDDHO_ASHUDDHO_ANSWER_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.answer && (
                    <p className="text-sm text-destructive">
                      {errors.answer.message}
                    </p>
                  )}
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
                      key={`source-${sourceValue || "empty"}-${combinedSources.length}`}
                      value={sourceValue || ""}
                      onValueChange={(value) =>
                        setValue("source", value, { shouldDirty: true })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="উৎস নির্বাচন করুন (ঐচ্ছিক)" />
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
                  <Label htmlFor="reference">রেফারেন্স</Label>
                  <Input
                    id="reference"
                    placeholder="Comma-separated, e.g. ঢাঃ বোঃ ২৩, রাঃ বোঃ ২২"
                    {...register("reference")}
                  />
                  <p className="text-xs text-muted-foreground">
                    Separate multiple references with commas
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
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
                    key={`class-${classIdValue || "empty"}-${combinedClasses.length}`}
                    value={classIdValue}
                    onValueChange={(value) => {
                      setValue("classId", value, {
                        shouldValidate: true,
                        shouldDirty: true,
                      });
                      setSelectedClassId(value);
                      setSelectedSubjectId("");
                      setValue("subjectId", "", { shouldDirty: true });
                      setValue("chapterId", "", { shouldDirty: true });
                    }}
                    disabled={isClassesLoading}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="শ্রেণি নির্বাচন করুন" />
                    </SelectTrigger>
                    <SelectContent>
                      {combinedClasses.map((c) => (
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
                    key={`subject-${subjectIdValue || "empty"}-${combinedSubjects.length}`}
                    value={subjectIdValue}
                    onValueChange={(value) => {
                      setValue("subjectId", value, {
                        shouldValidate: true,
                        shouldDirty: true,
                      });
                      setSelectedSubjectId(value);
                      setValue("chapterId", "", { shouldDirty: true });
                    }}
                    disabled={!effectiveClassId || isSubjectsLoading}
                  >
                    <SelectTrigger>
                      <SelectValue
                        placeholder={
                          !effectiveClassId
                            ? "প্রথমে শ্রেণি নির্বাচন করুন"
                            : "Select subject"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {combinedSubjects.map((s) => (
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
                  <Label>
                    Chapter <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    key={`chapter-${chapterIdValue || "empty"}-${combinedChapters.length}`}
                    value={chapterIdValue}
                    onValueChange={(value) =>
                      setValue("chapterId", value, {
                        shouldValidate: true,
                        shouldDirty: true,
                      })
                    }
                    disabled={!effectiveSubjectId || isChaptersLoading}
                  >
                    <SelectTrigger>
                      <SelectValue
                        placeholder={
                          !effectiveSubjectId
                            ? "প্রথমে বিষয় নির্বাচন করুন"
                            : "Select chapter"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {combinedChapters.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.nameBn || c.nameEn}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.chapterId && (
                    <p className="text-sm text-destructive">
                      {errors.chapterId.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>কঠিন্য</Label>
                  <Select
                    key={`diff-${difficultyValue || "empty"}`}
                    value={difficultyValue}
                    onValueChange={(value) =>
                      setValue(
                        "difficulty",
                        value as FormValues["difficulty"],
                        { shouldDirty: true }
                      )
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="কঠিন্য নির্বাচন করুন" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={QUESTION_DIFFICULTY.EASY}>
                        Easy
                      </SelectItem>
                      <SelectItem value={QUESTION_DIFFICULTY.MEDIUM}>
                        Medium
                      </SelectItem>
                      <SelectItem value={QUESTION_DIFFICULTY.HARD}>
                        Hard
                      </SelectItem>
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
  );
}
