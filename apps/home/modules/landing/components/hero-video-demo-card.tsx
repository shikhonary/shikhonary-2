"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Play,
  ExternalLink,
  Sparkles,
  FileText,
  Layers,
  ScanLine,
  X,
  Video,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import {
  DEFAULT_HERO_PLACEHOLDER_VIDEO_URL,
  HERO_DEMO_VIDEO_URL,
  TRIAL_APP_URL,
} from "@/lib/constants";

const BUILDER_VIDEO_CHAPTERS = [
  {
    time: "০০:০০",
    title: "এনসিটিবি প্রশ্ন ব্যাংক থেকে বাছাই",
    desc: "শ্রেণি, বিষয়, অধ্যায় ও ৩০+ প্রশ্ন ফরম্যাট ফিল্টার করে প্রশ্ন নির্বাচন।",
  },
  {
    time: "০০:১৫",
    title: "লাইভ A4 ক্যানভাস ও কাস্টম হেডার",
    desc: "প্রতিষ্ঠানের নাম, লোগো, পূর্ণমান, সময় ও ড্র্যাগ-অ্যান্ড-ড্রপ বিন্যাস।",
  },
  {
    time: "০০:৩০",
    title: "এআই সহায়ক ও OMR কনফিগারেশন",
    desc: "এআই দিয়ে নতুন প্রশ্ন যোগ করা এবং প্রশ্নপত্র-সংযুক্ত OMR শিট সেটআপ।",
  },
  {
    time: "০০:৪৫",
    title: "মাল্টি-সেট ও প্রিন্ট-রেডি PDF এক্সপোর্ট",
    desc: "এক ক্লিকে ক/খ/গ/ঘ সেট ও উত্তরপত্রসহ ছাপার উপযোগী PDF ডাউনলোড।",
  },
];

function isExternalUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

function isDirectVideoFile(url: string): boolean {
  return /\.(mp4|webm|ogg)(\?.*)?$/i.test(url);
}

