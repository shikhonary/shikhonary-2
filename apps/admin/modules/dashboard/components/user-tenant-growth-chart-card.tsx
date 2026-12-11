"use client"

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@workspace/ui/components/chart"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { Users } from "lucide-react"
import { toBengaliDigits } from "@workspace/utils"

interface MonthlyTrendItem {
  key: string
  label: string
  users: number
  tenants: number
}

interface UserTenantGrowthChartCardProps {
  data?: MonthlyTrendItem[]
  isLoading?: boolean
}

const chartConfig = {
  users: {
    label: "নতুন ব্যবহারকারী",
    color: "#3b82f6",
  },
  tenants: {
    label: "নতুন প্রতিষ্ঠান",
    color: "#10b981",
  },
} satisfies ChartConfig

export function UserTenantGrowthChartCard({
  data = [],
  isLoading = false,
}: UserTenantGrowthChartCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-card shadow-xs p-5 space-y-4 font-solaiman">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="size-9 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-200/60 dark:border-blue-800/40 flex items-center justify-center shrink-0">
            <Users className="size-4.5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-foreground">
              ব্যবহারকারী ও প্রতিষ্ঠান প্রবৃদ্ধি
            </h3>
            <p className="text-[11px] text-muted-foreground">
              মাসভিত্তিক নতুন ব্যবহারকারী বনাম নতুন শিক্ষা প্রতিষ্ঠান
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-[11px]">
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <span className="size-2.5 rounded-full bg-blue-500" />
            ব্যবহারকারী
          </span>
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <span className="size-2.5 rounded-full bg-emerald-500" />
            প্রতিষ্ঠান
          </span>
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-[240px] w-full rounded-xl" />
      ) : (
        <ChartContainer config={chartConfig} className="h-[240px] w-full">
          <BarChart data={data} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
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
              width={40}
              tickFormatter={(v) => toBengaliDigits(String(v))}
              className="text-[11px]"
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="users" fill="#3b82f6" radius={[5, 5, 0, 0]} />
            <Bar dataKey="tenants" fill="#10b981" radius={[5, 5, 0, 0]} />
          </BarChart>
        </ChartContainer>
      )}
    </div>
  )
}
