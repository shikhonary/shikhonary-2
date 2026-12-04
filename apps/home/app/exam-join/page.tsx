"use client";

import React, { useState } from "react";
import { ExternalLink, Globe, ShieldCheck, Clock, Sparkles } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { SiteHeader } from "@/modules/layout/site-header";
import { SiteFooter } from "@/modules/layout/site-footer";
import { PageContainer } from "@/modules/layout/page-container";
import { getTenantExamUrl } from "@/lib/constants";

export default function ExamJoinPage() {
  const [tenantSlug, setTenantSlug] = useState("");
  const [examCode, setExamCode] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenantSlug.trim() || !examCode.trim()) return;
    window.location.href = getTenantExamUrl(tenantSlug, examCode);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SiteHeader />

      <main className="flex-1 py-14 sm:py-20">
        <PageContainer>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-5">
              <span className="badge-teal font-solaiman inline-flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5" />
                শিক্ষার্থী অনলাইন এক্সাম হল
              </span>
              <h1 className="text-3xl sm:text-4xl font-black text-foreground font-solaiman">
                প্রতিষ্ঠানের অনলাইন পরীক্ষায় অংশগ্রহণ করুন
              </h1>
              <p className="text-sm sm:text-base text-on-surface-variant font-solaiman leading-relaxed">
                আপনার শিক্ষক বা কোচিং সেন্টারের দেওয়া প্রতিষ্ঠানের আইডি (Slug) এবং
                পরীক্ষার কোড এখানে প্রবেশ করিয়ে সরাসরি অনলাইন পরীক্ষার হলে যুক্ত হোন।
              </p>

              <div className="space-y-3 pt-2">
                <div className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4">
                  <Clock className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                  <div className="space-y-0.5 font-solaiman">
                    <p className="text-sm font-bold text-foreground">স্বয়ংক্রিয় টাইমার ও সাবমিট</p>
                    <p className="text-xs text-muted-foreground">
                      নির্ধারিত সময় শেষ হলে উত্তর স্বয়ংক্রিয়ভাবে জমা হয়ে যায়।
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4">
                  <ShieldCheck className="h-5 w-5 text-tertiary shrink-0 mt-0.5" />
                  <div className="space-y-0.5 font-solaiman">
                    <p className="text-sm font-bold text-foreground">তাৎক্ষণিক ফলাফল ও মেধাক্রম</p>
                    <p className="text-xs text-muted-foreground">
                      পরীক্ষা শেষে শিক্ষক অনুমোদিত ফলাফল ও সঠিক উত্তর দেখতে পারবেন।
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-3xl border border-primary/25 bg-card p-6 sm:p-8 shadow-level-2 space-y-5">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-primary font-solaiman">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>সরাসরি পরীক্ষার লিংক</span>
                  </div>
                  <h2 className="text-xl font-black text-foreground font-solaiman">
                    পরীক্ষার তথ্য দিন
                  </h2>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-foreground font-solaiman">
                      প্রতিষ্ঠানের আইডি / স্লাগ (Tenant Slug)
                    </label>
                    <Input
                      value={tenantSlug}
                      onChange={(e) => setTenantSlug(e.target.value)}
                      placeholder="যেমন: adarsha-academy"
                      required
                      className="h-11 rounded-xl bg-background font-sans"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-foreground font-solaiman">
                      পরীক্ষার কোড (Exam Code)
                    </label>
                    <Input
                      value={examCode}
                      onChange={(e) => setExamCode(e.target.value)}
                      placeholder="যেমন: EXM-102"
                      required
                      className="h-11 rounded-xl bg-background font-sans"
                    />
                  </div>

                  <Button
                    type="submit"
                    className="w-full rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold font-solaiman h-12 text-base"
                  >
                    <span>পরীক্ষা শুরু করুন</span>
                    <ExternalLink className="h-4 w-4 ml-2" />
                  </Button>
                </form>
              </div>
            </div>
          </div>
        </PageContainer>
      </main>

      <SiteFooter />
    </div>
  );
}
