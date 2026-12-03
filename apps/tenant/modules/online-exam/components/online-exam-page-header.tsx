"use client"

import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { toBengaliDigits } from "@workspace/utils"
import { trpc } from "@/trpc/client"
import { Button } from "@workspace/ui/components/button"
import { Globe, Plus, ShieldCheck, Sparkles } from "lucide-react"

export function OnlineExamPageHeader() {
  const { data: subData } = useQuery({
    ...trpc.subscription.getMySubscription.queryOptions(),
    retry: false,
  })
  const creditQuota = subData?.quotas?.credits

  return (
    <header className="w-full min-w-0 flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-2 border-b border-border/50">
      {/* Brand Icon, Title & Active Badge */}
      <div className="flex items-center gap-3.5 min-w-0 max-w-full">
        <div className="shrink-0 w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-indigo-50 dark:bg-primary/10 border border-indigo-100/80 dark:border-primary/20 flex items-center justify-center text-indigo-600 dark:text-primary shadow-xs">
          <Globe className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.8]" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-bold font-headline tracking-tight text-foreground leading-none">
              অনলাইন পরীক্ষা ব্যবস্থাপনা
            </h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40 shrink-0 font-headline">
              <ShieldCheck className="w-3 h-3 text-emerald-500" />
              <span>বহুনির্বাচনি ও নকল প্রতিরোধ</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/40 shrink-0 font-headline">
              <Sparkles className="w-3 h-3 text-amber-500" />
              {creditQuota !== undefined ? (
                <span>
                  ব্যালেন্স: {toBengaliDigits(creditQuota.balance)} ক্রেডিট • প্রতি নতুন MCQ: ১ ক্রেডিট
                </span>
              ) : (
                <span>প্রতি নতুন MCQ: ১ ক্রেডিট</span>
              )}
            </span>
          </div>
          <p className="mt-1.5 text-xs sm:text-[13px] text-muted-foreground font-body line-clamp-1 max-w-2xl">
            শিক্ষার্থীদের জন্য ডিজিটাল বহুনির্বাচনি পরীক্ষা তৈরি, সরাসরি পর্যবেক্ষণ ও স্বয়ংক্রিয় ফলাফল ব্যবস্থাপনা
          </p>
        </div>
      </div>

      {/* Primary Action Button */}
      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 flex-wrap">
        <Button
          asChild
          className="group relative h-11 px-5 rounded-2xl bg-primary hover:bg-primary/95 text-white font-bold text-sm shadow-md shadow-primary/25 transition-all active:scale-95 cursor-pointer flex items-center gap-2"
        >
          <Link href="/online-exam/create">
            <Plus className="w-4 h-4 transition-transform duration-200 group-hover:rotate-90" />
            <span>নতুন অনলাইন পরীক্ষা তৈরি করুন</span>
          </Link>
        </Button>
      </div>
    </header>
  )
}
