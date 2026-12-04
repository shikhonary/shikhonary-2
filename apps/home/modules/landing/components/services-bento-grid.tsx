import React from "react";
import Link from "next/link";
import {
  BookOpen,
  FileText,
  Sparkles,
  ScanLine,
  Globe,
  Users,
  Coins,
  ArrowRight,
  Check,
} from "lucide-react";
import { cn } from "@workspace/ui/lib/utils";
import { TENANT_SERVICES } from "@/lib/constants";
import { PageContainer } from "@/modules/layout/page-container";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  "question-bank": BookOpen,
  "question-papers": FileText,
  "ai-assistant": Sparkles,
  "omr-verifier": ScanLine,
  "online-exam": Globe,
  "team-management": Users,
  "credits-and-rewards": Coins,
};

const TONE_STYLES = {
  indigo: {
    iconBg: "bg-primary/10 text-primary border-primary/20",
    badge: "badge-indigo",
  },
  teal: {
    iconBg: "bg-tertiary/10 text-tertiary border-tertiary/20",
    badge: "badge-teal",
  },
  amber: {
    iconBg: "bg-secondary/10 text-secondary border-secondary/20",
    badge: "badge-xp",
  },
  violet: {
    iconBg: "bg-violet-50 text-violet-700 border-violet-200",
    badge: "badge-level",
  },
};

export function ServicesBentoGrid() {
  return (
    <section className="py-16 sm:py-20 bg-background">
      <PageContainer className="space-y-10">
        {/* Section Heading */}
        <div className="max-w-3xl space-y-3">
          <span className="badge-indigo font-solaiman inline-block">
            সম্পূর্ণ সেবা সমূহ
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-foreground font-solaiman">
            শিক্ষাপ্রতিষ্ঠানের প্রশ্ন ও পরীক্ষা পরিচালনার প্রতিটি ধাপ এক প্ল্যাটফর্মে
          </h2>
          <p className="text-base text-on-surface-variant font-solaiman leading-relaxed">
            শিখনারী টেন্যান্ট পোর্টালের সকল আধুনিক সেবা — প্রশ্ন সংগ্রহ থেকে চূড়ান্ত
            ফলাফল ও মেধা তালিকা প্রকাশ পর্যন্ত নিখুঁত অটোমেশন।
          </p>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {TENANT_SERVICES.map((service, index) => {
            const Icon = ICON_MAP[service.id] ?? Sparkles;
            const style = TONE_STYLES[service.tone];
            const isFeatured = index === 0 || index === 3;

            return (
              <div
                key={service.id}
                className={cn(
                  "group rounded-3xl border border-border bg-card p-6 shadow-level-1 transition-all hover:border-primary/40 hover:shadow-level-2 flex flex-col justify-between",
                  isFeatured && "lg:col-span-2"
                )}
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={cn(
                        "flex h-12 w-12 items-center justify-center rounded-2xl border",
                        style.iconBg
                      )}
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                    <span className={cn(style.badge, "font-solaiman")}>
                      {service.badge}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-xl font-black text-foreground font-solaiman">
                      {service.title}
                    </h3>
                    <p className="text-sm text-on-surface-variant font-solaiman leading-relaxed">
                      {service.shortDesc}
                    </p>
                  </div>

                  <ul
                    className={cn(
                      "grid gap-2 pt-1",
                      isFeatured ? "sm:grid-cols-2" : "grid-cols-1"
                    )}
                  >
                    {service.highlights.map((bullet) => (
                      <li
                        key={bullet}
                        className="flex items-start gap-2 text-xs sm:text-sm text-foreground/90 font-solaiman"
                      >
                        <Check className="h-4 w-4 text-tertiary shrink-0 mt-0.5" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-5 mt-5 border-t border-border/70 flex items-center justify-between">
                  <Link
                    href={`/services#${service.id}`}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline font-solaiman"
                  >
                    <span>বিস্তারিত কার্যপ্রণালী দেখুন</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </PageContainer>
    </section>
  );
}
