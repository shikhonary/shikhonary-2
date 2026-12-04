"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Quote, Star } from "lucide-react";
import { cn } from "@workspace/ui/lib/utils";
import { PageContainer } from "@/modules/layout/page-container";

interface TestimonialItem {
  id: string;
  name: string;
  role: string;
  institution: string;
  location: string;
  serviceTag: string;
  quote: string;
  initials: string;
  accent: "indigo" | "teal" | "amber";
}

const TESTIMONIALS: TestimonialItem[] = [
  {
    id: "t1",
    name: "মাহবুবুর রহমান",
    role: "সহকারী শিক্ষক (গণিত)",
    institution: "সবুজবাগ আদর্শ উচ্চ বিদ্যালয়",
    location: "ঢাকা",
    serviceTag: "প্রশ্নপত্র বিল্ডার",
    quote:
      "আগে অর্ধ-বার্ষিক বা সাপ্তাহিক পরীক্ষার গণিত প্রশ্ন টাইপ ও ফরম্যাট করতে কম্পিউটার দোকানে ঘণ্টার পর ঘণ্টা বসে থাকতে হতো। এখন শিখনারী থেকে নিজেই ১০ মিনিটে সমীকরণসহ A4 প্রশ্নপত্র বের করে ফেলতে পারি।",
    initials: "মর",
    accent: "indigo",
  },
  {
    id: "t2",
    name: "ফারহানা ইয়াসমিন",
    role: "পরিচালক",
    institution: "দিগন্ত একাডেমিক কোচিং",
    location: "চট্টগ্রাম",
    serviceTag: "OMR ইভ্যালুয়েটর",
    quote:
      "প্রতি শুক্রবার ৩০০ শিক্ষার্থীর মডেল টেস্ট নেওয়ার পর OMR খাতা দেখাই ছিল সবচেয়ে বড় চাপ। এখন মোবাইল ক্যামেরা ও PDF স্ক্যান দিয়ে কয়েক মিনিটেই নির্ভুল মেধা তালিকা হাতে পাই।",
    initials: "ফই",
    accent: "teal",
  },
  {
    id: "t3",
    name: "রাশেদুল ইসলাম",
    role: "অধ্যক্ষ",
    institution: "উদয়ন মডেল কলেজ",
    location: "রাজশাহী",
    serviceTag: "অনলাইন পরীক্ষা ও টিম",
    quote:
      "আমাদের সব বিষয়ের শিক্ষকরা একই পোর্টালে নিজ নিজ দায়িত্বে প্রশ্ন তৈরি করছেন। আর অনলাইন পরীক্ষার ট্যাব-সুইচ নিয়ন্ত্রণ ও তাৎক্ষণিক ফলাফল শিক্ষার্থীরাও খুব পছন্দ করছে।",
    initials: "রই",
    accent: "amber",
  },
  {
    id: "t4",
    name: "সাদিয়া আফরিন",
    role: "ইংরেজি প্রভাষক",
    institution: "জালালাবাদ প্রি-ক্যাডেট স্কুল",
    location: "সিলেট",
    serviceTag: "প্রশ্ন ব্যাংক ও AI",
    quote:
      "অধ্যায়ভিত্তিক প্রশ্ন ব্যাংক আর ‘অথবা’ প্রশ্ন যোগ করার সুবিধা আমার প্রতিদিনের প্রস্তুতিকে অনেক সহজ করেছে। ক/খ/গ/ঘ আলাদা সেট বানানোও এখন এক ক্লিকের কাজ।",
    initials: "সা",
    accent: "indigo",
  },
  {
    id: "t5",
    name: "তানভীর আহমেদ",
    role: "প্রতিষ্ঠাতা",
    institution: "প্রত্যয় সায়েন্স একাডেমি",
    location: "খুলনা",
    serviceTag: "ক্রেডিট ও ক্যালকুলেটর",
    quote:
      "এখানে কোনো লুকানো খরচ নেই—প্রতিটি প্রশ্নপত্রে কত ক্রেডিট লাগবে তা আগেই হিসাব করে নেওয়া যায়। ছোট ব্যাচ থেকে বড় মডেল টেস্ট সব ক্ষেত্রেই খরচ বেশ সাশ্রয়ী।",
    initials: "তা",
    accent: "teal",
  },
  {
    id: "t6",
    name: "কামরুল হাসান",
    role: "প্রধান শিক্ষক",
    institution: "ময়নামতি পাবলিক স্কুল",
    location: "কুমিল্লা",
    serviceTag: "প্রিন্ট-রেডি PDF",
    quote:
      "প্রতিষ্ঠানের লোগো ও ঠিকানাসহ ১ পাতায় ২ কপি প্রিন্ট লেআউট ব্যবহার করে আমাদের কাগজ ও প্রিন্টিং খরচ অনেক কমেছে। বাংলা ফন্টও ছাপায় খুব পরিষ্কার আসে।",
    initials: "কহ",
    accent: "amber",
  },
];

