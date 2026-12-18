"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Lock, ArrowRight, X, Coins } from "lucide-react";
import { useMySubscription } from "../../services/use-subscription";
import { toBengaliDigits } from "../../utils";

export const CreditLockAlertBanner: React.FC = () => {
  const pathname = usePathname();
  const [dismissed, setDismissed] = useState(false);
  const { data: subscriptionDetails, isLoading } = useMySubscription();

  if (dismissed || isLoading || !subscriptionDetails) return null;
  if (subscriptionDetails.hasValidSubscription !== false) return null;
  if (pathname.startsWith("/subscription")) return null;

  const creditBalance =
    (subscriptionDetails as any)?.quotas?.credits?.balance ??
    (subscriptionDetails as any)?.usage?.credits ??
    0;

  return (
    <div className="mb-4 sm:mb-5 relative overflow-hidden rounded-2xl border border-amber-300/80 dark:border-amber-500/30 bg-gradient-to-r from-amber-50 via-orange-50/60 to-white dark:from-amber-950/40 dark:via-orange-950/20 dark:to-card p-3.5 sm:p-4 shadow-xs font-solaiman">
      <div className="h-[2.5px] w-full absolute top-0 left-0 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500" />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="size-9 sm:size-10 rounded-xl bg-amber-500/15 border border-amber-500/25 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
            <Lock className="size-4.5" />
          </div>

          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="font-bold text-xs sm:text-sm text-amber-950 dark:text-amber-100 leading-tight">
                {creditBalance > 0
                  ? "সাবস্ক্রিপশন সক্রিয় নেই — আপনার ক্রেডিট নিরাপদে সংরক্ষিত আছে"
                  : "সাবস্ক্রিপশন নবায়ন প্রয়োজন"}
              </h4>
              {creditBalance > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-200 border border-amber-500/25 px-2 py-0.5 text-[10.5px] font-bold">
                  <Coins className="size-3" />
                  {toBengaliDigits(creditBalance)} ক্রেডিট সংরক্ষিত
                </span>
              )}
            </div>

            <p className="text-[11.5px] sm:text-xs text-amber-900/80 dark:text-amber-200/80 leading-relaxed">
              {creditBalance > 0
                ? "আপনার জমানো ক্রেডিটের কোনো মেয়াদ শেষ হয় না এবং কখনোই হারাবে না। পুনরায় ব্যবহার করতে যেকোনো একটি সক্রিয় প্ল্যান চালু করুন।"
                : "প্রশ্নপত্র তৈরি, ওএমআর ও AI ফিচার ব্যবহার অব্যাহত রাখতে অনুগ্রহ করে সাবস্ক্রিপশন প্ল্যান সচল করুন।"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
          <Link
            href="/subscription"
            className="inline-flex items-center gap-1.5 h-8.5 px-3.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-xs transition-all active:scale-95"
          >
            <span>প্ল্যান সচল করুন</span>
            <ArrowRight className="size-3.5" />
          </Link>

          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="p-1.5 rounded-lg text-amber-800/70 dark:text-amber-300/70 hover:text-amber-950 dark:hover:text-white hover:bg-amber-500/10 transition-colors cursor-pointer"
            aria-label="বন্ধ করুন"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
