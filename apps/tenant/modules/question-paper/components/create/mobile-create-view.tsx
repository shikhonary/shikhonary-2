"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  FileText,
  Loader2,
} from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { WIZARD_STEPS } from "../../types/create-wizard";
import type {
  AcademicClassRef,
  AcademicSubjectRef,
  WizardData,
} from "../../types/create-wizard";
import { StepBasicInfo } from "../steps/step-basic-info";
import { StepSubjectsDistribution } from "../steps/step-subjects-distribution";
import { StepReview, toBengaliNumber } from "../steps/step-review";

interface MobileCreateViewProps {
  currentStep: number;
  wizardData: WizardData;
  errors: Record<string, string>;
  grandTotalMarks: number;
  isSubmitting: boolean;
  classes: AcademicClassRef[];
  isClassesLoading: boolean;
  subjects: AcademicSubjectRef[];
  isSubjectsLoading: boolean;
  onChange: (updates: Partial<WizardData>) => void;
  onGoToStep: (step: number) => void;
  onNext: () => void;
  onPrev: () => void;
  onSubmit: () => void;
  onOpenTemplateModal: () => void;
}

export const MobileCreateView: React.FC<MobileCreateViewProps> = ({
  currentStep,
  wizardData,
  errors,
  grandTotalMarks,
  isSubmitting,
  classes,
  isClassesLoading,
  subjects,
  isSubjectsLoading,
  onChange,
  onGoToStep,
  onNext,
  onPrev,
  onSubmit,
  onOpenTemplateModal,
}) => {
  const isLastStep = currentStep === WIZARD_STEPS.length - 1;
  const activeStepLabel = WIZARD_STEPS[currentStep]?.label ?? "";

  return (
    <div className="w-full space-y-4 pb-4 animate-in fade-in duration-200">
      {/* 1. Compact Header (Back + Title + Template Pill) */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            href="/question-papers"
            className="h-9 w-9 rounded-xl border border-border/70 bg-card text-foreground inline-flex items-center justify-center shrink-0 active:scale-95 transition-transform"
            aria-label="প্রশ্নপত্র তালিকায় ফিরে যান"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <h1 className="text-lg font-bold text-foreground font-solaiman tracking-normal truncate">
            নতুন প্রশ্নপত্র
          </h1>
        </div>

        <button
          type="button"
          onClick={onOpenTemplateModal}
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-border/70 bg-card text-xs font-bold text-foreground font-solaiman tracking-normal shrink-0 cursor-pointer active:scale-95 transition-transform"
        >
          <Bookmark className="h-3.5 w-3.5 text-amber-500 shrink-0" />
          <span>টেমপ্লেট</span>
        </button>
      </header>

      {/* 2. Sticky Slim 3-Segment Progress Strip */}
      <div className="sticky top-[72px] z-20 rounded-xl border border-border/70 bg-card/95 backdrop-blur-md px-3.5 py-2.5 space-y-2 shadow-2xs">
        <div className="flex items-center justify-between gap-2 text-xs font-solaiman tracking-normal">
          <span className="font-bold text-foreground truncate">
            ধাপ {toBengaliNumber(currentStep + 1)}/
            {toBengaliNumber(WIZARD_STEPS.length)} ·{" "}
            <span className="text-primary">{activeStepLabel}</span>
          </span>
          {grandTotalMarks > 0 && (
            <span className="rounded-full bg-primary/10 text-primary px-2 py-0.5 text-xs font-bold tabular-nums shrink-0">
              {toBengaliNumber(grandTotalMarks)} নম্বর
            </span>
          )}
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {WIZARD_STEPS.map((step, index) => (
            <button
              key={step.id}
              type="button"
              onClick={() => onGoToStep(index)}
              aria-label={step.label}
              className={`h-1.5 rounded-full transition-colors cursor-pointer ${
                index < currentStep
                  ? "bg-emerald-500"
                  : index === currentStep
                  ? "bg-primary"
                  : "bg-muted"
              }`}
            />
          ))}
        </div>
      </div>

      {/* 3. Active Step Content */}
      <div>
        {currentStep === 0 && (
          <StepBasicInfo
            data={wizardData}
            onChange={onChange}
            errors={errors}
            classes={classes}
            isClassesLoading={isClassesLoading}
          />
        )}
        {currentStep === 1 && (
          <StepSubjectsDistribution
            data={wizardData}
            onChange={onChange}
            errors={errors}
            subjects={subjects}
            isLoading={isSubjectsLoading}
          />
        )}
        {currentStep === 2 && (
          <StepReview
            data={wizardData}
            onGoToStep={onGoToStep}
            onChange={onChange}
          />
        )}
      </div>

      {/* 4. Compact Inline Action Bar (never covered by MobileBottomNav) */}
      <div className="flex items-center justify-between gap-2.5 rounded-xl border border-border/70 bg-card p-2.5 font-solaiman">
        {currentStep > 0 ? (
          <Button
            type="button"
            variant="outline"
            onClick={onPrev}
            disabled={isSubmitting}
            className="h-10 px-3.5 rounded-xl border-border bg-background text-foreground text-xs font-bold cursor-pointer shrink-0"
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            <span>পূর্ববর্তী</span>
          </Button>
        ) : (
          <span className="px-1.5 text-xs font-medium text-muted-foreground">
            ধাপ {toBengaliNumber(currentStep + 1)} /{" "}
            {toBengaliNumber(WIZARD_STEPS.length)}
          </span>
        )}

        {isLastStep ? (
          <Button
            type="button"
            onClick={onSubmit}
            disabled={isSubmitting}
            className="h-10 px-4 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold cursor-pointer shrink-0"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
            ) : (
              <FileText className="h-4 w-4 mr-1.5" />
            )}
            <span>{isSubmitting ? "তৈরি হচ্ছে..." : "সম্পন্ন করুন"}</span>
          </Button>
        ) : (
          <Button
            type="button"
            onClick={onNext}
            disabled={isSubmitting}
            className="h-10 px-4 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold cursor-pointer shrink-0"
          >
            <span>পরবর্তী ধাপ</span>
            <ArrowRight className="h-4 w-4 ml-1.5" />
          </Button>
        )}
      </div>
    </div>
  );
};
