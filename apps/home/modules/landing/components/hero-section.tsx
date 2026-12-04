import React from "react";
import {
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { toBengaliDigits } from "@workspace/utils";
import { HeroVideoDemoCard } from "./hero-video-demo-card";
import { PageContainer } from "@/modules/layout/page-container";

interface HeroSectionProps {
  stats?: {
    totalQuestions: number;
    totalClasses: number;
    totalSubjects: number;
    totalQuestionTypes: number;
  };
}

export function HeroSection({ stats }: HeroSectionProps) {
  const totalQuestions = stats?.totalQuestions || 0;
  const totalClasses = stats?.totalClasses || 0;
  const totalSubjects = stats?.totalSubjects || 0;
  const totalTypes = stats?.totalQuestionTypes || 30;

  return (
    <section className="relative overflow-hidden border-b border-border/70 bg-background py-14 sm:py-20 lg:py-24">
      {/* Subtle Light-Mode Ambient Glows matching dashboard-hero */}
      <div className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-10 h-72 w-72 rounded-full bg-tertiary/10 blur-3xl" />

      <PageContainer className="relative">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-y-8 lg:gap-y-6 lg:gap-x-12 items-center">
          {/* 1. Headline, Copy & Primary CTAs */}
          <div className="lg:col-span-6 lg:col-start-1 lg:row-start-1 lg:self-end space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3.5 py-1.5 text-xs font-bold text-primary font-solaiman">
              <Sparkles className="h-3.5 w-3.5" />
              <span>বাংলাদেশের আধুনিক ডিজিটাল শিক্ষা ও পরীক্ষা মূল্যায়ন প্ল্যাটফর্ম</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black leading-[1.22] tracking-normal text-foreground font-solaiman">
              প্রশ্নপত্র তৈরি,{" "}
              <span className="text-primary">OMR মূল্যায়ন</span> ও অনলাইন পরীক্ষা —{" "}
              <span className="text-tertiary">সব এক পোর্টালে</span>
            </h1>

            <p className="text-base sm:text-lg text-on-surface-variant leading-relaxed font-solaiman max-w-2xl">
              শিক্ষক, কোচিং সেন্টার ও স্কুল-কলেজের জন্য এনসিটিবি প্রশ্ন ব্যাংক,
              এআই প্রশ্নপত্র বিল্ডার, অটোমেটিক OMR খাতা চেকার এবং অনলাইন পরীক্ষা
              পরিচালনার পূর্ণাঙ্গ SaaS সমাধান।
            </p>
          </div>

          {/* 2. Video Demo & Trial App Card (renders right below CTA on mobile, right column on desktop) */}
          <div className="lg:col-span-6 lg:col-start-7 lg:row-start-1 lg:row-span-2 lg:self-center">
            <HeroVideoDemoCard />
          </div>

          {/* 3. Trust Bullets & Live Database Stats Strip */}
          <div className="lg:col-span-6 lg:col-start-1 lg:row-start-2 lg:self-start space-y-6">
            {/* Trust bullets */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-muted-foreground font-solaiman">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-tertiary" />
                কার্ড ছাড়াই ফ্রি ট্রায়াল ও অনবোর্ডিং
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-tertiary" />
                মিনিটেই প্রিন্ট-রেডি বাংলা ও গণিত প্রশ্নপত্র
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-tertiary" />
                সাধারণ প্রিন্টার ও মোবাইল ক্যামেরায় OMR
              </span>
            </div>

            {/* Live Database Stats Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-2xl border border-border bg-card p-3.5 shadow-level-1">
                <p className="text-xl sm:text-2xl font-black text-primary font-solaiman">
                  {totalQuestions > 0 ? `${toBengaliDigits(totalQuestions.toLocaleString("en-IN"))}+` : "সমৃদ্ধ"}
                </p>
                <p className="text-xs text-muted-foreground font-solaiman mt-0.5">
                  সক্রিয় প্রশ্ন ভাণ্ডার
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-3.5 shadow-level-1">
                <p className="text-xl sm:text-2xl font-black text-foreground font-solaiman">
                  {totalClasses > 0 ? `${toBengaliDigits(totalClasses)}টি` : "সকল"}
                </p>
                <p className="text-xs text-muted-foreground font-solaiman mt-0.5">
                  শ্রেণি ও স্তর
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-3.5 shadow-level-1">
                <p className="text-xl sm:text-2xl font-black text-tertiary font-solaiman">
                  {totalSubjects > 0 ? `${toBengaliDigits(totalSubjects)}+` : "বহু"}
                </p>
                <p className="text-xs text-muted-foreground font-solaiman mt-0.5">
                  পাঠ্য বিষয়
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-3.5 shadow-level-1">
                <p className="text-xl sm:text-2xl font-black text-secondary font-solaiman">
                  {toBengaliDigits(totalTypes)}+
                </p>
                <p className="text-xs text-muted-foreground font-solaiman mt-0.5">
                  প্রশ্ন ফরম্যাট
                </p>
              </div>
            </div>
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
