"use client";

import React from "react";
import Link from "next/link";
import { Coins, Plus, ShieldCheck, Sparkles, AlertTriangle } from "lucide-react";
import { useTenantRole } from "@/modules/layout/ui/components/tenant-provider";
import {
  toBengaliDigits,
  naturalizePlanName,
} from "@/modules/subscription-plan/utils";
import type { DashboardSubscription } from "./dashboard-types";

interface CreditHealthCardProps {
  creditBalance: number;
  lifetimeCreditsSpent: number;
  subscription: DashboardSubscription | null;
}

export const CreditHealthCard: React.FC<CreditHealthCardProps> = ({
  creditBalance,
  lifetimeCreditsSpent,
  subscription,
}) => {
  const { canManageBilling } = useTenantRole();
  const isLocked = subscription && subscription.isCreditsEffective === false;
  const planTitle = naturalizePlanName(subscription?.planName) || "ফ্রি প্ল্যান";
  const isActive = subscription?.status === "ACTIVE";

  return (
    <section className="rounded-2xl border border-border/70 bg-card p-4 md:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-9 w-9 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Coins className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-foreground font-solaiman tracking-normal">
              ক্রেডিট ও সাবস্ক্রিপশন
            </h3>
            <p className="text-xs text-muted-foreground font-body tracking-normal truncate">
              {planTitle}
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold font-solaiman tracking-normal shrink-0 border ${
            isActive
              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25"
              : "bg-muted text-muted-foreground border-border"
          }`}
        >
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
          {isActive ? "সক্রিয়" : "অপেক্ষমাণ"}
        </span>
      </div>

      {/* Balance readout */}
      <div className="rounded-xl bg-muted/40 border border-border/60 p-3.5 space-y-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs font-semibold text-muted-foreground font-solaiman tracking-normal">
            উপলব্ধ AI ক্রেডিট
          </span>
          <span className="text-xs text-muted-foreground font-body tracking-normal">
            ব্যবহৃত: {toBengaliDigits(lifetimeCreditsSpent)}
          </span>
        </div>

        <div className="flex items-baseline gap-2">
          <span className="text-2xl md:text-3xl font-bold text-foreground font-solaiman tabular-nums leading-none">
            {toBengaliDigits(creditBalance)}
          </span>
          <span className="text-xs font-medium text-muted-foreground font-solaiman tracking-normal">
            ক্রেডিট
          </span>
        </div>

        {isLocked && (
          <p className="flex items-center gap-1.5 pt-1 text-xs font-medium text-rose-600 dark:text-rose-400 font-body tracking-normal leading-snug">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            ব্যবহারের জন্য সক্রিয় সাবস্ক্রিপশন প্রয়োজন
          </p>
        )}
      </div>

      {canManageBilling && (
        <div className="grid grid-cols-2 gap-2.5">
          <Link
            href="/credits"
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] rounded-xl border border-primary/25 bg-primary/10 hover:bg-primary/15 text-primary text-xs font-bold font-solaiman tracking-normal px-3 transition-colors"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            রিচার্জ করুন
          </Link>
          <Link
            href="/subscription"
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] rounded-xl border border-border bg-background hover:bg-muted/60 text-foreground text-xs font-bold font-solaiman tracking-normal px-3 transition-colors"
          >
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            প্ল্যান দেখুন
          </Link>
        </div>
      )}
    </section>
  );
};
