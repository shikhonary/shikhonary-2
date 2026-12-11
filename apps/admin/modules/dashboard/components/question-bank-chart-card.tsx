"use client"

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@workspace/ui/components/chart"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { BookOpen } from "lucide-react"
import { toBengaliDigits } from "@workspace/utils"

interface QuestionBankChartCardProps {
  data?: Array<{ key: string; label: string; count: number }>
  totalSubjects?: number
  totalChapters?: number
  reportResolutionRate?: number
  isLoading?: boolean
}

const chartConfig = {
  count: {
    label: "প্রশ্ন সংখ্যা",
    color: "#6366f1",
  },
} satisfies ChartConfig

export function QuestionBankChartCard({
  data = [],
  totalSubjects = 0,
  totalChapters = 0,
  reportResolutionRate = 100,
  isLoading = false,
}: QuestionBankChartCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-card shadow-xs p-5 space-y-4 font-solaiman">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="size-9 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/40 flex items-center justify-center shrink-0">
            <BookOpen className="size-4.5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-foreground">
              প্রশ্নব্যাংক কনটেন্ট ডিস্ট্রিবিউশন
            </h3>
            <p className="text-[11px] text-muted-foreground">
              প্রধান প্রশ্ন ধরন অনুযায়ী মোট প্রশ্ন সংখ্যা
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <span className="rounded-lg bg-muted/50 px-2.5 py-1 border border-border/60">
            বিষয়: <strong className="text-foreground">{toBengaliDigits(String(totalSubjects))}</strong>
          </span>
          <span className="rounded-lg bg-muted/50 px-2.5 py-1 border border-border/60">
            অধ্যায়: <strong className="text-foreground">{toBengaliDigits(String(totalChapters))}</strong>
          </span>
          <span className="rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 px-2.5 py-1 border border-emerald-200/60 dark:border-emerald-800/40 font-semibold">
            সমাধান হার: {toBengaliDigits(String(reportResolutionRate))}%
          </span>
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-[240px] w-full rounded-xl" />
      ) : (
        <ChartContainer config={chartConfig} className="h-[240px] w-full">
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} className="stroke-border/60" />
            <XAxis
              type="number"
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => toBengaliDigits(String(v))}
              className="text-[11px]"
            />
            <YAxis
              type="category"
              dataKey="label"
              tickLine={false}
              axisLine={false}
              width={110}
              className="text-xs"
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="count" fill="#6366f1" radius={[0, 6, 6, 0]} barSize={18} />
          </BarChart>
        </ChartContainer>
      )}
    </div>
  )
}
