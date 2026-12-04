import type { Metadata } from "next";
import React from "react";
import { SiteHeader } from "@/modules/layout/site-header";
import { SiteFooter } from "@/modules/layout/site-footer";
import { PageContainer } from "@/modules/layout/page-container";
import { PricingPlansSection } from "@/modules/pricing/pricing-plans-section";
import { CreditCalculatorSection } from "@/modules/pricing/credit-calculator-section";

export const metadata: Metadata = {
  title: "মূল্যতালিকা ও ক্রেডিট ক্যালকুলেটর",
  description:
    "শিখনারী সাবস্ক্রিপশন প্যাকেজ, প্রশ্ন টাইপ অনুযায়ী ক্রেডিট রেট এবং মাসিক খরচ হিসাব করার ক্যালকুলেটর।",
};

export const dynamic = "force-dynamic";

export default function PricingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SiteHeader />

      <main className="flex-1 py-12 sm:py-16">
        <PageContainer className="space-y-16">
          <PricingPlansSection showHeading />

          <section id="calculator" className="scroll-mt-24 pt-6 border-t border-border">
            <CreditCalculatorSection />
          </section>
        </PageContainer>
      </main>

      <SiteFooter />
    </div>
  );
}
