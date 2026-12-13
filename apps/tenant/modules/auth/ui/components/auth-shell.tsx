"use client";

import Image from "next/image";
import Link from "next/link";
import React from "react";
import { ShieldCheck, Sparkles, Zap } from "lucide-react";

export interface AuthHighlightItem {
  icon: React.ReactNode;
  badge?: string;
  title: string;
  desc: string;
}

interface AuthShellProps {
  mode: "sign-in" | "sign-up" | "forgot-password" | "reset-password";
  panelHeadline: React.ReactNode;
  panelSubtitle: string;
  highlights: AuthHighlightItem[];
  heading: string;
  subheading: string;
  children: React.ReactNode;
  footerPrompt: string;
  footerLinkText: string;
  footerLinkHref: string;
}

export const AuthShell = ({
  mode,
  panelHeadline,
  panelSubtitle,
  highlights,
  heading,
  subheading,
  children,
  footerPrompt,
  footerLinkText,
  footerLinkHref,
}: AuthShellProps) => {
  return (
    <div className="relative flex min-h-screen lg:h-screen w-full bg-slate-50 dark:bg-[#080b12] font-body lg:overflow-hidden">
      {/* ── Left Neon Showcase Panel (Desktop) ── */}
      <aside
        aria-hidden="true"
        className="hidden lg:flex relative w-[48%] xl:w-1/2 shrink-0 h-full flex-col justify-between overflow-hidden bg-[#070a13] text-white px-10 xl:px-14 py-10 border-r border-white/[0.07]"
      >
        {/* Subtle Architectural Grid Pattern */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.18]"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
            maskImage:
              "radial-gradient(ellipse 80% 75% at 50% 45%, #000 35%, transparent 100%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 80% 75% at 50% 45%, #000 35%, transparent 100%)",
          }}
        />

        {/* Neon Ambient Glow Orbs (matched to Logo.jpg indigo + emerald-mint palette) */}
        <div className="pointer-events-none absolute -top-28 -left-24 h-96 w-96 rounded-full bg-[#3b38c4]/30 blur-[110px]" />
        <div className="pointer-events-none absolute -bottom-32 -right-24 h-[420px] w-[420px] rounded-full bg-[#2fe6b5]/20 blur-[120px]" />
        <div className="pointer-events-none absolute top-1/2 left-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-500/10 blur-[90px]" />

        {/* Top Brand Row */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="relative p-0.5 rounded-2xl bg-gradient-to-br from-[#3b38c4] via-cyan-400 to-[#2fe6b5] shadow-lg shadow-emerald-500/20">
              <div className="relative h-12 w-12 rounded-[14px] overflow-hidden bg-white flex items-center justify-center">
                <Image
                  src="/Logo.jpg"
                  alt="শিখনারী লোগো"
                  fill
                  sizes="48px"
                  className="object-contain p-1"
                  priority
                />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-lg font-black tracking-tight text-white">
                  শিখনারী পোর্টাল
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase text-emerald-300">
                  <Sparkles className="h-2.5 w-2.5" />
                  PRO
                </span>
              </div>
              <p className="text-xs text-slate-400 font-body">
                স্মার্ট শিক্ষা প্রতিষ্ঠান ম্যানেজমেন্ট প্ল্যাটফর্ম
              </p>
            </div>
          </div>
        </div>

        {/* Center Hero + Highlights */}
        <div className="relative z-10 my-auto py-8 max-w-lg space-y-7">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-medium text-emerald-300 backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
              <span>
                {mode === "sign-in"
                  ? "আধুনিক শিক্ষাপ্রতিষ্ঠানের ডিজিটাল সমাধান"
                  : mode === "sign-up"
                  ? "মাত্র ৩ ধাপে আপনার প্রতিষ্ঠান শুরু করুন"
                  : mode === "forgot-password"
                  ? "নিরাপদ অ্যাকাউন্ট পুনরুদ্ধার ব্যবস্থা"
                  : "নতুন শক্তিশালী পাসওয়ার্ড সেট করুন"}
              </span>
            </div>
            <h1 className="font-display text-3xl xl:text-[34px] font-black leading-[1.2] tracking-tight text-white">
              {panelHeadline}
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed font-body">
              {panelSubtitle}
            </p>
          </div>

          {/* Neon Frosted Cards */}
          <div className="space-y-3">
            {highlights.map((item) => (
              <div
                key={item.title}
                className="group flex items-start gap-3.5 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-3.5 backdrop-blur-md transition-all duration-200 hover:border-emerald-400/30 hover:bg-white/[0.055]"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/20 bg-gradient-to-br from-[#3b38c4]/30 to-[#2fe6b5]/20 text-emerald-300 shadow-inner">
                  {item.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-display text-sm font-bold text-white leading-snug">
                      {item.title}
                    </p>
                    {item.badge && (
                      <span className="rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300 border border-white/[0.08]">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-400 leading-relaxed font-body">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Trust Bar */}
        <div className="relative z-10 flex items-center justify-between pt-4 border-t border-white/[0.07] text-[11px] text-slate-400">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              ১০০% নিরাপদ
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <Zap className="h-3.5 w-3.5 text-cyan-400" />
              দ্রুত প্রশ্নপত্র তৈরি
            </span>
          </div>
          <span className="text-slate-500">© ২০২৬ শিখনারী</span>
        </div>
      </aside>

      {/* ── Right Form Panel ── */}
      <main className="relative flex flex-1 flex-col items-center justify-center px-5 py-8 sm:px-8 lg:px-12 lg:h-full lg:overflow-y-auto">
        {/* Subtle top radial accent */}
        <div className="pointer-events-none absolute top-0 inset-x-0 h-64 bg-gradient-to-b from-indigo-500/[0.05] via-emerald-500/[0.03] to-transparent dark:from-indigo-500/[0.08] dark:via-emerald-500/[0.04]" />

        <div className="relative z-10 w-full max-w-[430px] space-y-6">
          {/* Mobile Brand Header */}
          <div className="flex flex-col items-center text-center gap-3 lg:hidden">
            <div className="relative p-0.5 rounded-2xl bg-gradient-to-br from-[#3b38c4] via-cyan-400 to-[#2fe6b5] shadow-md shadow-indigo-500/15">
              <div className="relative h-14 w-14 rounded-[14px] overflow-hidden bg-white flex items-center justify-center">
                <Image
                  src="/Logo.jpg"
                  alt="শিখনারী লোগো"
                  fill
                  sizes="56px"
                  className="object-contain p-1"
                  priority
                />
              </div>
            </div>
            <div>
              <p className="font-display text-lg font-black text-foreground leading-tight">
                শিখনারী পোর্টাল
              </p>
              <p className="text-xs text-muted-foreground font-body mt-0.5">
                স্মার্ট শিক্ষা প্রতিষ্ঠান ম্যানেজমেন্ট প্ল্যাটফর্ম
              </p>
            </div>
          </div>

          {/* Heading */}
          <div className="space-y-1.5 text-center lg:text-left">
            <h2 className="font-display text-2xl sm:text-[28px] font-black tracking-tight text-foreground leading-tight">
              {heading}
            </h2>
            <p className="text-sm text-muted-foreground font-body">
              {subheading}
            </p>
          </div>

          {/* Neon-Accented Auth Card */}
          <div className="relative rounded-2xl border border-slate-200/90 dark:border-white/[0.09] bg-white dark:bg-[#0e1320]/95 shadow-xl shadow-slate-900/[0.04] dark:shadow-black/40 overflow-hidden">
            {/* Top Neon Accent Hairline */}
            <div className="h-[3px] w-full bg-gradient-to-r from-[#2e268c] via-cyan-400 to-[#2fe6b5]" />
            <div className="p-6 sm:p-7">{children}</div>
          </div>

          {/* Footer Links */}
          <div className="space-y-2.5 text-center pt-1">
            <p className="text-sm text-muted-foreground font-body">
              {footerPrompt}{" "}
              <Link
                href={footerLinkHref}
                className="font-bold text-indigo-600 dark:text-emerald-400 hover:underline underline-offset-4 transition-colors"
              >
                {footerLinkText}
              </Link>
            </p>
            <p className="text-xs text-muted-foreground/80 font-body">
              সাহায্য প্রয়োজন?{" "}
              <Link
                href="/support"
                className="hover:text-foreground underline-offset-4 hover:underline transition-colors"
              >
                সাপোর্ট টিমের সাথে যোগাযোগ করুন
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};
