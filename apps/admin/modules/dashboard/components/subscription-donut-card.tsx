"use client"

import { useQuery } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import { Cell, Pie, PieChart } from "recharts"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@workspace/ui/components/chart"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { Badge } from "@workspace/ui/components/badge"
import { PieChart as PieChartIcon } from "lucide-react"
import { toBengaliDigits } from "@workspace/utils"

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: "সক্রিয়",
  TRIALING: "ট্রায়াল",
  PAST_DUE: "বকেয়া",
  CANCELED: "বাতিল",
  EXPIRED: "মেয়াদোত্তীর্ণ",
}

interface SubscriptionDonutCardProps {
  planDistribution?: Array<{ name: string; count: number }>
  isLoadingPlans?: boolean
}

const chartConfig = {
  count: { label: "সাবস্ক্রিপশন" },
} satisfies ChartConfig

export function SubscriptionDonutCard({
  planDistribution = [],
  isLoadingPlans = false,
}: SubscriptionDonutCardProps) {
  const { data: items = [], isLoading } = useQuery(
    trpc.dashboard.getSubscriptionStatusDistribution.queryOptions(),
  )

  const totalCount = items.reduce((sum, i) => sum + i.count, 0)

  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-card shadow-xs p-5 space-y-4 font-solaiman">
      <div className="flex items-center gap-2.5">
        <div className="size-9 rounded-xl bg-indigo-50 dark:bg-primary/10 text-indigo-600 dark:text-primary border border-indigo-100/80 dark:border-primary/20 flex items-center justify-center shrink-0">
          <PieChartIcon className="size-4.5" />
        </div>
        <div>
          <h3 className="text-sm sm:text-base font-bold text-foreground">
            সাবস্ক্রিপশন ও প্ল্যান বিশ্লেষণ
          </h3>
          <p className="text-[11px] text-muted-foreground">
            স্ট্যাটাস অনুপাত ও প্ল্যানভিত্তিক বণ্টন
          </p>
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-[190px] w-full rounded-xl" />
      ) : items.length === 0 ? (
        <div className="py-8 text-center text-xs text-muted-foreground">
          বিশ্লেষণের জন্য এখনো কোনো সাবস্ক্রিপশন ডেটা নেই।
        </div>
      ) : (
        <div className="space-y-4">
          <div className="relative h-[180px] w-full">
            <ChartContainer config={chartConfig} className="h-[180px] w-full">
              <PieChart>
                <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                <Pie
                  data={items}
                  dataKey="count"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={76}
                  paddingAngle={3}
                >
                  {items.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl font-extrabold text-foreground tabular-nums">
                {toBengaliDigits(String(totalCount))}
              </span>
              <span className="text-[10px] text-muted-foreground">মোট প্ল্যান</span>
            </div>
          </div>

          <div className="space-y-2">
            {items.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className="size-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="font-semibold text-foreground">
                    {STATUS_LABELS[item.name] ?? item.name}
                  </span>
                </div>
                <span className="text-muted-foreground tabular-nums">
                  {toBengaliDigits(String(item.count))}টি ({toBengaliDigits(String(item.value))}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {!isLoadingPlans && planDistribution.length > 0 && (
        <div className="pt-3 border-t border-border/60 space-y-2">
          <p className="text-[11px] font-semibold text-muted-foreground">প্ল্যান অনুযায়ী সংখ্যা</p>
          <div className="flex flex-wrap gap-1.5">
            {planDistribution.map((p) => (
              <Badge
                key={p.name}
                variant="outline"
                className="rounded-lg bg-muted/40 border-border/80 text-[11px] font-semibold px-2 py-0.5"
              >
                {p.name}: {toBengaliDigits(String(p.count))}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
