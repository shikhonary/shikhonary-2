import type { Metadata } from "next";
import React from "react";
import { SiteHeader } from "@/modules/layout/site-header";
import { SiteFooter } from "@/modules/layout/site-footer";
import { PageContainer } from "@/modules/layout/page-container";

export const metadata: Metadata = {
  title: "ব্যবহারের শর্তাবলি",
  description: "শিখনারী ডিজিটাল শিক্ষা ও পরীক্ষা মূল্যায়ন প্ল্যাটফর্ম ব্যবহারের শর্তাবলি।",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SiteHeader />
      <main className="flex-1 py-12 sm:py-16">
        <PageContainer>
          <article className="rounded-3xl border border-border bg-card p-6 sm:p-10 shadow-level-1 font-solaiman">
            <div className="max-w-3xl space-y-6">
          <div className="space-y-2 border-b border-border pb-4">
            <span className="badge-indigo inline-block">শর্তাবলি</span>
            <h1 className="text-2xl sm:text-3xl font-black text-foreground">
              ব্যবহারের শর্তাবলি (Terms of Service)
            </h1>
            <p className="text-xs text-muted-foreground">সর্বশেষ হালনাগাদ: ২০২৬</p>
          </div>

          <section className="space-y-2">
            <h2 className="text-lg font-black">১. প্ল্যাটফর্ম ব্যবহার</h2>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              শিখনারীর প্রশ্ন ব্যাংক, প্রশ্নপত্র বিল্ডার, OMR ভেরিফায়ার এবং অনলাইন
              পরীক্ষা সেবা কেবল বৈধ শিক্ষামূলক ও প্রাতিষ্ঠানিক মূল্যায়নের কাজে ব্যবহারযোগ্য।
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-black">২. সাবস্ক্রিপশন ও ক্রেডিট</h2>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              মাসিক ও বাৎসরিক সাবস্ক্রিপশন প্যাকেজ এবং ক্রেডিট ব্যবহারের নিয়মাবলি
              প্ল্যাটফর্মের রিসোর্স মূল্যতালিকা অনুযায়ী নির্ধারিত হয়।
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-black">৩. অ্যাকাউন্ট নিরাপত্তা</h2>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              প্রতিষ্ঠানের অ্যাডমিন ও শিক্ষক অ্যাকাউন্টের পাসওয়ার্ড এবং রোল অনুমতির
              নিরাপত্তা বজায় রাখা সংশ্লিষ্ট ব্যবহারকারীর দায়িত্ব।
            </p>
          </section>
            </div>
          </article>
        </PageContainer>
      </main>
      <SiteFooter />
    </div>
  );
}
