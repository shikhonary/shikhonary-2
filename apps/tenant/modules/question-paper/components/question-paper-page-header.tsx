"use client"

import Link from "next/link"
import { Button } from "@workspace/ui/components/button"
import { FileText, Plus, Sparkles, Coins } from "lucide-react"

export function QuestionPaperPageHeader() {
  return (
    <header className="w-full min-w-0 flex flex-col md:flex-row md:items-center md:justify-between gap-2.5 md:gap-4 pb-2 border-b border-border/50">
      {/* Brand Icon, Title & Active Badge */}
      <div className="flex items-center gap-2.5 md:gap-3.5 min-w-0 max-w-full">
        <div className="shrink-0 w-9 h-9 md:w-12 md:h-12 rounded-xl md:rounded-2xl bg-indigo-50 dark:bg-primary/10 border border-indigo-100/80 dark:border-primary/20 flex items-center justify-center text-indigo-600 dark:text-primary shadow-xs">
          <FileText className="w-4.5 h-4.5 md:w-6 md:h-6 stroke-[1.8]" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-lg md:text-2xl font-bold font-headline tracking-tight text-foreground leading-none">
              প্রশ্নপত্র ব্যবস্থাপনা
            </h1>
            <span className="inline-flex items-center gap-1 px-2 md:px-2.5 py-0.5 rounded-full text-[11px] md:text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40 shrink-0 font-headline">
              <Sparkles className="w-3 h-3 text-emerald-500" />
              <span>স্মার্ট AI বিল্ডার</span>
            </span>
          </div>
          <p className="mt-1 md:mt-1.5 text-[11px] md:text-[13px] text-muted-foreground font-body md:line-clamp-1 max-w-2xl leading-snug">
            প্রতিষ্ঠানের সকল বিষয়ের পরীক্ষার প্রশ্নপত্র তৈরি, AI সহায়তায় সম্পাদনা ও প্রিন্ট ব্যবস্থাপনা
          </p>
        </div>
      </div>

      {/* Primary Action Button */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0 md:flex-wrap">
        <Button
          variant="outline"
          asChild
          className="order-2 md:order-1 flex-auto md:flex-initial justify-center h-9 md:h-11 px-2.5 sm:px-3 md:px-4 rounded-xl md:rounded-2xl border-border bg-card hover:bg-muted text-[11px] sm:text-xs md:text-sm font-bold font-headline text-foreground cursor-pointer flex items-center gap-1.5 md:gap-2 whitespace-nowrap"
        >
          <Link href="/resource-pricing" title="প্রশ্ন প্রকারভিত্তিক ক্রেডিট রেট চার্ট">
            <Coins className="w-3.5 h-3.5 md:w-4 md:h-4 text-amber-500 shrink-0" />
            <span>ক্রেডিট রেট চার্ট</span>
          </Link>
        </Button>
        <Button
          asChild
          className="order-1 md:order-2 flex-auto md:flex-initial justify-center group relative h-9 md:h-11 px-2.5 sm:px-3 md:px-5 rounded-xl md:rounded-2xl bg-primary hover:bg-primary/95 text-white font-bold text-[11px] sm:text-xs md:text-sm shadow-md shadow-primary/25 transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 md:gap-2 whitespace-nowrap"
        >
          <Link href="/question-papers/create">
            <Plus className="w-3.5 h-3.5 md:w-4 md:h-4 transition-transform duration-200 group-hover:rotate-90 shrink-0" />
            <span>নতুন প্রশ্নপত্র তৈরি করুন</span>
          </Link>
        </Button>
      </div>
    </header>
  )
}
