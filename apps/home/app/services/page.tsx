import type { Metadata } from "next";
import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Coins,
  FileText,
  Globe,
  Lock,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import { SiteHeader } from "@/modules/layout/site-header";
import { SiteFooter } from "@/modules/layout/site-footer";
import { PageContainer } from "@/modules/layout/page-container";
import { TENANT_SERVICES, getTenantOnboardingUrl } from "@/lib/constants";

export const metadata: Metadata = {
  title: "সেবাসমূহ",
  description:
    "শিখনারীর সকল ডিজিটাল শিক্ষা সেবা: ৪৫+ প্রশ্ন টাইপ সমৃদ্ধ প্রশ্ন ব্যাংক, স্মার্ট প্রশ্নপত্র বিল্ডার, এআই সহায়ক, OMR ভেরিফায়ার ও অনলাইন পরীক্ষা।",
};

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  "question-bank": BookOpen,
  "question-papers": FileText,
  "ai-assistant": Sparkles,
  "omr-verifier": ScanLine,
  "online-exam": Globe,
  "team-management": Users,
  "credits-and-rewards": Coins,
};

const TONE_BADGE_MAP: Record<
  "indigo" | "teal" | "amber" | "violet",
  { iconBox: string; badge: string }
> = {
  indigo: {
    iconBox: "bg-primary/10 text-primary border-primary/20",
    badge: "badge-indigo",
  },
  teal: {
    iconBox: "bg-tertiary/10 text-tertiary border-tertiary/20",
    badge: "badge-teal",
  },
  amber: {
    iconBox: "bg-secondary/10 text-secondary border-secondary/20",
    badge: "badge-xp",
  },
  violet: {
    iconBox: "bg-primary/10 text-primary border-primary/20",
    badge: "badge-indigo",
  },
};

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"] as const;

function toBnDigits(num: number, padZero = false): string {
  const raw = padZero && num < 10 ? `0${num}` : String(num);
  return raw.replace(/\d/g, (digit) => BN_DIGITS[Number(digit)] ?? digit);
}

const ROLE_MATRIX: Array<{
  role: string;
  badge: string;
  permissions: Array<{ label: string; restricted?: boolean }>;
}> = [
  {
    role: "মালিক (Owner)",
    badge: "পূর্ণ নিয়ন্ত্রণ",
    permissions: [
      { label: "প্রতিষ্ঠান ব্র্যান্ডিং, সাবস্ক্রিপশন ও বিলিং পরিচালনা" },
      { label: "টিম সদস্য আমন্ত্রণ, রোল পরিবর্তন ও ক্রেডিট রিচার্জ" },
      { label: "প্রশ্ন ব্যাংক, প্রশ্নপত্র, OMR ও অনলাইন পরীক্ষা" },
    ],
  },
  {
    role: "অ্যাডমিন (Admin)",
    badge: "কোঅর্ডিনেটর",
    permissions: [
      { label: "শিক্ষক ও অপারেটর যুক্ত করা এবং রোল পরিচালনা" },
      { label: "সকল শিক্ষকের প্রশ্নপত্র রিভিউ, OMR ও ফলাফল তদারকি" },
      { label: "বিলিং বা মালিকানা হস্তান্তর সীমাবদ্ধ", restricted: true },
    ],
  },
  {
    role: "শিক্ষক (Teacher)",
    badge: "অ্যাকাডেমিক",
    permissions: [
      { label: "এনসিটিবি প্রশ্ন ব্যাংক ও এআই দিয়ে নতুন প্রশ্ন তৈরি" },
      { label: "নিজস্ব প্রশ্নপত্র তৈরি, সেট তৈরি ও প্রিন্ট/PDF ডাউনলোড" },
      { label: "অনলাইন পরীক্ষা প্রকাশ ও উত্তর মূল্যায়ন" },
    ],
  },
  {
    role: "অপারেটর (Operator)",
    badge: "প্রিন্ট ও OMR",
    permissions: [
      { label: "চূড়ান্ত প্রশ্নপত্র ও সমাধানপত্র প্রিন্ট/PDF ডাউনলোড" },
      { label: "OMR উত্তরপত্র স্ক্যান ও ফলাফল আপলোড সহায়তা" },
      { label: "মূল প্রশ্নপত্র এডিট বা উত্তর পরিবর্তন সীমাবদ্ধ", restricted: true },
    ],
  },
];

