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
  const modePillLabel =
    mode === "sign-in"
      ? "আধুনিক শিক্ষাপ্রতিষ্ঠানের ডিজিটাল সমাধান"
      : mode === "sign-up"
      ? "মাত্র ৩ ধাপে আপনার প্রতিষ্ঠান শুরু করুন"
      : mode === "forgot-password"
      ? "নিরাপদ অ্যাকাউন্ট পুনরুদ্ধার ব্যবস্থা"
      : "নতুন শক্তিশালী পাসওয়ার্ড সেট করুন";

  return (
    <div className="min-h-[100dvh] lg:h-screen w-full bg-background text-foreground font-body lg:grid lg:grid-cols-12 lg:overflow-hidden">
      {/* ── Desktop Left Editorial Brand Rail (hidden < lg) ── */}
      <aside
        aria-hidden="true"
        className="hidden lg:flex lg:col-span-5 h-full flex-col justify-between bg-card border-r border-border/70 px-10 xl:px-12 py-9 overflow-y-auto"
      >
        {/* Top Brand Lockup */}
        <div className="flex items-center gap-3">
          <div className="relative h-11 w-11 rounded-xl overflow-hidden border border-border/70 bg-white flex items-center justify-center shrink-0">
            <Image
              src="/Logo.jpg"
              alt="শিখনারী লোগো"
              fill
              sizes="44px"
              className="object-contain p-1"
              priority
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-solaiman text-lg font-bold tracking-normal text-foreground leading-none">
                শিখনারী পোর্টাল
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 text-xs font-bold tracking-normal text-primary">
                <Sparkles className="h-3 w-3" />
                PRO
              </span>
            </div>
            <p className="text-xs text-muted-foreground font-body tracking-normal mt-1">
              স্মার্ট শিক্ষা প্রতিষ্ঠান ম্যানেজমেন্ট প্ল্যাটফর্ম
            </p>
          </div>
        </div>

        {/* Center Editorial Headline + Flat Hairline Feature List */}
        <div className="my-auto py-8 max-w-md space-y-7">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold font-solaiman tracking-normal text-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
              <span>{modePillLabel}</span>
            </div>
            <h1 className="font-solaiman text-3xl xl:text-[32px] font-bold leading-snug tracking-normal text-foreground">
              {panelHeadline}
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed font-body tracking-normal">
              {panelSubtitle}
            </p>
          </div>

          {/* Flat Hairline List (Zero Card-in-Card) */}
          <div className="divide-y divide-border/60 border-t border-b border-border/60">
            {highlights.map((item) => (
              <div
                key={item.title}
                className="flex items-start gap-3.5 py-3.5 first:pt-3.5 last:pb-3.5"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary mt-0.5">
                  {item.icon}
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-solaiman text-sm font-bold text-foreground tracking-normal leading-snug">
                      {item.title}
                    </p>
                    {item.badge && (
                      <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground font-solaiman tracking-normal">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed font-body tracking-normal">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Trust Bar */}
        <div className="flex items-center justify-between pt-4 border-t border-border/60 text-xs text-muted-foreground font-solaiman tracking-normal">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-foreground/80">
              <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" />
              ১০০% নিরাপদ
            </span>
            <span className="inline-flex items-center gap-1.5 text-foreground/80">
              <Zap className="h-3.5 w-3.5 text-primary shrink-0" />
              দ্রুত প্রশ্নপত্র তৈরি
            </span>
          </div>
          <span>© ২০২৬ শিখনারী</span>
        </div>
      </aside>

      {/* ── Right / Mobile Focused Auth Canvas ── */}
      <main className="flex flex-col lg:col-span-7 min-h-[100dvh] lg:min-h-0 lg:h-full lg:overflow-y-auto bg-background">
        {/* Compact Mobile Brand Bar (< lg) */}
        <header className="flex lg:hidden items-center justify-between px-4 py-3.5 border-b border-border/60 bg-card shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative h-9 w-9 rounded-xl overflow-hidden border border-border/70 bg-white flex items-center justify-center shrink-0">
              <Image
                src="/Logo.jpg"
                alt="শিখনারী লোগো"
                fill
                sizes="36px"
                className="object-contain p-0.5"
                priority
              />
            </div>
            <div className="min-w-0">
              <p className="font-solaiman text-sm font-bold text-foreground tracking-normal leading-tight truncate">
                শিখনারী পোর্টাল
              </p>
              <p className="text-xs text-muted-foreground font-body tracking-normal truncate">
                স্মার্ট শিক্ষা ম্যানেজমেন্ট
              </p>
            </div>
          </div>
          <Link
            href={footerLinkHref}
            className="text-xs font-bold font-solaiman tracking-normal text-primary hover:underline underline-offset-4 shrink-0"
          >
            {footerLinkText}
          </Link>
        </header>

        {/* Centered Auth Form Container */}
        <div className="flex flex-1 flex-col items-center justify-start lg:justify-center px-4 py-6 sm:px-8 lg:px-12">
          <div className="w-full max-w-[420px] space-y-5">
            {/* Heading */}
            <div className="space-y-1 text-left">
              <h2 className="font-solaiman text-xl sm:text-2xl font-bold tracking-normal text-foreground leading-snug">
                {heading}
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground font-body tracking-normal leading-relaxed">
                {subheading}
              </p>
            </div>

            {/* Clean Void Lightning Auth Surface */}
            <div className="rounded-2xl border border-border/70 bg-card p-5 sm:p-7">
              {children}
            </div>

            {/* Footer Links */}
            <div className="space-y-2 text-center pt-1">
              <p className="text-xs sm:text-sm text-muted-foreground font-body tracking-normal">
                {footerPrompt}{" "}
                <Link
                  href={footerLinkHref}
                  className="font-bold font-solaiman text-primary hover:underline underline-offset-4 transition-colors"
                >
                  {footerLinkText}
                </Link>
              </p>
              <p className="text-xs text-muted-foreground font-body tracking-normal">
                সাহায্য প্রয়োজন?{" "}
                <Link
                  href="/support"
                  className="text-foreground/80 hover:text-primary underline-offset-4 hover:underline transition-colors"
                >
                  সাপোর্ট টিমের সাথে যোগাযোগ করুন
                </Link>
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
