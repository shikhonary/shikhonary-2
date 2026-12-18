"use client";

import React, { Fragment } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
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
import { LiveBlueprintPreview } from "./live-blueprint-preview";

interface DesktopCreateViewProps {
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

export const DesktopCreateView: React.FC<DesktopCreateViewProps> = ({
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

  return (
    <div className="w-full space-y-6 pb-8 animate-in fade-in duration-200">
      {/* Zone 1: Editorial Header */}
      <header className="flex items-end justify-between gap-6">
        <div className="space-y-1.5 min-w-0">
          <Link
            href="/question-papers"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary font-solaiman tracking-normal transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>প্রশ্নপত্র তালিকায় ফিরে যান</span>
          </Link>
          <h1 className="text-2xl lg:text-[28px] font-bold text-foreground font-solaiman tracking-normal leading-snug">
            নতুন প্রশ্নপত্র তৈরি
          </h1>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={onOpenTemplateModal}
          className="h-10 rounded-xl border-border bg-card hover:bg-muted/60 text-foreground font-bold text-sm px-4 font-solaiman tracking-normal cursor-pointer shrink-0"
        >
          <Bookmark className="h-4 w-4 text-amber-500 mr-2 shrink-0" />
          <span>টেমপ্লেট থেকে শুরু</span>
        </Button>
      </header>

      {/* Zone 2: Asymmetric 8/4 Blueprint Composer Layout (items-stretch so sticky rail glides full height) */}
      <div className="grid grid-cols-12 gap-6">
        {/* Left 8 Columns: Sticky Stepper + Active Step + Footer */}
        <div className="col-span-12 lg:col-span-8 min-w-0 space-y-5">
          {/* Sticky 3-Step Indicator */}
          <nav
            aria-label="প্রশ্নপত্র তৈরির ধাপ"
            className="sticky top-20 z-20 rounded-2xl border border-border/70 bg-card/95 backdrop-blur-md px-5 py-3.5 flex items-center justify-between gap-2 shadow-2xs"
          >
            {WIZARD_STEPS.map((step, index) => {
              const isCompleted = index < currentStep;
              const isActive = index === currentStep;

              return (
                <Fragment key={step.id}>
                  {index > 0 && (
                    <div
                      className={`h-px flex-1 mx-2 transition-colors ${
                        isCompleted ? "bg-emerald-500" : "bg-border"
                      }`}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => onGoToStep(index)}
                    className="inline-flex items-center gap-2.5 cursor-pointer group shrink-0"
                  >
                    <span
                      className={`h-8 w-8 rounded-xl text-xs font-bold font-solaiman inline-flex items-center justify-center transition-all ${
                        isCompleted
                          ? "bg-emerald-600 text-white"
                          : isActive
                          ? "bg-primary text-primary-foreground ring-4 ring-primary/15"
                          : "border border-border bg-muted/40 text-muted-foreground group-hover:text-foreground"
                      }`}
                    >
                      {isCompleted ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        toBengaliNumber(index + 1)
                      )}
                    </span>
                    <span
                      className={`text-sm font-bold font-solaiman tracking-normal transition-colors ${
                        isActive
                          ? "text-primary"
                          : isCompleted
                          ? "text-foreground"
                          : "text-muted-foreground group-hover:text-foreground"
                      }`}
                    >
                      {step.label}
                    </span>
                  </button>
                </Fragment>
              );
            })}
          </nav>

          {/* Active Step Canvas */}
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

          {/* Bottom Navigation Footer */}
          <div className="flex items-center justify-between gap-4 pt-1 font-solaiman">
            <div>
              {currentStep > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={onPrev}
                  disabled={isSubmitting}
                  className="h-11 px-5 rounded-xl border-border bg-card hover:bg-muted/60 text-foreground font-bold text-sm cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4 mr-1.5" />
                  <span>পূর্ববর্তী ধাপ</span>
                </Button>
              )}
            </div>

            <div>
              {isLastStep ? (
                <Button
                  type="button"
                  onClick={onSubmit}
                  disabled={isSubmitting}
                  className="h-11 px-6 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm cursor-pointer"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <FileText className="h-4 w-4 mr-2" />
                  )}
                  <span>
                    {isSubmitting
                      ? "তৈরি করা হচ্ছে..."
                      : "প্রশ্নপত্র তৈরি সম্পন্ন করুন"}
                  </span>
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={onNext}
                  disabled={isSubmitting}
                  className="h-11 px-6 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm cursor-pointer"
                >
                  <span>পরবর্তী ধাপ</span>
                  <ArrowRight className="h-4 w-4 ml-1.5" />
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Right 4 Columns: Sticky Live Blueprint Preview Rail */}
        <div className="col-span-12 lg:col-span-4 min-w-0">
          <LiveBlueprintPreview
            data={wizardData}
            grandTotalMarks={grandTotalMarks}
            onOpenTemplateModal={onOpenTemplateModal}
          />
        </div>
      </div>
    </div>
  );
};