export default function ServicesPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SiteHeader />

      <main className="flex-1">
        {/* Page Header */}
        <section className="border-b border-border/70 bg-card py-12 sm:py-16">
          <PageContainer className="space-y-5">
            <span className="badge-indigo font-solaiman inline-block">
              সমন্বিত ডিজিটাল সেবাসমূহ
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-foreground font-solaiman leading-tight">
              শিক্ষাপ্রতিষ্ঠানের জন্য ৭টি পূর্ণাঙ্গ ডিজিটাল সেবা
            </h1>
            <p className="text-sm sm:text-lg text-on-surface-variant font-solaiman max-w-3xl leading-relaxed">
              প্রতিটি সেবাই শিখনারীর প্রতিষ্ঠান পোর্টালে সরাসরি সংযুক্ত—৪৫+ প্রশ্ন টাইপ
              থেকে শুরু করে এআই প্রশ্নপত্র, OMR স্ক্যানিং, অনলাইন পরীক্ষা এবং টিম ও
              ক্রেডিট ব্যবস্থাপনা পর্যন্ত প্রতিটি কাজ হয় দ্রুত ও নির্ভুলভাবে।
            </p>
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 pt-1">
              <Button
                asChild
                className="rounded-xl bg-primary text-primary-foreground font-bold font-solaiman h-11 px-5 justify-center"
              >
                <a
                  href={getTenantOnboardingUrl()}
                  className="flex items-center justify-center gap-2"
                >
                  <span>বিনামূল্যে পোর্টাল চালু করুন</span>
                  <ArrowRight className="h-4 w-4" />
                </a>
              </Button>
              <Button
                asChild
                variant="outline"
                className="rounded-xl font-bold font-solaiman h-11 px-5 justify-center"
              >
                <Link href="/pricing">মূল্যতালিকা ও ক্যালকুলেটর</Link>
              </Button>
            </div>
          </PageContainer>
        </section>

        {/* Quick Anchor Navigation Bar */}
        <section className="border-b border-border/70 bg-background/95 sticky top-16 z-30 backdrop-blur-md">
          <PageContainer className="py-3">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {TENANT_SERVICES.map((service) => {
                const Icon = ICON_MAP[service.id] ?? Sparkles;
                return (
                  <a
                    key={service.id}
                    href={`#${service.id}`}
                    className="inline-flex items-center gap-1.5 shrink-0 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-bold text-foreground font-solaiman hover:border-primary/40 hover:text-primary transition-colors"
                  >
                    <Icon className="h-3.5 w-3.5 text-primary shrink-0" />
                    <span>{service.title}</span>
                  </a>
                );
              })}
              <a
                href="#team-roles"
                className="inline-flex items-center gap-1.5 shrink-0 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-bold text-foreground font-solaiman hover:border-primary/40 hover:text-primary transition-colors"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-tertiary shrink-0" />
                <span>টিম রোল ও অনুমতি</span>
              </a>
            </div>
          </PageContainer>
        </section>

        {/* Detailed Service Sections */}
        <section className="py-12 sm:py-16">
          <PageContainer className="space-y-6 sm:space-y-8">
            {TENANT_SERVICES.map((service, idx) => {
              const Icon = ICON_MAP[service.id] ?? Sparkles;
              const toneStyles = TONE_BADGE_MAP[service.tone];

              return (
                <div
                  key={service.id}
                  id={service.id}
                  className="scroll-mt-32 rounded-3xl border border-border bg-card p-5 sm:p-7 lg:p-8 shadow-level-1 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start"
                >
                  <div className="lg:col-span-7 space-y-4">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <div
                        className={cn(
                          "flex h-11 w-11 items-center justify-center rounded-2xl border",
                          toneStyles.iconBox
                        )}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className={cn(toneStyles.badge, "font-solaiman")}>
                        সেবা {toBnDigits(idx + 1, true)} • {service.badge}
                      </span>
                    </div>

                    <h2 className="text-xl sm:text-2xl font-black text-foreground font-solaiman">
                      {service.title}
                    </h2>
                    <p className="text-sm sm:text-base text-on-surface-variant font-solaiman leading-relaxed">
                      {service.shortDesc}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      {service.highlights.map((h) => (
                        <div
                          key={h}
                          className="flex items-start gap-2 rounded-xl border border-border/70 bg-background p-3 text-xs sm:text-sm font-solaiman"
                        >
                          <CheckCircle2 className="h-4 w-4 text-tertiary shrink-0 mt-0.5" />
                          <span>{h}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Workflow Steps */}
                  <div className="lg:col-span-5 rounded-2xl border border-border bg-background p-5 sm:p-6 space-y-4">
                    <h3 className="text-sm font-black text-foreground font-solaiman">
                      কাজের ধাপসমূহ
                    </h3>
                    <ol className="space-y-3">
                      {service.workflowSteps.map((step, sIdx) => (
                        <li key={step} className="flex items-start gap-3">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-black font-solaiman">
                            {toBnDigits(sIdx + 1)}
                          </span>
                          <span className="text-xs sm:text-sm text-foreground font-solaiman pt-0.5 leading-relaxed">
                            {step}
                          </span>
                        </li>
                      ))}
                    </ol>
                    <div className="pt-2">
                      <Button
                        asChild
                        variant="outline"
                        className="w-full rounded-xl font-bold font-solaiman bg-card hover:border-primary/40 hover:text-primary"
                      >
                        <a href={getTenantOnboardingUrl()}>
                          এই সেবাটি ব্যবহার শুরু করুন
                        </a>
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </PageContainer>
        </section>

        {/* Role Permissions Matrix */}
        <section
          id="team-roles"
          className="scroll-mt-32 py-12 sm:py-16 border-t border-border/70 bg-card"
        >
          <PageContainer className="space-y-8">
            <div className="space-y-2 max-w-2xl">
              <span className="badge-indigo font-solaiman inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" />
                নিরাপদ টিম নিয়ন্ত্রণ
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-foreground font-solaiman">
                প্রতিষ্ঠানের প্রতিটি সদস্যের জন্য সুনির্দিষ্ট রোল ও অনুমতি
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {ROLE_MATRIX.map((item) => (
                <div
                  key={item.role}
                  className="rounded-2xl border border-border bg-background p-5 space-y-4 shadow-level-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-black text-foreground font-solaiman">
                      {item.role}
                    </h3>
                    <span className="badge-teal font-solaiman shrink-0">
                      {item.badge}
                    </span>
                  </div>
                  <ul className="space-y-2.5">
                    {item.permissions.map((perm) => (
                      <li
                        key={perm.label}
                        className="flex items-start gap-2 text-xs text-on-surface-variant font-solaiman leading-relaxed"
                      >
                        {perm.restricted ? (
                          <Lock className="h-3.5 w-3.5 text-secondary shrink-0 mt-0.5" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                        )}
                        <span className={cn(perm.restricted && "text-muted-foreground")}>
                          {perm.label}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* Bottom Conversion Band */}
            <div className="rounded-3xl bg-primary px-5 py-8 sm:px-10 sm:py-10 text-primary-foreground shadow-level-2 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <p className="text-xl sm:text-2xl font-black font-solaiman">
                  সব সেবা একসাথে ব্যবহার করে দেখুন আপনার প্রতিষ্ঠানে
                </p>
                <p className="text-xs sm:text-sm text-primary-foreground/85 font-solaiman">
                  ফ্রি অ্যাকাউন্টে ১ মিনিটেই পোর্টাল চালু করুন অথবা প্যাকেজ ও প্রশ্ন টাইপ
                  অনুযায়ী ক্রেডিট খরচ দেখে নিন।
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                <Button
                  asChild
                  size="lg"
                  className="rounded-xl bg-white text-primary hover:bg-white/90 font-black font-solaiman h-11 px-5 justify-center"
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
                  className="rounded-xl border-white/30 bg-transparent text-white hover:bg-white/10 font-bold font-solaiman h-11 px-5 justify-center"
                >
                  <Link href="/pricing">মূল্যতালিকা ও ক্যালকুলেটর</Link>
                </Button>
              </div>
            </div>
          </PageContainer>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
