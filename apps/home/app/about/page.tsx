import type { Metadata } from "next";
import React from "react";
import Link from "next/link";
import { ArrowRight, GraduationCap, Target, Users, Sparkles } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { SiteHeader } from "@/modules/layout/site-header";
import { SiteFooter } from "@/modules/layout/site-footer";
import { PageContainer } from "@/modules/layout/page-container";
import { getTenantOnboardingUrl } from "@/lib/constants";

export const metadata: Metadata = {
  title: "আমাদের সম্পর্কে",
  description:
    "শিখনারী কীভাবে বাংলাদেশের শিক্ষাপ্রতিষ্ঠান, কোচিং সেন্টার ও শিক্ষকদের ডিজিটাল পরীক্ষা ও মূল্যায়ন প্রক্রিয়াকে সহজ করছে তা জানুন।",
};

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SiteHeader />

      <main className="flex-1 py-12 sm:py-16">
        <PageContainer className="space-y-12">
          <div className="space-y-4">
            <span className="badge-indigo font-solaiman inline-block">
              আমাদের লক্ষ্য ও দর্শন
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-foreground font-solaiman">
              বাংলাদেশের শিক্ষকদের সময় বাঁচাতে এবং মূল্যায়নকে আরও নির্ভুল করতে শিখনারী
            </h1>
            <p className="text-base sm:text-lg text-on-surface-variant font-solaiman leading-relaxed">
              প্রতিটি পরীক্ষার আগে প্রশ্ন টাইপ করা, ফরম্যাটিং ঠিক করা, কিংবা পরীক্ষার
              পরে শত শত খাতা ও OMR হাতে দেখা শিক্ষকদের মূল্যবান সময়ের বড় অংশ নষ্ট
              করে। শিখনারী তৈরি হয়েছে এই পুরো প্রক্রিয়াকে আধুনিক, সহজ এবং শতভাগ
              বাংলাদেশি কারিকুলামবান্ধব করার জন্য।
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-3xl border border-border bg-card p-6 space-y-3 shadow-level-1">
              <div className="h-11 w-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                <GraduationCap className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-black font-solaiman">এনসিটিবি-কেন্দ্রিক গঠন</h2>
              <p className="text-sm text-on-surface-variant font-solaiman leading-relaxed">
                শ্রেণি, বিষয় এবং অধ্যায় অনুযায়ী সুবিন্যস্ত প্রশ্নভাণ্ডার এবং বাংলা ও
                গণিতের জন্য নিখুঁত ফন্ট ও সমীকরণ সাপোর্ট।
              </p>
            </div>

            <div className="rounded-3xl border border-border bg-card p-6 space-y-3 shadow-level-1">
              <div className="h-11 w-11 rounded-2xl bg-tertiary/10 text-tertiary flex items-center justify-center">
                <Target className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-black font-solaiman">নির্ভুল মূল্যায়ন</h2>
              <p className="text-sm text-on-surface-variant font-solaiman leading-relaxed">
                সাধারণ স্ক্যান করা ছবি থেকেই দ্রুত OMR মূল্যায়ন এবং অনলাইন পরীক্ষার
                তাৎক্ষণিক মেধা তালিকা।
              </p>
            </div>

            <div className="rounded-3xl border border-border bg-card p-6 space-y-3 shadow-level-1">
              <div className="h-11 w-11 rounded-2xl bg-secondary/10 text-secondary flex items-center justify-center">
                <Users className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-black font-solaiman">প্রতিষ্ঠানের টিমওয়ার্ক</h2>
              <p className="text-sm text-on-surface-variant font-solaiman leading-relaxed">
                প্রতিষ্ঠানের মালিক, অ্যাডমিন, শিক্ষক এবং অপারেটররা একই ওয়ার্কস্পেসে
                নিরাপদে একসাথে কাজ করতে পারেন।
              </p>
            </div>
          </div>

          <div className="rounded-3xl border border-primary/20 bg-card p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-level-1">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-primary font-solaiman">
                <Sparkles className="h-4 w-4" />
                <span>শিখনারীর সাথে যুক্ত হোন</span>
              </div>
              <h3 className="text-xl font-black font-solaiman">
                আপনার প্রতিষ্ঠানের ডিজিটাল পোর্টাল আজই শুরু করুন
              </h3>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Button asChild className="rounded-xl bg-primary text-primary-foreground font-bold font-solaiman h-11">
                <a href={getTenantOnboardingUrl()} className="flex items-center gap-1.5">
                  <span>শুরু করুন</span>
                  <ArrowRight className="h-4 w-4" />
                </a>
              </Button>
              <Button asChild variant="outline" className="rounded-xl font-bold font-solaiman h-11">
                <Link href="/services">সেবাসমূহ দেখুন</Link>
              </Button>
            </div>
          </div>
        </PageContainer>
      </main>

      <SiteFooter />
    </div>
  );
}
