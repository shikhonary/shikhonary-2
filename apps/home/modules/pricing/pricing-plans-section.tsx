"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Sparkles, ArrowRight, Crown } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { cn } from "@workspace/ui/lib/utils";
import {
  formatBengaliPrice,
  naturalizePlanDescription,
  naturalizePlanName,
  toBengaliDigits,
} from "@workspace/utils";
import { trpc } from "@/trpc/client";
import { getTenantOnboardingUrl } from "@/lib/constants";

type BillingCycle = "MONTHLY" | "YEARLY";

interface PublicPlanItem {
  id: string;
  name: string;
  displayName: string;
  description?: string | null;
  monthlyPriceBDT: number;
  yearlyPriceBDT: number;
  isActive: boolean;
  isPopular?: boolean;
  defaultStudentLimit: number;
  defaultTeacherLimit: number;
  defaultExamLimit: number;
  defaultCreditLimit: number;
  canCreateExams?: boolean;
  canUseAiFeatures?: boolean;
  canExportReports?: boolean;
  canUseCustomDomain?: boolean;
  [key: string]: unknown;
}

const FEATURE_LABELS: Array<{ key: string; label: string }> = [
  { key: "canCreateExams", label: "অনলাইন পরীক্ষা ও এক্সাম রানার" },
  { key: "canUseAiFeatures", label: "এআই প্রশ্ন জেনারেশন সহায়ক" },
  { key: "canExportReports", label: "প্রিন্ট-রেডি PDF ও মেধা তালিকা" },
  { key: "canUseCustomDomain", label: "প্রতিষ্ঠানের কাস্টম ব্র্যান্ডিং" },
];

