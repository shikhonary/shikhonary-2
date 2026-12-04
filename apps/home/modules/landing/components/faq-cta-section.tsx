"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  CreditCard,
  FileText,
  HelpCircle,
  Layers,
  MessageSquare,
  ScanLine,
  Sparkles,
  Headphones,
} from "lucide-react";
import { openHomeSupportChat } from "@/modules/support/home-support-provider";
import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import {
  FAQ_CATEGORIES,
  FAQS_DATA,
  type FaqCategoryId,
  getTenantOnboardingUrl,
} from "@/lib/constants";
import { PageContainer } from "@/modules/layout/page-container";

const CATEGORY_META: Record<
  Exclude<FaqCategoryId, "all">,
  { label: string; icon: React.ComponentType<{ className?: string }>; badge: string }
> = {
  "paper-ai": {
    label: "প্রশ্নপত্র ও এআই",
    icon: FileText,
    badge: "bg-primary/10 text-primary border-primary/20",
  },
  "omr-exam": {
    label: "OMR ও অনলাইন পরীক্ষা",
    icon: ScanLine,
    badge: "bg-tertiary/10 text-tertiary border-tertiary/20",
  },
  "billing-team": {
    label: "ক্রেডিট, পেমেন্ট ও টিম",
    icon: CreditCard,
    badge: "bg-secondary/10 text-secondary border-secondary/20",
  },
};

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"] as const;

function toBnDigits(value: number, padZero = false): string {
  const str = padZero && value < 10 ? `0${value}` : String(value);
  return str.replace(/\d/g, (digit) => BN_DIGITS[Number(digit)] ?? digit);
}

