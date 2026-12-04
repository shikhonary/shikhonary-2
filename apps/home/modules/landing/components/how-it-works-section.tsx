import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  ClipboardList,
  FileDown,
  SlidersHorizontal,
} from "lucide-react";
import { cn } from "@workspace/ui/lib/utils";
import { PageContainer } from "@/modules/layout/page-container";

interface TreeStep {
  number: string;
  title: string;
  description: string;
  branches: string[];
  icon: React.ComponentType<{ className?: string }>;
  tone: "indigo" | "teal" | "amber" | "violet";
}

const TREE_STEPS: TreeStep[] = [
  {
    number: "০১",
    title: "কাঠামো ও মানবণ্টন",
    description:
      "পরীক্ষার নাম, শ্রেণি, সময় এবং প্রতিটি বিষয়ের প্রশ্ন ও নম্বর বণ্টন ঠিক করুন।",
    branches: [
      "সংরক্ষিত টেমপ্লেট (১ ক্লিকে শুরু)",
      "৩ ধাপের নতুন প্রশ্নপত্র উইজার্ড",
    ],
    icon: ClipboardList,
    tone: "indigo",
  },
  {
    number: "০২",
    title: "প্রশ্ন বাছাই ও AI সহায়তা",
    description:
      "নির্ধারিত স্লটে অধ্যায় ও বোর্ড অনুযায়ী প্রশ্ন নিন অথবা নিজের প্রশ্ন যুক্ত করুন।",
    branches: [
      "এনসিটিবি প্রশ্ন ব্যাংক ফিল্টার",
      "‘অথবা’ বিকল্প ও নিজস্ব প্রশ্ন লেখা",
      "বিল্ট-ইন AI সহকারী প্যানেল",
    ],
    icon: BookOpenCheck,
    tone: "teal",
  },
  {
    number: "০৩",
    title: "লেআউট, ব্র্যান্ডিং ও সেট",
    description:
      "প্রতিষ্ঠানের নাম-লোগো, ফন্ট ও কলাম সাজিয়ে এক ক্লিকে একাধিক সেট বানান।",
    branches: [
      "লোগো, ১/২/৩ কলাম ও বুক ফোল্ড",
      "ক/খ/গ/ঘ মাল্টিপল সেট (শাফলসহ)",
    ],
    icon: SlidersHorizontal,
    tone: "amber",
  },
  {
    number: "০৪",
    title: "পাবলিশ, PDF ও OMR",
    description:
      "প্রশ্নপত্র পাবলিশ করে স্পষ্ট বাংলা ফন্টে ছাপার উপযোগী ফাইল ডাউনলোড করুন।",
    branches: [
      "A4 / Legal / A5 প্রিন্ট-রেডি PDF",
      "উত্তর কী লকসহ সংযুক্ত OMR শিট",
    ],
    icon: FileDown,
    tone: "violet",
  },
];

const TONE_MAP = {
  indigo: {
    nodeBg: "bg-primary text-white border-primary shadow-sm shadow-primary/25",
    stemBorder: "border-primary/30",
    dot: "bg-primary",
    label: "text-primary",
  },
  teal: {
    nodeBg: "bg-tertiary text-white border-tertiary shadow-sm shadow-tertiary/25",
    stemBorder: "border-tertiary/30",
    dot: "bg-tertiary",
    label: "text-tertiary",
  },
  amber: {
    nodeBg: "bg-secondary text-white border-secondary shadow-sm shadow-secondary/25",
    stemBorder: "border-secondary/30",
    dot: "bg-secondary",
    label: "text-secondary",
  },
  violet: {
    nodeBg: "bg-violet-600 text-white border-violet-600 shadow-sm shadow-violet-600/25",
    stemBorder: "border-violet-400/40",
    dot: "bg-violet-600",
    label: "text-violet-700",
  },
};

