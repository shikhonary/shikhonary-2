"use client"

import { Globe, PlayCircle, Clock, Users } from "lucide-react"

const toBengaliDigits = (num?: number | string | null): string => {
  if (num === null || num === undefined || num === "") return "০"
  const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"]
  return num
    .toString()
    .split("")
    .map((char) => (/\d/.test(char) ? bengaliDigits[parseInt(char)] : char))
    .join("")
}

interface OnlineExamStatsCardsProps {
  total?: number
  live?: number
  draftAndScheduled?: number
  totalAttempts?: number
  isLoading?: boolean
}

export function OnlineExamStatsCards({
  total = 0,
  live = 0,
  draftAndScheduled = 0,
  totalAttempts = 0,
  isLoading = false,
}: OnlineExamStatsCardsProps) {
  const cards = [
    {
      title: "মোট অনলাইন পরীক্ষা",
      value: `${toBengaliDigits(total)}টি`,
      subtitle: "তৈরিকৃত সকল বহুনির্বাচনি পরীক্ষা",
      icon: Globe,
      iconColor: "text-indigo-600 dark:text-indigo-400",
      iconBg:
        "bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-800/40",
    },
    {
      title: "চলমান পরীক্ষা",
      value: `${toBengaliDigits(live)}টি`,
      subtitle: "বর্তমানে শিক্ষার্থীরা অংশ নিচ্ছে",
      icon: PlayCircle,
      iconColor: "text-emerald-600 dark:text-emerald-400",
      iconBg:
        "bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-800/40",
    },
    {
      title: "খসড়া ও সময় নির্ধারিত",
      value: `${toBengaliDigits(draftAndScheduled)}টি`,
      subtitle: "প্রকাশের অপেক্ষায় থাকা পরীক্ষা",
      icon: Clock,
      iconColor: "text-amber-600 dark:text-amber-400",
      iconBg:
        "bg-amber-50 dark:bg-amber-950/40 border border-amber-100 dark:border-amber-800/40",
    },
    {
      title: "মোট অংশগ্রহণ",
      value: `${toBengaliDigits(totalAttempts)} জন`,
      subtitle: "সকল পরীক্ষায় মোট অংশগ্রহণকারী",
      icon: Users,
      iconColor: "text-teal-600 dark:text-teal-400",
      iconBg:
        "bg-teal-50 dark:bg-teal-950/40 border border-teal-100 dark:border-teal-800/40",
    },
  ]

  if (isLoading) {
    return (
      <div>
        <div className="grid grid-cols-2 gap-2 sm:hidden">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="bg-card rounded-xl p-2.5 border border-slate-200/80 dark:border-white/[0.06] shadow-2xs flex items-center gap-2.5 animate-pulse"
            >
              <div className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-white/10 shrink-0" />
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="h-2.5 w-14 bg-slate-200 dark:bg-white/10 rounded" />
                <div className="h-4 w-10 bg-slate-200 dark:bg-white/10 rounded" />
              </div>
            </div>
          ))}
        </div>
        <div className="hidden sm:grid grid-cols-2 lg:grid-cols-4 gap-4.5">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="bg-card rounded-2xl p-5 border border-slate-200/80 dark:border-white/[0.06] shadow-xs flex flex-col justify-between animate-pulse"
            >
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <div className="h-3 w-20 bg-slate-200 dark:bg-white/10 rounded" />
                  <div className="h-7 w-24 bg-slate-200 dark:bg-white/10 rounded-md" />
                </div>
                <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-white/10" />
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/[0.06]">
                <div className="h-3 w-32 bg-slate-200 dark:bg-white/10 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <section aria-label="অনলাইন পরীক্ষা পরিসংখ্যান">
      {/* Mobile Compact 2x2 Grid */}
      <div className="grid grid-cols-2 gap-2 sm:hidden">
        {cards.map((card, idx) => {
          const Icon = card.icon
          return (
            <div
              key={idx}
              className="bg-card rounded-xl p-2.5 border border-slate-200/80 dark:border-white/[0.06] shadow-2xs flex items-center gap-2.5 min-w-0"
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${card.iconBg}`}
              >
                <Icon className={`w-4 h-4 ${card.iconColor}`} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium text-muted-foreground truncate">
                  {card.title}
                </p>
                <p className="text-sm font-bold text-foreground font-headline truncate">
                  {card.value}
                </p>
              </div>
            </div>
          )
        })}
      </div>

      {/* Desktop 4-Column Cards */}
      <div className="hidden sm:grid grid-cols-2 lg:grid-cols-4 gap-4.5">
        {cards.map((card, idx) => {
          const Icon = card.icon
          return (
            <div
              key={idx}
              className="bg-card rounded-2xl p-5 border border-slate-200/80 dark:border-white/[0.06] shadow-xs flex flex-col justify-between transition-colors hover:border-primary/30"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <p className="text-xs font-medium text-muted-foreground">
                    {card.title}
                  </p>
                  <p className="text-2xl font-bold text-foreground font-headline tracking-tight">
                    {card.value}
                  </p>
                </div>
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.iconBg}`}
                >
                  <Icon className={`w-5 h-5 ${card.iconColor}`} />
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/[0.06]">
                <p className="text-xs text-muted-foreground truncate">
                  {card.subtitle}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