export function FaqCtaSection() {
  const [activeCategory, setActiveCategory] = useState<FaqCategoryId>("all");
  const [openId, setOpenId] = useState<string | null>(FAQS_DATA[0]?.id ?? null);
  const [showAllInDefault, setShowAllInDefault] = useState(false);

  const categoryCounts = useMemo(() => {
    const counts: Record<FaqCategoryId, number> = {
      all: FAQS_DATA.length,
      "paper-ai": 0,
      "omr-exam": 0,
      "billing-team": 0,
    };
    for (const item of FAQS_DATA) {
      counts[item.category] += 1;
    }
    return counts;
  }, []);

  const filteredFaqs = useMemo(() => {
    if (activeCategory === "all") return FAQS_DATA;
    return FAQS_DATA.filter((item) => item.category === activeCategory);
  }, [activeCategory]);

  const visibleFaqs =
    activeCategory === "all" && !showAllInDefault
      ? filteredFaqs.slice(0, 6)
      : filteredFaqs;

  const hiddenCount =
    activeCategory === "all" && !showAllInDefault
      ? Math.max(0, filteredFaqs.length - 6)
      : 0;

  const handleSelectCategory = (catId: FaqCategoryId) => {
    setActiveCategory(catId);
    const nextList =
      catId === "all"
        ? FAQS_DATA
        : FAQS_DATA.filter((item) => item.category === catId);
    setOpenId(nextList[0]?.id ?? null);
  };

  return (
    <section className="overflow-x-hidden py-14 sm:py-20 bg-background">
      <PageContainer className="space-y-12 sm:space-y-16">
        {/* Centered Header (Unified with Landing Sections) */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="badge-indigo font-solaiman inline-flex items-center gap-1.5">
            <HelpCircle className="h-3.5 w-3.5" />
            সাধারণ জিজ্ঞাসা
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black leading-snug text-foreground font-solaiman">
            শিখনারী সম্পর্কে আপনার সব{" "}
            <span className="text-primary">প্রশ্নের উত্তর</span>
          </h2>
          <p className="text-sm sm:text-base text-on-surface-variant font-solaiman leading-relaxed">
            প্রশ্নপত্র তৈরি, এআই সহকারী, OMR স্ক্যানিং, অনলাইন পরীক্ষা কিংবা
            ক্রেডিট ও টিম—প্রয়োজনীয় সব প্রশ্নের স্পষ্ট উত্তর দেখে নিন।
          </p>
        </div>

        {/* Categorized FAQ Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left: Category Filter + Desktop Quick Support */}
          <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
            <div className="rounded-2xl border border-border bg-card p-3 sm:p-4 shadow-level-1 space-y-2.5">
              <p className="px-1 text-xs font-bold text-muted-foreground font-solaiman">
                বিষয় অনুযায়ী বাছাই করুন
              </p>
              <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
                {FAQ_CATEGORIES.map((cat) => {
                  const isActive = activeCategory === cat.id;
                  const IconComponent =
                    cat.id === "all" ? Layers : CATEGORY_META[cat.id].icon;

                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleSelectCategory(cat.id)}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition-all cursor-pointer border font-solaiman",
                        isActive
                          ? "border-primary bg-primary text-primary-foreground shadow-2xs"
                          : "border-border/70 bg-background/60 text-foreground hover:border-primary/35 hover:bg-primary/[0.03]"
                      )}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <IconComponent
                          className={cn(
                            "h-4 w-4 shrink-0",
                            isActive ? "text-primary-foreground" : "text-primary"
                          )}
                        />
                        <span className="text-xs sm:text-sm font-bold truncate">
                          {cat.label}
                        </span>
                      </span>
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-black",
                          isActive
                            ? "bg-white/20 text-primary-foreground"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        {toBnDigits(categoryCounts[cat.id])}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Desktop Help Card */}
            <div className="hidden lg:block rounded-2xl border border-primary/20 bg-primary/[0.03] p-5 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
                  <MessageSquare className="h-4 w-4" />
                </div>
                <div className="font-solaiman">
                  <p className="text-sm font-black text-foreground">
                    আরও কিছু জানার আছে?
                  </p>
                  <p className="text-xs text-muted-foreground">
                    সরাসরি আমাদের সাপোর্ট টিমের সাথে কথা বলুন
                  </p>
                </div>
              </div>
              <div className="flex flex-col gap-2 pt-1">
                <Button
                  type="button"
                  onClick={() => openHomeSupportChat({ topic: "GENERAL" })}
                  className="w-full rounded-xl font-bold font-solaiman bg-emerald-600 hover:bg-emerald-700 text-white justify-between cursor-pointer"
                >
                  <span>লাইভ চ্যাট শুরু করুন</span>
                  <Headphones className="h-4 w-4" />
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="w-full rounded-xl font-bold font-solaiman bg-card justify-between"
                >
                  <Link href="/contact">
                    <span>সহায়তা কেন্দ্রে যোগাযোগ করুন</span>
                    <ArrowRight className="h-4 w-4 text-primary" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>

          {/* Right: FAQ Accordions */}
          <div className="lg:col-span-8 space-y-3">
            {visibleFaqs.map((faq, idx) => {
              const isOpen = openId === faq.id;
              const meta = CATEGORY_META[faq.category];

              return (
                <div
                  key={faq.id}
                  className={cn(
                    "rounded-2xl border overflow-hidden transition-all",
                    isOpen
                      ? "border-primary/40 bg-primary/[0.02] shadow-level-1"
                      : "border-border bg-card hover:border-primary/25"
                  )}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenId(isOpen ? null : faq.id)}
                    className="w-full flex items-start sm:items-center justify-between gap-3 sm:gap-4 p-4 sm:p-5 text-left cursor-pointer"
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <span
                        className={cn(
                          "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-black font-solaiman transition-colors",
                          isOpen
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        {toBnDigits(idx + 1, true)}
                      </span>
                      <div className="min-w-0 space-y-1.5">
                        {activeCategory === "all" && (
                          <span
                            className={cn(
                              "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold font-solaiman",
                              meta.badge
                            )}
                          >
                            {meta.label}
                          </span>
                        )}
                        <p className="text-sm sm:text-base font-bold text-foreground font-solaiman leading-snug">
                          {faq.question}
                        </p>
                      </div>
                    </div>

                    <span
                      className={cn(
                        "mt-0.5 sm:mt-0 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-all",
                        isOpen
                          ? "border-primary/30 bg-primary/10 text-primary rotate-180"
                          : "border-border bg-background text-muted-foreground"
                      )}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-4 sm:px-5 sm:pb-5 sm:pl-15 pt-1 text-xs sm:text-sm text-on-surface-variant font-solaiman leading-relaxed">
                      <div className="border-t border-border/60 pt-3">
                        {faq.answer}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Show More / Less Toggle when viewing All */}
            {activeCategory === "all" && FAQS_DATA.length > 6 && (
              <div className="pt-2 flex justify-center sm:justify-start">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowAllInDefault((prev) => !prev)}
                  className="rounded-xl font-bold font-solaiman text-xs sm:text-sm px-5 h-10 bg-card hover:border-primary/40 hover:text-primary"
                >
                  {showAllInDefault
                    ? "সংক্ষিপ্ত তালিকা দেখুন"
                    : `আরও ${toBnDigits(hiddenCount)}টি প্রশ্ন দেখুন (মোট ${toBnDigits(FAQS_DATA.length)}টি)`}
                </Button>
              </div>
            )}

            {/* Mobile Support Card */}
            <div className="lg:hidden rounded-2xl border border-primary/20 bg-primary/[0.03] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
                  <MessageSquare className="h-4 w-4" />
                </div>
                <div className="font-solaiman">
                  <p className="text-sm font-black text-foreground">
                    আরও কিছু জানার আছে?
                  </p>
                  <p className="text-xs text-muted-foreground">
                    সরাসরি আমাদের সাপোর্ট টিমের সাথে যোগাযোগ করুন
                  </p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                <Button
                  type="button"
                  onClick={() => openHomeSupportChat({ topic: "GENERAL" })}
                  className="w-full sm:w-auto rounded-xl font-bold font-solaiman bg-emerald-600 hover:bg-emerald-700 text-white gap-2 cursor-pointer"
                >
                  <Headphones className="h-4 w-4" />
                  <span>লাইভ চ্যাট</span>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="w-full sm:w-auto rounded-xl font-bold font-solaiman bg-card"
                >
                  <Link href="/contact">সহায়তা কেন্দ্রে যোগাযোগ করুন</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Final Conversion CTA Banner */}
        <div className="relative overflow-hidden rounded-3xl bg-primary px-5 py-9 sm:px-10 sm:py-12 lg:px-12 lg:py-14 text-primary-foreground shadow-level-2">
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 left-10 h-56 w-56 rounded-full bg-secondary/20 blur-3xl" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold font-solaiman">
                <Sparkles className="h-3.5 w-3.5" />
                <span>১ মিনিটেই ডিজিটাল পোর্টাল চালু করুন</span>
              </div>
              <h2 className="text-xl sm:text-3xl font-black font-solaiman leading-snug">
                আজই শুরু করুন আপনার প্রতিষ্ঠানের আধুনিক পরীক্ষা ব্যবস্থাপনা
              </h2>
              <p className="text-xs sm:text-base text-primary-foreground/85 font-solaiman leading-relaxed">
                প্রশ্ন তৈরি থেকে শুরু করে OMR স্ক্যান ও অনলাইন পরীক্ষা — সবকিছুর
                পূর্ণ নিয়ন্ত্রণ রাখুন এক জায়গায়।
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              <Button
                asChild
                size="lg"
                className="rounded-xl bg-white text-primary hover:bg-white/90 font-black font-solaiman h-11 sm:h-12 px-6 justify-center"
              >
                <a
                  href={getTenantOnboardingUrl()}
                  className="flex items-center justify-center gap-2"
                >
                  <span>ফ্রি অ্যাকাউন্ট খুলুন</span>
                  <ArrowRight className="h-4 w-4" />
                </a>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="rounded-xl border-white/30 bg-transparent text-white hover:bg-white/10 font-bold font-solaiman h-11 sm:h-12 px-6 justify-center"
              >
                <Link href="/pricing">মূল্যতালিকা দেখুন</Link>
              </Button>
            </div>
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
