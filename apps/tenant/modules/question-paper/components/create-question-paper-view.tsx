"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { toast } from "@workspace/ui/components/sonner";
import { buildQuestionPaperTitle } from "@workspace/utils";
import { trpc } from "@/trpc/client";
import { useCreateQuestionPaperFull } from "../services/use-question-paper";
import { useTemplatePickerModalStore } from "../store/use-template-picker-modal-store";
import { TemplatePickerModal } from "./template-picker-modal";
import { INITIAL_WIZARD_DATA, WIZARD_STEPS } from "../types/create-wizard";
import type {
  AcademicClassRef,
  AcademicSubjectRef,
  WizardData,
} from "../types/create-wizard";
import { DesktopCreateView } from "./create/desktop-create-view";
import { MobileCreateView } from "./create/mobile-create-view";

export function CreateQuestionPaperView() {
  const router = useRouter();
  const openTemplateModal = useTemplatePickerModalStore(
    (state) => state.openModal
  );

  const [currentStep, setCurrentStep] = useState(0);
  const [wizardData, setWizardData] = useState<WizardData>({
    ...INITIAL_WIZARD_DATA,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const createFullMutation = useCreateQuestionPaperFull();

  const { data: classesData, isLoading: isClassesLoading } = useQuery({
    ...trpc.academicClass.list.queryOptions({ limit: 100 }),
    retry: false,
    refetchOnWindowFocus: false,
  });
  const classes = (classesData?.academicClasses ?? []) as AcademicClassRef[];

  const { data: subjectsData, isLoading: isSubjectsLoading } = useQuery({
    ...trpc.academicSubject.list.queryOptions({
      limit: 100,
      classId: wizardData.classId || undefined,
    }),
    retry: false,
    refetchOnWindowFocus: false,
    enabled: !!wizardData.classId,
  });
  const subjects = (subjectsData?.academicSubjects ??
    []) as AcademicSubjectRef[];

  const grandTotalMarks = wizardData.subjects.reduce(
    (sum, s) =>
      sum +
      s.distributions.reduce(
        (dSum, d) =>
          dSum + d.marksPerQuestion * (d.questionsToAttempt ?? d.questionCount),
        0
      ),
    0
  );

  const handleChange = (updates: Partial<WizardData>) => {
    setWizardData((prev) => ({ ...prev, ...updates }));
    const keysToRemove = Object.keys(updates);
    setErrors((prev) => {
      const next = { ...prev };
      keysToRemove.forEach((k) => delete next[k]);
      return next;
    });
  };

  const validateStep = (step: number): Record<string, string> => {
    const e: Record<string, string> = {};

    if (step === 0) {
      if (!wizardData.examName.trim()) e.examName = "পরীক্ষার নাম আবশ্যক";
      if (!wizardData.classId) e.classId = "শ্রেণি নির্বাচন আবশ্যক";
      if (wizardData.timeInMinutes <= 0) {
        e.timeInMinutes = "পরীক্ষার সময় অবশ্যই ০ থেকে বেশি হতে হবে";
      }
    }

    if (step === 1) {
      if (wizardData.subjects.length === 0) {
        e.subjects = "অন্তত একটি বিষয় যোগ করুন";
      }
      wizardData.subjects.forEach((s, i) => {
        if (s.distributions.length === 0) {
          e[`subject_${i}_distributions`] =
            `"${s.subjectName}" বিষয়ে অন্তত একটি নম্বর বণ্টন যোগ করুন`;
        }
      });
    }

    return e;
  };

  const goToStep = (step: number) => {
    if (step < currentStep) {
      setCurrentStep(step);
      setErrors({});
      return;
    }

    for (let s = currentStep; s < step; s++) {
      const stepErrors = validateStep(s);
      if (Object.keys(stepErrors).length > 0) {
        setErrors(stepErrors);
        setCurrentStep(s);
        return;
      }
    }
    setErrors({});
    setCurrentStep(step);
  };

  const handleNext = () => {
    const stepErrors = validateStep(currentStep);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }
    setErrors({});
    setCurrentStep((prev) => Math.min(prev + 1, WIZARD_STEPS.length - 1));
  };

  const handlePrev = () => {
    setErrors({});
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  };

  const handleSubmit = async () => {
    for (let s = 0; s < WIZARD_STEPS.length - 1; s++) {
      const stepErrors = validateStep(s);
      if (Object.keys(stepErrors).length > 0) {
        setErrors(stepErrors);
        setCurrentStep(s);
        toast.error("কিছু তথ্য সঠিক নয়। অনুগ্রহ করে পরীক্ষা করুন।");
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const dynamicTitle = buildQuestionPaperTitle({
        className: wizardData.className,
        examName: wizardData.examName,
        subjects: wizardData.subjects,
      });

      const paper = await createFullMutation.mutateAsync({
        title: dynamicTitle,
        examName: wizardData.examName,
        description: "",
        classId: wizardData.classId,
        className: wizardData.className,
        isTemplate: wizardData.isTemplate,
        timeInMinutes: wizardData.timeInMinutes,
        settings: {},
        instructions: [],
        subjects: wizardData.subjects.map((subject, i) => ({
          subjectId: subject.subjectId,
          subjectName: subject.subjectName,
          orderIndex: i,
          questionTypeIds: subject.distributions.map((d) => d.questionTypeId),
          distributions: subject.distributions.map((dist) => ({
            questionTypeId: dist.questionTypeId,
            questionTypeName: dist.questionTypeName,
            questionTypeNameBn: dist.questionTypeNameBn ?? null,
            questionTypeLabel: dist.questionTypeLabel,
            marksPerQuestion: dist.marksPerQuestion,
            markDistribution: dist.markDistribution ?? {
              a: dist.marksPerQuestion,
            },
            renderMethod: dist.renderMethod,
            questionCount: dist.questionCount,
            questionsToAttempt: dist.questionsToAttempt ?? null,
            orderIndex: dist.orderIndex,
          })),
        })),
      });

      toast.success("প্রশ্নপত্র সফলভাবে তৈরি হয়েছে!");
      setTimeout(() => {
        router.push(`/question-papers/${paper.id}/builder`);
      }, 800);
    } catch (err: any) {
      toast.error(err?.message || "প্রশ্নপত্র তৈরি করতে ব্যর্থ হয়েছে");
    } finally {
      setIsSubmitting(false);
    }
  };

  const sharedProps = {
    currentStep,
    wizardData,
    errors,
    grandTotalMarks,
    isSubmitting,
    classes,
    isClassesLoading,
    subjects,
    isSubjectsLoading,
    onChange: handleChange,
    onGoToStep: goToStep,
    onNext: handleNext,
    onPrev: handlePrev,
    onSubmit: handleSubmit,
    onOpenTemplateModal: () => openTemplateModal(),
  };

  return (
    <>
      {/* Desktop — Asymmetric Blueprint Composer Studio */}
      <div className="hidden md:block">
        <DesktopCreateView {...sharedProps} />
      </div>

      {/* Mobile — Compact Zero-Bloat Step Flow */}
      <div className="md:hidden">
        <MobileCreateView {...sharedProps} />
      </div>

      {/* Template Picker Modal */}
      <TemplatePickerModal />
    </>
  );
}
