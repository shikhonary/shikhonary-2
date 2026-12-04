"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Flag,
  Globe,
  KeyRound,
  Lock,
  MonitorCheck,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wifi,
} from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import { toBengaliDigits } from "@workspace/utils";
import { getTenantOnboardingUrl } from "@/lib/constants";
import { PageContainer } from "@/modules/layout/page-container";

const SAMPLE_EXAM_OPTIONS = [
  { label: "ক", text: "৮ চরণ" },
  { label: "খ", text: "১০ চরণ" },
  { label: "গ", text: "১২ চরণ" },
  { label: "ঘ", text: "১৬ চরণ" },
];

const LIVE_MONITOR_ROWS = [
  { name: "নাবিলা তাসনিম", answered: "২২/২৫", switches: "০/৩", status: "জমা দিয়েছে", score: "২১.৫" },
  { name: "সাদমান সাকিব", answered: "১৮/২৫", switches: "০/৩", status: "চলমান", score: "—" },
  { name: "মেহজাবিন আক্তার", answered: "২৪/২৫", switches: "১/৩", status: "জমা দিয়েছে", score: "২৩.০" },
  { name: "তানভীর আহমেদ", answered: "১৫/২৫", switches: "০/৩", status: "চলমান", score: "—" },
];

const PILLARS = [
  {
    icon: KeyRound,
    title: "লগইন ছাড়াই কোড জয়েন",
    desc: "লিংক বা কোড ও পাসকোডেই সহজ প্রবেশ।",
  },
  {
    icon: ShieldCheck,
    title: "অ্যান্টি-চিটিং সুরক্ষা",
    desc: "ফুলস্ক্রিন, কপি-পেস্ট ও ট্যাব-সুইচ সীমা।",
  },
  {
    icon: Wifi,
    title: "সেশন অটো-সিঙ্ক",
    desc: "নেট কাটলেও উত্তর ও সময় সুরক্ষিত।",
  },
  {
    icon: Award,
    title: "তাৎক্ষণিক মেরিট",
    desc: "জমা দেওয়ার সাথেই স্কোর ও লিডারবোর্ড।",
  },
];