export function PricingPlansSection({ showHeading = true }: { showHeading?: boolean }) {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("MONTHLY");

  const { data, isLoading } = useQuery(
    trpc.subscriptionPlan.listPublic.queryOptions({ isActive: true })
  );

  const rawPlans = ((data as { plans?: PublicPlanItem[] } | undefined)?.plans) ?? [];
  const plans = rawPlans
    .filter(
      (p) =>
        p.isActive &&
        p.monthlyPriceBDT > 0 &&
        ["teacher", "academy", "campus"].includes((p.name || "").toLowerCase())
    )
    .sort((a, b) => a.monthlyPriceBDT - b.monthlyPriceBDT);

  return (
    <div className="space-y-8">
      {showHeading && (
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="badge-indigo font-solaiman inline-block">
            স্বচ্ছ ও সাশ্রয়ী প্যাকেজ
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-foreground font-solaiman">
            আপনার প্রতিষ্ঠানের আকার অনুযায়ী সেরা প্ল্যান বেছে নিন
          </h2>
          <p className="text-sm sm:text-base text-on-surface-variant font-solaiman">
            প্রতিটি প্যাকেজেই পাচ্ছেন প্রশ্ন ব্যাংক অ্যাক্সেস, স্মার্ট প্রশ্নপত্র বিল্ডার
            এবং মাসিক ফ্রি এআই ক্রেডিট।
          </p>
        </div>
      )}

      {/* Monthly / Yearly Toggle */}
      <div className="flex justify-center">
        <div className="inline-flex items-center rounded-2xl border border-border bg-card p-1.5 shadow-xs">
          <button
            type="button"
            onClick={() => setBillingCycle("MONTHLY")}
            className={cn(
              "rounded-xl px-5 py-2 text-sm font-bold font-solaiman transition-all cursor-pointer",
              billingCycle === "MONTHLY"
                ? "bg-primary text-white shadow-xs"
                : "text-foreground/75 hover:text-foreground"
            )}
          >
            মাসিক বিলিং
          </button>
          <button
            type="button"
            onClick={() => setBillingCycle("YEARLY")}
            className={cn(
              "rounded-xl px-5 py-2 text-sm font-bold font-solaiman transition-all flex items-center gap-2 cursor-pointer",
              billingCycle === "YEARLY"
                ? "bg-primary text-white shadow-xs"
                : "text-foreground/75 hover:text-foreground"
            )}
          >
            <span>বাৎসরিক বিলিং</span>
            <span className="rounded-full bg-secondary/15 text-secondary px-2 py-0.5 text-[11px] font-black">
              সাশ্রয়ী
            </span>
          </button>
        </div>
      </div>

      {/* Plans Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-[460px] rounded-3xl" />
          ))}
        </div>
      ) : plans.length === 0 ? (
        <div className="rounded-3xl border border-border bg-card p-10 text-center space-y-3">
          <p className="text-base font-bold text-foreground font-solaiman">
            সাবস্ক্রিপশন প্যাকেজ তথ্য বর্তমানে হালনাগাদ হচ্ছে
          </p>
          <Button asChild className="rounded-xl bg-primary text-primary-foreground font-solaiman">
            <a href={getTenantOnboardingUrl()}>বিনামূল্যে ট্রায়াল দিয়ে শুরু করুন</a>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {plans.map((plan) => {
            const isPopular = Boolean(plan.isPopular) || plan.name === "academy";
            const price =
              billingCycle === "YEARLY" ? plan.yearlyPriceBDT : plan.monthlyPriceBDT;
            const monthlyEquivalent =
              billingCycle === "YEARLY"
                ? Math.round(plan.yearlyPriceBDT / 12)
                : plan.monthlyPriceBDT;

            return (
              <div
                key={plan.id}
                className={cn(
                  "rounded-3xl border bg-card p-6 sm:p-7 flex flex-col justify-between transition-all",
                  isPopular
                    ? "border-primary/60 ring-2 ring-primary/15 shadow-level-2 relative"
                    : "border-border shadow-level-1 hover:border-primary/35"
                )}
              >
                {isPopular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-3.5 py-1 text-xs font-black text-secondary-foreground shadow-xs font-solaiman">
                      <Crown className="h-3.5 w-3.5" />
                      সবচেয়ে জনপ্রিয়
                    </span>
                  </div>
                )}

                <div className="space-y-5">
                  <div className="space-y-1.5">
                    <h3 className="text-2xl font-black text-foreground font-solaiman">
                      {naturalizePlanName(plan.displayName || plan.name)}
                    </h3>
                    <p className="text-xs sm:text-sm text-on-surface-variant font-solaiman leading-relaxed">
                      {naturalizePlanDescription(plan.name, plan.description)}
                    </p>
                  </div>

                  {/* Price */}
                  <div className="pt-2 pb-4 border-b border-border/80">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-3xl sm:text-4xl font-black text-primary font-solaiman">
                        {formatBengaliPrice(price)}
                      </span>
                      <span className="text-xs font-semibold text-muted-foreground font-solaiman">
                        / {billingCycle === "YEARLY" ? "বছর" : "মাস"}
                      </span>
                    </div>
                    {billingCycle === "YEARLY" && (
                      <p className="text-xs text-tertiary font-bold font-solaiman mt-1">
                        মাসিক গড় খরচ মাত্র {formatBengaliPrice(monthlyEquivalent)}
                      </p>
                    )}
                  </div>

                  {/* Quotas */}
                  <div className="rounded-2xl border border-border/80 bg-background p-4 space-y-2.5 text-xs sm:text-sm font-solaiman">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">মাসিক এআই ক্রেডিট</span>
                      <span className="font-black text-foreground">
                        {toBengaliDigits(plan.defaultCreditLimit)} ক্রেডিট
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">শিক্ষক ও টিম সদস্য</span>
                      <span className="font-black text-foreground">
                        {plan.defaultTeacherLimit >= 999
                          ? "আনলিমিটেড"
                          : `${toBengaliDigits(plan.defaultTeacherLimit)} জন`}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">শিক্ষার্থী কোটা</span>
                      <span className="font-black text-foreground">
                        {plan.defaultStudentLimit >= 9999
                          ? "আনলিমিটেড"
                          : `${toBengaliDigits(plan.defaultStudentLimit)} জন`}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">মাসিক পরীক্ষা সীমা</span>
                      <span className="font-black text-foreground">
                        {plan.defaultExamLimit >= 999
                          ? "আনলিমিটেড"
                          : `${toBengaliDigits(plan.defaultExamLimit)}টি`}
                      </span>
                    </div>
                  </div>

                  {/* Capabilities */}
                  <ul className="space-y-2.5">
                    {FEATURE_LABELS.map((feat) => {
                      const enabled = Boolean(plan[feat.key]);
                      if (!enabled) return null;
                      return (
                        <li
                          key={feat.key}
                          className="flex items-center gap-2 text-xs sm:text-sm text-foreground font-solaiman"
                        >
                          <Check className="h-4 w-4 text-tertiary shrink-0" />
                          <span>{feat.label}</span>
                        </li>
                      );
                    })}
                    <li className="flex items-center gap-2 text-xs sm:text-sm text-foreground font-solaiman">
                      <Check className="h-4 w-4 text-tertiary shrink-0" />
                      <span>OMR শিট প্রিন্ট ও স্ক্যানার অ্যাক্সেস</span>
                    </li>
                  </ul>
                </div>

                <div className="pt-6">
                  <Button
                    asChild
                    className={cn(
                      "w-full rounded-xl font-bold font-solaiman h-11",
                      isPopular
                        ? "bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm shadow-primary/25"
                        : "bg-accent text-primary hover:bg-primary hover:text-primary-foreground"
                    )}
                  >
                    <a
                      href={getTenantOnboardingUrl({
                        plan: plan.name,
                        cycle: billingCycle,
                      })}
                      className="flex items-center justify-center gap-1.5"
                    >
                      <Sparkles className="h-4 w-4" />
                      <span>প্ল্যানটি নির্বাচন করুন</span>
                      <ArrowRight className="h-4 w-4" />
                    </a>
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