export function HowItWorksSection() {
  return (
    <section className="border-b border-border/70 bg-card py-14 sm:py-20">
      <PageContainer className="space-y-12">
        {/* Centered Section Header */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="badge-indigo font-solaiman inline-block">
            যেভাবে কাজ করে
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-foreground font-solaiman">
            মাত্র চার ধাপে তৈরি ও প্রিন্ট করুন প্রশ্নপত্র
          </h2>
          <p className="text-sm sm:text-base text-on-surface-variant font-solaiman leading-relaxed">
            সহজ ৪টি ধাপ অনুসরণ করে কয়েক মিনিটেই আপনার প্রতিষ্ঠানের নামে প্রশ্নপত্র
            ও OMR শিট প্রস্তুত করুন।
          </p>
        </div>

        {/* Horizontal Tree View (Desktop) / Vertical Tree Timeline (Mobile) */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-0 lg:gap-6">
          {TREE_STEPS.map((step, index) => {
            const Icon = step.icon;
            const styles = TONE_MAP[step.tone];
            const isLastStep = index === TREE_STEPS.length - 1;

            return (
              <div
                key={step.number}
                className={cn(
                  "relative flex flex-col",
                  !isLastStep && "pb-8 lg:pb-0"
                )}
              >
                {/* Mobile Vertical Rail connecting steps */}
                {!isLastStep && (
                  <span
                    aria-hidden="true"
                    className="lg:hidden absolute left-[23px] top-12 bottom-0 w-[2px] bg-border"
                  />
                )}

                {/* Node Row + Desktop Horizontal Connector */}
                <div className="relative flex items-center gap-3">
                  <div
                    className={cn(
                      "relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border transition-transform hover:scale-105",
                      styles.nodeBg
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </div>

                  <div className="flex items-center gap-2 lg:flex-1">
                    <span
                      className={cn(
                        "text-xs font-black tracking-wide font-solaiman whitespace-nowrap",
                        styles.label
                      )}
                    >
                      ধাপ {step.number}
                    </span>

                    {/* Desktop Horizontal Tree Spine to Next Node */}
                    {!isLastStep && (
                      <div
                        aria-hidden="true"
                        className="hidden lg:flex flex-1 items-center pl-1 -mr-4"
                      >
                        <div className="h-[2px] w-full bg-gradient-to-r from-border via-primary/30 to-border" />
                        <ArrowRight className="h-3.5 w-3.5 text-primary/60 -ml-1 shrink-0" />
                      </div>
                    )}
                  </div>
                </div>

                {/* Vertical Trunk + Branching Leaves */}
                <div
                  className={cn(
                    "ml-[23px] border-l-2 pl-6 pt-3 mt-1 space-y-3",
                    styles.stemBorder
                  )}
                >
                  <div className="space-y-1">
                    <h3 className="text-lg font-black text-foreground font-solaiman leading-snug">
                      {step.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-on-surface-variant font-solaiman leading-relaxed">
                      {step.description}
                    </p>
                  </div>

                  {/* Tree Sub-Branches */}
                  <ul className="relative space-y-1.5 pt-1">
                    {step.branches.map((branch, bIdx) => {
                      const isLastBranch = bIdx === step.branches.length - 1;
                      return (
                        <li
                          key={branch}
                          className="relative pl-5 py-0.5 text-xs font-semibold text-foreground/90 font-solaiman flex items-center gap-2"
                        >
                          {/* Vertical branch trunk */}
                          <span
                            aria-hidden="true"
                            className={cn(
                              "absolute left-0 top-0 w-[1.5px] bg-border",
                              isLastBranch ? "h-3.5" : "bottom-0"
                            )}
                          />
                          {/* Horizontal branch arm */}
                          <span
                            aria-hidden="true"
                            className="absolute left-0 top-3.5 h-[1.5px] w-3.5 bg-border"
                          />
                          <span
                            aria-hidden="true"
                            className={cn("h-1.5 w-1.5 rounded-full shrink-0", styles.dot)}
                          />
                          <span>{branch}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>

        {/* Centered Bottom Action Button */}
        <div className="flex justify-center pt-2">
          <Link
            href="/services#question-papers"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-primary/25 bg-card px-5 py-2.5 text-sm font-bold text-primary shadow-xs hover:bg-primary hover:text-white hover:border-primary transition-all font-solaiman w-full sm:w-auto"
          >
            <span>প্রশ্নপত্র বিল্ডার বিস্তারিত দেখুন</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </PageContainer>
    </section>
  );
}
