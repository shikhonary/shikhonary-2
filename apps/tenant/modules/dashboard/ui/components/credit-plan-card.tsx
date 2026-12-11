"use client";

import React from "react";
import Link from "next/link";
import { Sparkles, Coins, Plus, ShieldCheck, ArrowRight } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { Badge } from "@workspace/ui/components/badge";
import { toBengaliDigits, naturalizePlanName } from "@/modules/subscription-plan/utils";

interface SubscriptionInfo {
  status: string;
  planName: string;
  badge?: string | null;
  currentPeriodEnd?: Date | string | null;
  isCreditsEffective?: boolean;
}

interface CreditPlanCardProps {
  creditBalance: number;
  subscription: SubscriptionInfo | null;
}

export const CreditPlanCard: React.FC<CreditPlanCardProps> = ({
  creditBalance,
  subscription,
}) => {
  return (
    <div className="rounded-xl md:rounded-3xl border border-border/70 bg-card p-3.5 md:p-5 shadow-2xs space-y-2.5 md:space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-border/50">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Coins className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground font-solaiman">
              প্ল্যান ও ক্রেডিট ওয়ালেট
            </h3>
            <p className="text-[11px] text-muted-foreground font-body">
              AI ফিচার ও ব্যালেন্স স্থিতি
            </p>
          </div>
        </div>
      </div>

      {/* Credit Balance Box */}
      <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 dark:bg-amber-500/10 p-2.5 md:p-3 space-y-1 md:space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-muted-foreground font-solaiman">
            উপলব্ধ AI ক্রেডিট
          </span>
          <Button
            asChild
            size="sm"
            className="h-6 px-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[10px] font-solaiman flex items-center gap-1 cursor-pointer shadow-2xs"
          >
            <Link href="/credits">
              <Plus className="h-3 w-3 stroke-[3]" />
              <span>রিচার্জ</span>
            </Link>
          </Button>
        </div>

        <div className="flex items-baseline gap-1.5">
          <span
            className="text-2xl sm:text-3xl font-black text-amber-900 dark:text-amber-300 font-solaiman"
            style={{ fontFamily: '"SolaimanLipi", "Kalpurush", sans-serif' }}
          >
            {toBengaliDigits(creditBalance)}
          </span>
          <span className="text-[11px] font-bold text-amber-800/80 dark:text-amber-400/80 font-solaiman">
            ক্রেডিট (মেয়াদহীন)
          </span>
        </div>
        {subscription && subscription.isCreditsEffective === false && (
          <p className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 font-body">
            নিরাপদে সংরক্ষিত • ব্যবহার করতে সক্রিয় সাবস্ক্রিপশন প্রয়োজন
          </p>
        )}
      </div>

      {/* Subscription Tier Info */}
      <div className="rounded-xl border border-border/60 p-2.5 md:p-3 space-y-1.5 md:space-y-2 bg-muted/20 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-muted-foreground font-solaiman">
            বর্তমান প্যাকেজ
          </span>
          <Badge className="bg-primary/10 text-primary border border-primary/20 text-[10px] font-bold rounded-md font-solaiman">
            {naturalizePlanName(subscription?.planName) || "ফ্রি প্ল্যান"}
          </Badge>
        </div>

        <div className="flex items-center justify-between pt-1.5 border-t border-border/40 text-[11px] font-solaiman">
          <span className="text-muted-foreground">অবস্থা</span>
          <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5" />
            {subscription?.status === "ACTIVE" ? "সক্রিয়" : "অপেক্ষমাণ"}
          </span>
        </div>

        <Button
          asChild
          variant="outline"
          className="w-full h-7.5 rounded-lg text-xs font-bold text-primary border-border hover:bg-muted/60 cursor-pointer font-solaiman mt-0.5"
        >
          <Link href="/subscription" className="flex items-center justify-center gap-1.5">
            <Sparkles className="h-3 w-3" />
            <span>প্ল্যান আপগ্রেড ও বিবরণ</span>
          </Link>
        </Button>
      </div>
    </div>
  );
};
