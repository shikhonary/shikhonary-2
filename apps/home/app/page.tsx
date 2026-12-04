import React from "react";
import { appRouter, createTRPCContext } from "@workspace/api";
import { headers } from "next/headers";
import { SiteHeader } from "@/modules/layout/site-header";
import { SiteFooter } from "@/modules/layout/site-footer";
import { HeroSection } from "@/modules/landing/components/hero-section";
import { TeacherSavingsCtaSection } from "@/modules/landing/components/teacher-savings-cta-section";
import { HowItWorksSection } from "@/modules/landing/components/how-it-works-section";
import { LiveQuestionUpdatesSection, type PublicRecentActivityData } from "@/modules/landing/components/live-question-updates-section";
import { QuestionTypesShowcaseSection } from "@/modules/landing/components/question-types-showcase-section";
import { OmrEvaluatorSection } from "@/modules/landing/components/omr-evaluator-section";
import { OnlineExamSection } from "@/modules/landing/components/online-exam-section";
import { TeamCollaborationSection } from "@/modules/landing/components/team-collaboration-section";
import { PersonaTabsSection } from "@/modules/landing/components/persona-tabs-section";
import { TestimonialsSection } from "@/modules/landing/components/testimonials-section";
import { FaqCtaSection } from "@/modules/landing/components/faq-cta-section";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let summaryStats:
    | {
        totalQuestions: number;
        totalClasses: number;
        totalSubjects: number;
        totalQuestionTypes: number;
      }
    | undefined;

  let recentActivity: PublicRecentActivityData | undefined;

  try {
    const reqHeaders = await headers();
    const ctx = await createTRPCContext({ headers: reqHeaders });
    const caller = appRouter.createCaller(ctx);
    const [summary, activity] = await Promise.all([
      caller.questionBank.publicSummary(),
      caller.questionBank.publicRecentActivity(),
    ]);
    summaryStats = {
      totalQuestions: summary.totalQuestions,
      totalClasses: summary.totalClasses,
      totalSubjects: summary.totalSubjects,
      totalQuestionTypes: summary.totalQuestionTypes,
    };
    recentActivity = activity;
  } catch {
    summaryStats = undefined;
    recentActivity = undefined;
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SiteHeader />

      <main className="flex-1">
        {/* 1. Hero + Live DB Curriculum Stats */}
        <HeroSection stats={summaryStats} />

        {/* 2. How It Works (4-Step Question Paper Creation to Print Flow) */}
        <HowItWorksSection />

        {/* 3. Structured Question Types Showcase (45+ Types vs 3-4 Competitors) */}
        <QuestionTypesShowcaseSection
          totalQuestionTypes={summaryStats?.totalQuestionTypes}
        />

        {/* 4. Live Question Bank Database Updates (Last 7 Days) */}
        <LiveQuestionUpdatesSection
          initialData={recentActivity}
          totalQuestions={summaryStats?.totalQuestions ?? 0}
        />

        {/* 5. OMR Evaluator Showcase */}
        <OmrEvaluatorSection />

        {/* 6. Online Exam Process Showcase */}
        <OnlineExamSection />

        {/* 7. Team Collaboration & Role Permissions */}
        <TeamCollaborationSection />

        {/* 8. Mid-Page Teacher Time & Cost Savings CTA */}
        <TeacherSavingsCtaSection />

        {/* 9. Persona Switcher */}
        <PersonaTabsSection />

        {/* 10. Educator & Institution Testimonials */}
        <TestimonialsSection />

        {/* 11. FAQ + Final CTA */}
        <FaqCtaSection />
      </main>

      <SiteFooter />
    </div>
  );
}