const ACCENT_CLASSES = {
  indigo: {
    avatar: "bg-primary/10 text-primary border-primary/20",
    tag: "badge-indigo",
  },
  teal: {
    avatar: "bg-tertiary/10 text-tertiary border-tertiary/20",
    tag: "badge-teal",
  },
  amber: {
    avatar: "bg-secondary/10 text-secondary border-secondary/20",
    tag: "badge-xp",
  },
};

export function TestimonialsSection() {
  const trackRef = useRef<HTMLDivElement>(null);
  const pauseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const programmaticScrollRef = useRef(false);
  const programmaticTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [visibleCount, setVisibleCount] = useState(1);
  const [isPaused, setIsPaused] = useState(false);

  const maxIndex = Math.max(0, TESTIMONIALS.length - visibleCount);
  const totalSteps = maxIndex + 1;

  // Responsive step calculation (mobile: 1 card, tablet: 2 cards, desktop: 3 cards)
  useEffect(() => {
    const updateVisibleCount = () => {
      const width = window.innerWidth;
      const count = width >= 1024 ? 3 : width >= 640 ? 2 : 1;
      setVisibleCount(count);
      setActiveIndex((prev) => Math.min(prev, Math.max(0, TESTIMONIALS.length - count)));
    };

    updateVisibleCount();
    window.addEventListener("resize", updateVisibleCount);
    return () => window.removeEventListener("resize", updateVisibleCount);
  }, []);

  useEffect(() => {
    return () => {
      if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
      if (programmaticTimerRef.current) clearTimeout(programmaticTimerRef.current);
    };
  }, []);

  const pauseTemporarily = useCallback((durationMs = 3000) => {
    setIsPaused(true);
    if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
    pauseTimerRef.current = setTimeout(() => {
      setIsPaused(false);
    }, durationMs);
  }, []);

  const scrollToIndex = useCallback(
    (index: number) => {
      const container = trackRef.current;
      if (!container) return;

      const stepCount = maxIndex + 1;
      const normalized = ((index % stepCount) + stepCount) % stepCount;
      const child = container.children[normalized] as HTMLElement | undefined;
      if (!child) return;

      const maxScrollLeft = Math.max(0, container.scrollWidth - container.clientWidth);
      const targetLeft = Math.min(child.offsetLeft, maxScrollLeft);

      programmaticScrollRef.current = true;
      if (programmaticTimerRef.current) clearTimeout(programmaticTimerRef.current);
      programmaticTimerRef.current = setTimeout(() => {
        programmaticScrollRef.current = false;
      }, 450);

      container.scrollTo({
        left: targetLeft,
        behavior: "smooth",
      });
      setActiveIndex(normalized);
    },
    [maxIndex]
  );

  const handleNext = useCallback(() => {
    const nextIdx = activeIndex >= maxIndex ? 0 : activeIndex + 1;
    scrollToIndex(nextIdx);
  }, [activeIndex, maxIndex, scrollToIndex]);

  const handlePrev = useCallback(() => {
    const prevIdx = activeIndex <= 0 ? maxIndex : activeIndex - 1;
    scrollToIndex(prevIdx);
  }, [activeIndex, maxIndex, scrollToIndex]);

  // Auto-play on both mobile & desktop viewports (pauses on hover/touch/focus)
  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      handleNext();
    }, 4000);
    return () => clearInterval(timer);
  }, [isPaused, handleNext]);

  // Sync activeIndex when user manually swipes or scrolls
  const handleScroll = () => {
    if (programmaticScrollRef.current) return;
    const container = trackRef.current;
    if (!container) return;

    const scrollLeft = container.scrollLeft;
    let closestIdx = 0;
    let closestDist = Infinity;

    for (let i = 0; i <= maxIndex; i++) {
      const child = container.children[i] as HTMLElement | undefined;
      if (!child) continue;
      const dist = Math.abs(child.offsetLeft - scrollLeft);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = i;
      }
    }
    setActiveIndex(closestIdx);
  };

  return (
    <section className="overflow-x-hidden border-b border-border/70 bg-card py-14 sm:py-20">
      <PageContainer className="space-y-8 sm:space-y-10">
        {/* Centered Header */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="badge-xp font-solaiman inline-flex items-center gap-1.5">
            <Star className="h-3.5 w-3.5 fill-secondary text-secondary" />
            শিক্ষক ও প্রতিষ্ঠানের মতামত
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black leading-snug text-foreground font-solaiman">
            যাঁদের আস্থায় এগিয়ে যাচ্ছে{" "}
            <span className="text-primary">শিখনারী</span>
          </h2>
          <p className="text-sm sm:text-base text-on-surface-variant font-solaiman leading-relaxed">
            ব্যক্তিগত শিক্ষক থেকে শুরু করে কোচিং সেন্টার ও কলেজ—প্রতিদিনের
            মূল্যায়ন ও প্রশ্নপত্র প্রস্তুতিতে শিখনারী যেভাবে সাহায্য করছে।
          </p>
        </div>

        {/* Auto-Play Carousel (Mobile 1-up + Tablet 2-up + Desktop 3-up) */}
        <div
          className="w-full min-w-0 space-y-5"
          onMouseEnter={() => {
            if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
            setIsPaused(true);
          }}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={() => {
            if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
            setIsPaused(true);
          }}
          onTouchEnd={() => pauseTemporarily(3000)}
          onFocusCapture={() => {
            if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
            setIsPaused(true);
          }}
          onBlurCapture={() => setIsPaused(false)}
        >
          <div
            ref={trackRef}
            onScroll={handleScroll}
            className="relative flex w-full min-w-0 gap-4 sm:gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar pb-1 touch-pan-x"
          >
            {TESTIMONIALS.map((item) => {
              const styles = ACCENT_CLASSES[item.accent];
              return (
                <article
                  key={item.id}
                  className="basis-full sm:basis-[calc(50%-0.625rem)] lg:basis-[calc(33.333333%-0.833333rem)] shrink-0 min-w-0 snap-start rounded-3xl border border-border bg-background p-5 sm:p-6 shadow-level-1 flex flex-col justify-between space-y-4 sm:space-y-5 transition-colors hover:border-primary/35"
                >
                  <div className="space-y-3.5 sm:space-y-4">
                    {/* Top Row: Stars + Service Badge */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div
                        className="flex items-center gap-0.5 text-secondary shrink-0"
                        aria-label="৫ স্টার রেটিং"
                      >
                        {[0, 1, 2, 3, 4].map((star) => (
                          <Star
                            key={star}
                            className="h-3.5 w-3.5 fill-secondary text-secondary"
                          />
                        ))}
                      </div>
                      <span
                        className={cn(
                          styles.tag,
                          "font-solaiman max-w-full truncate"
                        )}
                      >
                        {item.serviceTag}
                      </span>
                    </div>

                    {/* Quote */}
                    <div className="relative space-y-2">
                      <Quote className="h-5 w-5 text-primary/25" />
                      <p className="text-xs sm:text-sm text-foreground/90 font-solaiman leading-relaxed break-words">
                        “{item.quote}”
                      </p>
                    </div>
                  </div>

                  {/* Author */}
                  <div className="flex items-center gap-3 pt-4 border-t border-border/70">
                    <div
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-xs font-black font-solaiman",
                        styles.avatar
                      )}
                    >
                      {item.initials}
                    </div>
                    <div className="min-w-0 flex-1 font-solaiman">
                      <p className="text-sm font-black text-foreground truncate">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-muted-foreground line-clamp-2 leading-snug">
                        {item.role} • {item.institution}, {item.location}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Carousel Controls (Prev / Dots / Next) */}
          <div className="flex items-center justify-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => {
                pauseTemporarily(4000);
                handlePrev();
              }}
              aria-label="পূর্ববর্তী মতামত"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-background text-foreground hover:border-primary/40 hover:text-primary transition-colors cursor-pointer shadow-2xs"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-1.5">
              {Array.from({ length: totalSteps }).map((_, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      pauseTemporarily(4000);
                      scrollToIndex(idx);
                    }}
                    aria-label={`মতামত স্লাইড ${idx + 1}`}
                    className={cn(
                      "h-2 rounded-full transition-all cursor-pointer",
                      isActive
                        ? "w-6 bg-primary"
                        : "w-2 bg-border hover:bg-primary/40"
                    )}
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                pauseTemporarily(4000);
                handleNext();
              }}
              aria-label="পরবর্তী মতামত"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-background text-foreground hover:border-primary/40 hover:text-primary transition-colors cursor-pointer shadow-2xs"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