export function HeroVideoDemoCard() {
  const hasLiveVideo = HERO_DEMO_VIDEO_URL.length > 0;
  const isPlaceholderVideo =
    HERO_DEMO_VIDEO_URL === DEFAULT_HERO_PLACEHOLDER_VIDEO_URL;
  const [isPlaying, setIsPlaying] = useState(hasLiveVideo);
  const [activeChapter, setActiveChapter] = useState(0);

  const trialIsExternal = isExternalUrl(TRIAL_APP_URL);

  return (
    <div className="relative rounded-3xl border border-border bg-card p-4 sm:p-5 shadow-level-2 space-y-4">
      {/* Studio Window Top Bar */}
      <div className="flex items-center justify-between border-b border-border pb-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          </div>
          <span className="text-xs font-bold text-foreground font-solaiman truncate ml-1">
            প্রশ্নপত্র বিল্ডার — ভিডিও ডেমো
          </span>
        </div>

        <span className="badge-teal font-solaiman shrink-0 inline-flex items-center gap-1">
          <Video className="h-3 w-3" />
          {isPlaceholderVideo
            ? "ডেমো প্রিভিউ"
            : hasLiveVideo
              ? "ভিডিও গাইড"
              : "০১:০০ প্রিভিউ"}
        </span>
      </div>

      {/* 16:9 Video / Placeholder Stage */}
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-border bg-background">
        {isPlaying && hasLiveVideo ? (
          isDirectVideoFile(HERO_DEMO_VIDEO_URL) ? (
            <video
              src={HERO_DEMO_VIDEO_URL}
              controls
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              className="h-full w-full object-cover bg-slate-950"
            />
          ) : (
            <iframe
              src={HERO_DEMO_VIDEO_URL}
              title="শিখনারী প্রশ্নপত্র বিল্ডার ভিডিও ডেমো"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full border-0"
            />
          )
        ) : isPlaying && !hasLiveVideo ? (
          /* Interactive Placeholder Video State */
          <div className="flex h-full w-full flex-col justify-between bg-card p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 border-b border-border pb-2.5">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-2 w-2 rounded-full bg-primary animate-pulse" />
                <span className="text-xs font-black text-primary font-solaiman">
                  প্লেসহোল্ডার ভিডিও ওয়াকথ্রু (শীঘ্রই পূর্ণাঙ্গ ভিডিও যুক্ত হচ্ছে)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsPlaying(false)}
                aria-label="বন্ধ করুন"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 my-auto py-2">
              {BUILDER_VIDEO_CHAPTERS.map((chapter, idx) => {
                const active = activeChapter === idx;
                return (
                  <button
                    key={chapter.time}
                    type="button"
                    onClick={() => setActiveChapter(idx)}
                    className={
                      active
                        ? "rounded-xl border border-primary/40 bg-accent/60 p-2.5 text-left transition-all cursor-pointer"
                        : "rounded-xl border border-border bg-background p-2.5 text-left hover:border-primary/30 transition-all cursor-pointer"
                    }
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-black text-primary font-solaiman">
                        {chapter.time}
                      </span>
                      {active && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-tertiary shrink-0" />
                      )}
                    </div>
                    <p className="text-xs font-bold text-foreground font-solaiman mt-0.5">
                      {chapter.title}
                    </p>
                    <p className="text-[11px] text-muted-foreground font-solaiman line-clamp-2 mt-0.5">
                      {chapter.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between text-[11px] text-muted-foreground font-solaiman border-t border-border pt-2">
              <span>ধাপ {activeChapter + 1} / ৪ — রিয়েল বিল্ডার প্রিভিউ</span>
              <span>ভিডিও ফাইল যুক্ত হলে এখানেই প্লে হবে</span>
            </div>
          </div>
        ) : (
          /* Stylized Builder Poster + Play Trigger */
          <div className="relative h-full w-full p-3 sm:p-4 flex flex-col justify-between bg-gradient-to-br from-background via-card to-accent/40">
            {/* Miniature 3-Panel Studio Background (representing actual question-paper-builder) */}
            <div className="grid grid-cols-12 gap-2 h-full opacity-90 select-none pointer-events-none">
              {/* Left Picker Panel */}
              <div className="col-span-3 rounded-xl border border-border bg-card p-2 space-y-1.5 hidden sm:block">
                <div className="h-2.5 w-16 rounded bg-primary/20" />
                <div className="h-5 w-full rounded-md bg-background border border-border" />
                <div className="space-y-1 pt-1">
                  <div className="h-8 rounded-lg bg-accent/70 border border-primary/20 p-1.5">
                    <div className="h-1.5 w-3/4 rounded bg-primary/40" />
                    <div className="h-1.5 w-1/2 rounded bg-muted-foreground/30 mt-1" />
                  </div>
                  <div className="h-8 rounded-lg bg-background border border-border p-1.5">
                    <div className="h-1.5 w-2/3 rounded bg-foreground/20" />
                    <div className="h-1.5 w-1/2 rounded bg-muted-foreground/25 mt-1" />
                  </div>
                  <div className="h-8 rounded-lg bg-background border border-border p-1.5">
                    <div className="h-1.5 w-4/5 rounded bg-foreground/20" />
                    <div className="h-1.5 w-2/5 rounded bg-muted-foreground/25 mt-1" />
                  </div>
                </div>
              </div>

              {/* Center A4 Builder Canvas */}
              <div className="col-span-12 sm:col-span-6 rounded-xl border border-border bg-white p-3 shadow-xs flex flex-col justify-between">
                <div className="space-y-1.5 border-b border-border pb-2 text-center">
                  <div className="mx-auto h-2.5 w-28 rounded bg-foreground/75" />
                  <div className="mx-auto h-2 w-20 rounded bg-muted-foreground/40" />
                </div>
                <div className="space-y-2 my-auto py-2">
                  <div className="rounded-lg border border-border/80 bg-background/60 p-2 space-y-1">
                    <div className="h-2 w-5/6 rounded bg-foreground/50" />
                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                      <div className="h-1.5 rounded bg-muted-foreground/35" />
                      <div className="h-1.5 rounded bg-primary/45" />
                    </div>
                  </div>
                  <div className="rounded-lg border border-border/80 bg-background/60 p-2 space-y-1">
                    <div className="h-2 w-4/5 rounded bg-foreground/50" />
                    <div className="h-1.5 w-3/5 rounded bg-muted-foreground/30" />
                  </div>
                </div>
                <div className="flex items-center justify-between text-[10px] text-muted-foreground font-solaiman border-t border-border/70 pt-1.5">
                  <span>A4 প্রিন্ট ক্যানভাস</span>
                  <span>সেট: ক</span>
                </div>
              </div>

              {/* Right Settings / AI / OMR Panel */}
              <div className="col-span-3 rounded-xl border border-border bg-card p-2 space-y-1.5 hidden sm:block">
                <div className="h-2.5 w-14 rounded bg-tertiary/25" />
                <div className="rounded-lg border border-border bg-background p-1.5 space-y-1">
                  <div className="h-1.5 w-10 rounded bg-foreground/30" />
                  <div className="h-3 w-full rounded bg-muted" />
                </div>
                <div className="rounded-lg border border-border bg-background p-1.5 space-y-1">
                  <div className="h-1.5 w-12 rounded bg-secondary/40" />
                  <div className="h-5 w-full rounded bg-secondary/15" />
                </div>
                <div className="rounded-lg border border-border bg-background p-1.5 space-y-1">
                  <div className="h-1.5 w-10 rounded bg-primary/40" />
                  <div className="h-3 w-3/4 rounded bg-primary/15" />
                </div>
              </div>
            </div>

            {/* Center Play Overlay */}
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/35 backdrop-blur-[1.5px] p-4 text-center">
              <button
                type="button"
                onClick={() => setIsPlaying(true)}
                aria-label="ভিডিও ডেমো প্লে করুন"
                className="group flex h-16 w-16 items-center justify-center rounded-full bg-primary text-white shadow-lg shadow-primary/30 transition-transform hover:scale-105 active:scale-95 cursor-pointer"
              >
                <Play className="h-7 w-7 fill-white ml-0.5" />
              </button>
              <div className="mt-3 rounded-full border border-border bg-card/95 px-3.5 py-1 shadow-xs">
                <p className="text-xs font-bold text-foreground font-solaiman">
                  প্রশ্নপত্র বিল্ডারের সম্পূর্ণ ভিডিও দেখুন
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Key Studio Highlights Strip */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl border border-border bg-background px-2.5 py-2">
          <FileText className="h-4 w-4 text-primary mx-auto" />
          <p className="text-[11px] font-bold text-foreground font-solaiman mt-1">
            A4 ক্যানভাস
          </p>
        </div>
        <div className="rounded-xl border border-border bg-background px-2.5 py-2">
          <Sparkles className="h-4 w-4 text-secondary mx-auto" />
          <p className="text-[11px] font-bold text-foreground font-solaiman mt-1">
            এআই ও প্রশ্ন ব্যাংক
          </p>
        </div>
        <div className="rounded-xl border border-border bg-background px-2.5 py-2">
          <ScanLine className="h-4 w-4 text-tertiary mx-auto" />
          <p className="text-[11px] font-bold text-foreground font-solaiman mt-1">
            সেট ও OMR
          </p>
        </div>
      </div>

      {/* Trial App Link Button */}
      <div className="rounded-2xl border border-primary/25 bg-accent/45 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-black text-primary font-solaiman">
            <Layers className="h-3.5 w-3.5" />
            <span>আসল বিল্ডার নিজে চালিয়ে দেখুন</span>
          </div>
          <p className="text-[11px] text-on-surface-variant font-solaiman">
            ট্রায়াল অ্যাপে সরাসরি প্রশ্নপত্র তৈরি ও ফরম্যাটিং পরীক্ষা করুন
          </p>
        </div>

        <Button
          asChild
          className="rounded-xl bg-primary hover:bg-primary/90 text-white font-bold font-solaiman h-10 px-4 shrink-0 shadow-xs shadow-primary/25"
        >
          {trialIsExternal ? (
            <a
              href={TRIAL_APP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5"
            >
              <span>ট্রায়াল অ্যাপ চালু করুন</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : (
            <Link href={TRIAL_APP_URL} className="flex items-center gap-1.5">
              <span>ট্রায়াল অ্যাপ চালু করুন</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </Button>
      </div>
    </div>
  );
}
