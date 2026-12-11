"use client"

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@workspace/ui/components/chart"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { TrendingUp } from "lucide-react"
import { toBengaliDigits } from "@workspace/utils"

interface MonthlyTrendItem {
  key: string
  label: string
  users: number
  tenants: number
  subscriptions: number
  revenue: number
}

interface RevenueGrowthChartProps {
  data?: MonthlyTrendItem[]
  isLoading?: boolean
}

const chartConfig = {
  revenue: {
    label: "সাবস্ক্রিপশন আয় (৳)",
    color: "#6366f1",
  },
  subscriptions: {
    label: "নতুন সাবস্ক্রিপশন",
    color: "#10b981",
  },
} satisfies ChartConfig

export function RevenueGrowthChart({ data = [], isLoading = false }: RevenueGrowthChartProps) {
  const totalPeriodRevenue = data.reduce((sum, item) => sum + item.revenue, 0)
  const totalPeriodSubs = data.reduce((sum, item) => sum + item.subscriptions, 0)

  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-card shadow-xs p-5 space-y-5 font-solaiman">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="size-9 rounded-xl bg-indigo-50 dark:bg-primary/10 text-indigo-600 dark:text-primary border border-indigo-100/80 dark:border-primary/20 flex items-center justify-center shrink-0">
            <TrendingUp className="size-4.5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-foreground">
              মাসিক সাবস্ক্রিপশন আয় ও প্রবৃদ্ধি
            </h3>
            <p className="text-[11px] text-muted-foreground">
              নির্বাচিত সময়কালের মাসভিত্তিক আয় (৳) এবং নতুন সাবস্ক্রিপশন সংখ্যা
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <div className="rounded-xl bg-muted/40 border border-border/70 px-3 py-1.5">
            <span className="text-muted-foreground block text-[10px]">মোট আয়</span>
            <span className="font-bold text-foreground tabular-nums">
              ৳{toBengaliDigits(totalPeriodRevenue.toLocaleString())}
            </span>
          </div>
          <div className="rounded-xl bg-muted/40 border border-border/70 px-3 py-1.5">
            <span className="text-muted-foreground block text-[10px]">নতুন সাবস্ক্রিপশন</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {toBengaliDigits(String(totalPeriodSubs))}টি
            </span>
          </div>
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-[260px] w-full rounded-xl" />
      ) : (
        <ChartContainer config={chartConfig} className="h-[260px] w-full">
          <AreaChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="fillRevenue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border/60" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              className="text-xs"
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              width={56}
              tickFormatter={(v) => `৳${toBengaliDigits(String(v))}`}
              className="text-[11px]"
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Area
              type="monotone"
              dataKey="revenue"
              stroke="#6366f1"
              strokeWidth={2.2}
              fill="url(#fillRevenue)"
            />
          </AreaChart>
        </ChartContainer>
      )}
    </div>
  )
}