export function OnlineExamSection() {
  const [selectedOption, setSelectedOption] = useState<string>("খ");
  const [isFlagged, setIsFlagged] = useState<boolean>(false);

  return (
    <section className="border-b border-border/70 bg-card py-14 sm:py-20">
      <PageContainer className="space-y-10 sm:space-y-12">
        {/* Centered Section Header */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="badge-teal font-solaiman inline-flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5" />
              অনলাইন পরীক্ষা
            </span>
            <span className="badge-indigo font-solaiman inline-flex items-center gap-1">
              <ShieldCheck className="h-3 w-3" />
              নিরাপদ ও অটো-গ্রেডেড
            </span>
          </div>

          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black leading-snug text-foreground font-solaiman">
            যেকোনো ডিভাইসে নিরাপদ ও{" "}
            <span className="text-primary">স্মার্ট অনলাইন পরীক্ষা</span>
          </h2>

          <p className="text-sm sm:text-base text-on-surface-variant font-solaiman leading-relaxed">
            একই সাথে দেখুন শিক্ষকের লাইভ মনিটরিং কন্ট্রোল এবং শিক্ষার্থীর মোবাইল
            পরীক্ষাকক্ষ—যেখানে প্রতিটি উত্তর তাৎক্ষণিক সংরক্ষিত ও মূল্যায়িত হয়।
          </p>
        </div>

        {/* Dual-Role Split Showcase: Teacher Monitor Panel <-> Student Mobile Exam Room */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Left: Teacher Control & Live Monitor Browser Window */}
          <div className="lg:col-span-7 flex flex-col justify-between rounded-3xl border border-border bg-background p-5 sm:p-6 shadow-level-2 space-y-5">
            {/* Browser Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3.5">
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                </div>
                <span className="text-xs font-black text-foreground font-solaiman truncate ml-1">
                  শিক্ষক প্যানেল • লাইভ পরীক্ষা মনিটর
                </span>
              </div>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-black text-emerald-700 font-solaiman">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
                চলমান পরীক্ষা
              </span>
            </div>

            {/* Active Exam Rule Strip */}
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold font-solaiman">
              <span className="rounded-lg border border-border bg-card px-2.5 py-1 inline-flex items-center gap-1 text-foreground">
                <Lock className="h-3 w-3 text-primary" />
                পাসকোড ও ফুলস্ক্রিন চালু
              </span>
              <span className="rounded-lg border border-border bg-card px-2.5 py-1 inline-flex items-center gap-1 text-foreground">
                <MonitorCheck className="h-3 w-3 text-tertiary" />
                কপি-পেস্ট ও ট্যাব-সুইচ (৩ বার) সীমিত
              </span>
              <span className="rounded-lg border border-border bg-card px-2.5 py-1 inline-flex items-center gap-1 text-foreground">
                <Clock className="h-3 w-3 text-secondary" />
                সময়: ৩০ মিনিট • নেগেটিভ: ০.২৫
              </span>
            </div>

            {/* Live Monitor Table */}
            <div className="rounded-2xl border border-border bg-card overflow-hidden flex-1">
              <div className="px-4 py-2.5 border-b border-border bg-muted/35 flex items-center justify-between text-xs font-solaiman">
                <span className="font-black text-foreground inline-flex items-center gap-1.5">
                  <Activity className="h-3.5 w-3.5 text-emerald-600" />
                  অংশগ্রহণকারী শিক্ষার্থীদের লাইভ অবস্থা
                </span>
                <span className="text-[11px] font-bold text-primary">
                  মোট {toBengaliDigits(42)} জন
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-solaiman">
                  <thead className="bg-background text-on-surface-variant border-b border-border">
                    <tr>
                      <th className="px-3.5 py-2.5 font-bold">শিক্ষার্থী</th>
                      <th className="px-3.5 py-2.5 font-bold">উত্তর দিয়েছে</th>
                      <th className="px-3.5 py-2.5 font-bold">ট্যাব-সুইচ</th>
                      <th className="px-3.5 py-2.5 font-bold">অবস্থা</th>
                      <th className="px-3.5 py-2.5 font-bold">নম্বর</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border bg-card">
                    {LIVE_MONITOR_ROWS.map((row) => (
                      <tr key={row.name}>
                        <td className="px-3.5 py-2.5 font-semibold text-foreground">
                          {row.name}
                        </td>
                        <td className="px-3.5 py-2.5">{row.answered}</td>
                        <td className="px-3.5 py-2.5 text-muted-foreground">
                          {row.switches}
                        </td>
                        <td className="px-3.5 py-2.5">
                          <span
                            className={
                              row.status === "চলমান"
                                ? "badge-indigo"
                                : "badge-teal"
                            }
                          >
                            {row.status}
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5 font-black text-primary">
                          {row.score}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Bottom Summary Strip */}
            <div className="grid grid-cols-3 gap-2.5 text-center font-solaiman">
              <div className="rounded-xl border border-border bg-card p-2.5">
                <p className="text-base font-black text-primary">
                  {toBengaliDigits(28)} জন
                </p>
                <p className="text-[11px] text-muted-foreground">জমা সম্পন্ন</p>
              </div>
              <div className="rounded-xl border border-border bg-card p-2.5">
                <p className="text-base font-black text-tertiary">
                  {toBengaliDigits(21.8)}
                </p>
                <p className="text-[11px] text-muted-foreground">গড় নম্বর</p>
              </div>
              <div className="rounded-xl border border-border bg-card p-2.5">
                <p className="text-base font-black text-secondary">
                  {toBengaliDigits(10)} সেকেন্ড
                </p>
                <p className="text-[11px] text-muted-foreground">অটো রিফ্রেশ</p>
              </div>
            </div>
          </div>

          {/* Right: Student Mobile Exam Room Mockup */}
          <div className="lg:col-span-5 flex items-center justify-center">
            <div className="w-full max-w-sm rounded-[2rem] border-4 border-foreground/15 bg-card p-4 sm:p-5 shadow-level-2 space-y-4">
              {/* Mobile Notch + Role Pill */}
              <div className="flex items-center justify-between border-b border-border pb-3">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-black text-foreground font-solaiman">
                  <Smartphone className="h-3.5 w-3.5 text-primary" />
                  শিক্ষার্থীর মোবাইল স্ক্রিন
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-black text-primary font-solaiman">
                  <Clock className="h-3 w-3" />
                  ২৪:১৮
                </span>
              </div>

              {/* Exam Sync & Progress Strip */}
              <div className="flex items-center justify-between text-[11px] font-solaiman">
                <span className="badge-indigo">প্রশ্ন ১২ / ২৫</span>
                <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  অটো-সিঙ্কড
                </span>
              </div>

              {/* Interactive Question Card inside Phone */}
              <div className="rounded-2xl border border-border bg-background p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs sm:text-sm font-bold text-foreground font-solaiman leading-relaxed">
                    ১২. বাংলাদেশের জাতীয় সংগীত ‘আমার সোনার বাংলা’-এর প্রথম কত চরণ
                    জাতীয় সংগীত হিসেবে গৃহীত হয়েছে?
                  </p>
                </div>

                <div className="space-y-2">
                  {SAMPLE_EXAM_OPTIONS.map((opt) => {
                    const isPicked = selectedOption === opt.label;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setSelectedOption(opt.label)}
                        className={cn(
                          "w-full rounded-xl border px-3 py-2 text-left text-xs font-bold font-solaiman transition-all flex items-center justify-between cursor-pointer",
                          isPicked
                            ? "border-primary bg-accent/65 text-primary"
                            : "border-border bg-card text-foreground hover:border-primary/40"
                        )}
                      >
                        <span>
                          {opt.label}) {opt.text}
                        </span>
                        {isPicked && (
                          <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-border/70">
                  <button
                    type="button"
                    onClick={() => setIsFlagged((prev) => !prev)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold font-solaiman transition-colors cursor-pointer",
                      isFlagged
                        ? "border-amber-300 bg-amber-50 text-amber-800"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Flag className="h-3 w-3" />
                    <span>{isFlagged ? "ফ্ল্যাগ করা" : "পরে দেখার জন্য ফ্ল্যাগ"}</span>
                  </button>

                  <span className="text-[11px] font-bold text-primary font-solaiman">
                    উত্তর: {selectedOption}
                  </span>
                </div>
              </div>

              {/* Bottom Exam Code Footer inside Phone */}
              <div className="rounded-xl border border-primary/20 bg-accent/45 px-3.5 py-2.5 flex items-center justify-between text-[11px] font-solaiman">
                <span className="text-on-surface-variant">
                  লগইন ছাড়াই কোড প্রবেশ
                </span>
                <span className="font-black text-primary">EXM-2026</span>
              </div>
            </div>
          </div>
        </div>

        {/* 4 Compact Borderless Capability Pillars (2x2 on mobile) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 pt-1">
          {PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/15">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="text-xs sm:text-sm font-black text-foreground font-solaiman leading-snug">
                    {item.title}
                  </h3>
                </div>
                <p className="text-[11px] sm:text-xs text-on-surface-variant font-solaiman leading-relaxed">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>

        {/* Centered Bottom Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
          <Button
            asChild
            size="lg"
            className="w-full sm:w-auto rounded-xl bg-primary hover:bg-primary/90 text-white font-bold font-solaiman h-11 px-6 shadow-xs shadow-primary/25"
          >
            <a
              href={getTenantOnboardingUrl()}
              className="flex items-center justify-center gap-2"
            >
              <Sparkles className="h-4 w-4" />
              <span>ফ্রি অ্যাকাউন্টে চালু করুন</span>
            </a>
          </Button>

          <Button
            asChild
            size="lg"
            variant="outline"
            className="w-full sm:w-auto rounded-xl border-border bg-background hover:bg-muted text-foreground font-bold font-solaiman h-11 px-6"
          >
            <Link
              href="/exam-join"
              className="flex items-center justify-center gap-1.5"
            >
              <span>অনলাইন পরীক্ষায় অংশ নিন</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </PageContainer>
    </section>
  );
}
