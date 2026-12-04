import type { Metadata } from "next";
import React from "react";
import { SiteHeader } from "@/modules/layout/site-header";
import { SiteFooter } from "@/modules/layout/site-footer";
import { PageContainer } from "@/modules/layout/page-container";

export const metadata: Metadata = {
  title: "গোপনীয়তা নীতিমালা",
  description: "শিখনারী প্ল্যাটফর্মের ব্যবহারকারী ও শিক্ষাপ্রতিষ্ঠানের তথ্য সুরক্ষা ও গোপনীয়তা নীতিমালা।",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SiteHeader />
      <main className="flex-1 py-12 sm:py-16">
        <PageContainer>
          <article className="rounded-3xl border border-border bg-card p-6 sm:p-10 shadow-level-1 font-solaiman">
            <div className="max-w-3xl space-y-6">
          <div className="space-y-2 border-b border-border pb-4">
            <span className="badge-indigo inline-block">নীতিমালা</span>
            <h1 className="text-2xl sm:text-3xl font-black text-foreground">
              গোপনীয়তা নীতিমালা (Privacy Policy)
            </h1>
            <p className="text-xs text-muted-foreground">সর্বশেষ হালনাগাদ: ২০২৬</p>
          </div>

          <section className="space-y-2">
            <h2 className="text-lg font-black">১. সংগৃহীত তথ্য</h2>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              শিখনারীতে প্রতিষ্ঠান নিবন্ধন ও অ্যাকাউন্ট পরিচালনার জন্য ব্যবহারকারীর নাম,
              মোবাইল নম্বর বা ইমেইল, প্রতিষ্ঠানের নাম ও ঠিকানা সংরক্ষণ করা হয়।
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-black">২. প্রতিষ্ঠান ও প্রশ্নপত্রের তথ্যের নিরাপত্তা</h2>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              প্রতিটি প্রতিষ্ঠানের তৈরি প্রশ্নপত্র, OMR স্ক্যান ফলাফল ও অনলাইন পরীক্ষার
              তথ্য সম্পূর্ণ আলাদা টেন্যান্ট পরিবেশে নিরাপদ রাখা হয় এবং কোনো তৃতীয় পক্ষের
              সাথে শেয়ার করা হয় না।
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-black">৩. যোগাযোগ</h2>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              তথ্য সুরক্ষা সংক্রান্ত যেকোনো প্রশ্নে support@shikhonary.com ঠিকানায়
              যোগাযোগ করুন।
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
