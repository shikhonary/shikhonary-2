"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, CheckSquare, Plus, Loader2 } from "lucide-react";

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
import { toast } from "@workspace/ui/components/sonner";
import { PageHeader } from "@/components/shared";
import { QUESTION_DIFFICULTY } from "@workspace/utils";
import {
  SHUDDHO_ASHUDDHO_SOURCE_OPTIONS,
  SHUDDHO_ASHUDDHO_ANSWER_OPTIONS,
  type ShuddhoAshuddhoSource,
} from "../constants";
import {
  useCreateShuddhoAshuddho,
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

export function CreateShuddhoAshuddhoView() {
  const router = useRouter();
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");

  const createMutation = useCreateShuddhoAshuddho();

  const { data: classesData, isLoading: isClassesLoading } =
    useAcademicClassesForSelection();
  const { data: subjectsData, isLoading: isSubjectsLoading } =
    useSubjectsForSelection({
      academicClassId: selectedClassId || undefined,
    });
  const { data: chaptersData, isLoading: isChaptersLoading } =
    useChaptersForSelection({
      subjectId: selectedSubjectId || undefined,
    });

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
  });

  const classIdValue = watch("classId");
  const subjectIdValue = watch("subjectId");
  const chapterIdValue = watch("chapterId");
  const answerValue = watch("answer");
  const sourceValue = watch("source");
  const difficultyValue = watch("difficulty");

  const isSubmitting = createMutation.isPending || isFormSubmitting;

  const onSubmit = (data: FormValues) => {
    const referenceArray = data.reference
      ? data.reference
          .split(",")
          .map((r) => r.trim())
          .filter(Boolean)
      : [];

    createMutation.mutate(
      {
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
          toast.success("Shuddho-Ashuddho question created successfully");
          router.push("/shuddho-ashuddho");
        },
        onError: (err) => {
          toast.error(err.message || "Failed to create question");
        },
      }
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="নতুন শুদ্ধ-অশুদ্ধ প্রশ্ন যোগ করুন"
        description="Add a new শুদ্ধ-অশুদ্ধ (correct/incorrect sentence) question to the bank."
        icon={CheckSquare}
        breadcrumbs={[
          { label: "ড্যাশবোর্ড", href: "/" },
          { label: "Shuddho-Ashuddho", href: "/shuddho-ashuddho" },
          { label: "নতুন যোগ" },
        ]}
      >
        <Button variant="outline" size="sm" asChild className="gap-2">
          <Link href="/shuddho-ashuddho">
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
                  Enter the sentence and its শুদ্ধ/অশুদ্ধ answer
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
                      value={sourceValue || ""}
                      onValueChange={(value) =>
                        setValue("source", value, { shouldDirty: true })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="উৎস নির্বাচন করুন (ঐচ্ছিক)" />
                      </SelectTrigger>
                      <SelectContent>
                        {SHUDDHO_ASHUDDHO_SOURCE_OPTIONS.map((opt) => (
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
                    value={classIdValue}
                    onValueChange={(value) => {
                      setValue("classId", value, { shouldValidate: true });
                      setSelectedClassId(value);
                      setSelectedSubjectId("");
                      setValue("subjectId", "");
                      setValue("chapterId", "");
                    }}
                    disabled={isClassesLoading}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="শ্রেণি নির্বাচন করুন" />
                    </SelectTrigger>
                    <SelectContent>
                      {classesData?.map((c) => (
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
                    value={subjectIdValue}
                    onValueChange={(value) => {
                      setValue("subjectId", value, { shouldValidate: true });
                      setSelectedSubjectId(value);
                      setValue("chapterId", "");
                    }}
                    disabled={!selectedClassId || isSubjectsLoading}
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
                      {subjectsData?.map((s) => (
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
                    value={chapterIdValue}
                    onValueChange={(value) =>
                      setValue("chapterId", value, { shouldValidate: true })
                    }
                    disabled={!selectedSubjectId || isChaptersLoading}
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
                      {chaptersData?.map((c) => (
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
                  <Plus className="h-4 w-4" />
                )}
                প্রশ্ন সংরক্ষণ করুন
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => router.push("/shuddho-ashuddho")}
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
