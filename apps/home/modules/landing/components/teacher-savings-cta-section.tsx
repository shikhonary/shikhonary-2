import React from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { getTenantOnboardingUrl } from "@/lib/constants";
import { PageContainer } from "@/modules/layout/page-container";

export function TeacherSavingsCtaSection() {
  return (
    <section className="border-b border-border/70 bg-card py-10 sm:py-14">
      <PageContainer>
        <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-accent/60 via-background to-card p-6 sm:p-10 shadow-level-1">
          {/* Subtle Ambient Glows */}
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 left-12 h-48 w-48 rounded-full bg-tertiary/10 blur-3xl" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 lg:gap-10">
            <div className="space-y-2.5 max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-black leading-snug text-foreground font-solaiman">
                আজ থেকেই বাঁচান আপনার মূল্যবান সময় ও খরচ
              </h2>

              <p className="text-sm sm:text-base text-on-surface-variant font-solaiman leading-relaxed">
                সারাদেশের হাজারো শিক্ষক ও শিক্ষাপ্রতিষ্ঠান প্রতিদিন শিখনারীর মাধ্যমে
                নিমিষেই প্রশ্ন বাছাই, সম্পাদনা ও পূর্ণাঙ্গ প্রশ্নপত্র তৈরি করছেন।
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              <Button
                asChild
                size="lg"
                className="w-full sm:w-auto rounded-xl bg-primary hover:bg-primary/90 text-white font-bold font-solaiman h-12 px-6 text-base shadow-sm shadow-primary/25"
              >
                <a
                  href={getTenantOnboardingUrl()}
                  className="flex items-center justify-center gap-2"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>ফ্রি অ্যাকাউন্ট খুলুন</span>
                  <ArrowRight className="h-4 w-4" />
                </a>
              </Button>

              <Button
                asChild
                size="lg"
                variant="outline"
                className="w-full sm:w-auto rounded-xl border-border bg-card hover:bg-muted text-foreground font-bold font-solaiman h-12 px-5 text-base"
              >
                <Link href="/pricing" className="flex items-center justify-center">
                  মূল্যতালিকা দেখুন
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
