"use client"

import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@workspace/ui/components/table"
import { ArrowRight, CheckCircle2, CreditCard } from "lucide-react"
import { toBengaliDigits } from "@workspace/utils"

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
  ACTIVE: {
    label: "সক্রিয়",
    className:
      "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40",
  },
  TRIALING: {
    label: "ট্রায়াল",
    className:
      "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border border-blue-200/60 dark:border-blue-800/40",
  },
  PAST_DUE: {
    label: "বকেয়া",
    className:
      "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/40",
  },
  CANCELED: {
    label: "বাতিল",
    className: "bg-muted text-muted-foreground border border-border/60",
  },
  EXPIRED: {
    label: "মেয়াদোত্তীর্ণ",
    className:
      "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-rose-200/60 dark:border-rose-800/40",
  },
}

export function RecentSubscriptionsCard() {
  const { data: items = [], isLoading } = useQuery(
    trpc.dashboard.getRecentSubscriptions.queryOptions(),
  )

  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-card shadow-xs overflow-hidden flex flex-col font-solaiman">
      <div className="px-5 py-4 border-b border-border/70 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="size-9 rounded-xl bg-indigo-50 dark:bg-primary/10 text-indigo-600 dark:text-primary border border-indigo-100/80 dark:border-primary/20 flex items-center justify-center shrink-0">
            <CreditCard className="size-4.5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-foreground truncate">
              সাম্প্রতিক সাবস্ক্রিপশন ও বিলিং
            </h3>
            <p className="text-[11px] text-muted-foreground truncate">
              সর্বশেষ প্রতিষ্ঠান সাবস্ক্রিপশন ও মেয়াদ সংক্রান্ত তথ্য
            </p>
          </div>
        </div>

        <Button asChild variant="ghost" size="sm" className="h-8 text-xs font-semibold gap-1 shrink-0">
          <Link href="/subscriptions">
            <span>সব দেখুন</span>
            <ArrowRight className="size-3.5" />
          </Link>
        </Button>
      </div>

      {isLoading ? (
        <div className="p-5 space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-center justify-between gap-3">
              <div className="space-y-1.5 flex-1">
                <Skeleton className="h-4 w-44" />
                <Skeleton className="h-3 w-28" />
              </div>
              <Skeleton className="h-6 w-16 rounded-full" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="py-14 px-6 text-center space-y-2">
          <div className="size-11 rounded-2xl bg-indigo-50 dark:bg-primary/10 text-indigo-600 dark:text-primary mx-auto flex items-center justify-center">
            <CreditCard className="size-5" />
          </div>
          <p className="text-sm font-bold text-foreground">কোনো সাবস্ক্রিপশন নেই</p>
          <p className="text-xs text-muted-foreground">
            নতুন প্রতিষ্ঠান সাবস্ক্রিপশন যুক্ত হলে এখানে প্রদর্শিত হবে।
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <Table className="w-full text-left">
            <TableHeader className="bg-muted/40 border-b border-border/70">
              <TableRow className="border-b border-border/70 hover:bg-transparent">
                <TableHead className="px-5 py-3 text-xs font-semibold text-muted-foreground h-auto">
                  প্রতিষ্ঠান ও প্ল্যান
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-semibold text-muted-foreground h-auto">
                  চক্র ও মূল্য
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-semibold text-muted-foreground h-auto">
                  মেয়াদ শেষ
                </TableHead>
                <TableHead className="px-5 py-3 text-right text-xs font-semibold text-muted-foreground h-auto">
                  অবস্থা
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-border/60">
              {items.slice(0, 7).map((sub) => {
                const st = STATUS_LABELS[sub.status] ?? {
                  label: sub.status,
                  className: "bg-muted text-muted-foreground border border-border/60",
                }
                return (
                  <TableRow
                    key={sub.id}
                    className="hover:bg-muted/30 transition-colors border-b border-border/60"
                  >
                    <TableCell className="px-5 py-3.5">
                      <div className="flex flex-col gap-1 min-w-0">
                        <span className="text-sm font-bold text-foreground truncate">
                          {sub.tenantName}
                        </span>
                        <div>
                          <Badge className="bg-indigo-50 dark:bg-primary/10 text-indigo-700 dark:text-primary border border-indigo-200/60 dark:border-primary/20 shadow-none text-[10px] font-semibold px-2 py-0">
                            {sub.planName}
                          </Badge>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">
                      <span className="font-semibold text-foreground block">
                        ৳{toBengaliDigits(String(sub.price ?? 0))}
                      </span>
                      <span>{sub.billingCycle === "YEARLY" ? "বার্ষিক" : "মাসিক"}</span>
                    </TableCell>
                    <TableCell className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">
                      {new Date(sub.endDate).toLocaleDateString("bn-BD", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </TableCell>
                    <TableCell className="px-5 py-3.5 text-right whitespace-nowrap">
                      <Badge
                        className={`shadow-none text-[10px] font-bold rounded-full px-2.5 py-0.5 ${st.className}`}
                      >
                        {sub.status === "ACTIVE" && <CheckCircle2 className="size-3 mr-1 inline" />}
                        {st.label}
                      </Badge>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
