"use client"

import React from "react"
import Link from "next/link"
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle,
  Clock,
  Copy,
  Eye,
  Globe,
  ListChecks,
  Lock,
  MoreVertical,
  Play,
  Plus,
  StopCircle,
  Trash,
  Users,
} from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import type { OnlineExamItem } from "./online-exam-data-table"

const toBengaliDigits = (num?: number | string | null): string => {
  if (num === null || num === undefined || num === "") return "০"
  const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"]
  return num
    .toString()
    .split("")
    .map((char) => (/\d/.test(char) ? bengaliDigits[parseInt(char)] : char))
    .join("")
}

function formatDurationBn(minutes: number): string {
  if (!minutes) return "০ মিনিট"
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  if (hours > 0 && mins > 0) {
    return `${toBengaliDigits(hours)} ঘণ্টা ${toBengaliDigits(mins)} মিনিট`
  }
  if (hours > 0) {
    return `${toBengaliDigits(hours)} ঘণ্টা`
  }
  return `${toBengaliDigits(mins)} মিনিট`
}

export function getOnlineExamStatusBadge(status: string) {
  if (status === "LIVE") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/40 font-headline">
        <CheckCircle className="h-3 w-3 shrink-0" />
        <span>চলমান</span>
      </span>
    )
  }
  if (status === "SCHEDULED") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-400 dark:border-indigo-800/40 font-headline">
        <Clock className="h-3 w-3 shrink-0" />
        <span>সময় নির্ধারিত</span>
      </span>
    )
  }
  if (status === "ENDED" || status === "ARCHIVED") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 dark:bg-white/[0.06] dark:text-slate-300 dark:border-white/[0.08] font-headline">
        <StopCircle className="h-3 w-3 shrink-0" />
        {status === "ARCHIVED" ? (
          <span>সংরক্ষিত</span>
        ) : (
          <>
            <span className="md:hidden">পরীক্ষা শেষ</span>
            <span className="hidden md:inline">সমাপ্ত</span>
          </>
        )}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800/40 font-headline">
      <AlertTriangle className="h-3 w-3 shrink-0" />
      <span>খসড়া</span>
    </span>
  )
}

interface OnlineExamCardGridProps {
  items: OnlineExamItem[]
  isLoading?: boolean
  onCopyLink: (examCode: string, passcode?: string | null) => void
  onPublish: (id: string) => void
  onEnd: (id: string) => void
  onDelete: (id: string) => void
  isMutating?: boolean
}

export const OnlineExamCardGrid: React.FC<OnlineExamCardGridProps> = ({
  items,
  isLoading,
  onCopyLink,
  onPublish,
  onEnd,
  onDelete,
  isMutating = false,
}) => {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-5">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="bg-card rounded-xl md:rounded-2xl border border-slate-200/80 dark:border-white/[0.08] shadow-xs flex flex-col justify-between overflow-hidden animate-pulse select-none"
          >
            {/* Upper Content */}
            <div className="p-3.5 pb-2.5 md:p-6 md:pb-4 space-y-3 md:space-y-4">
              <div className="flex items-start justify-between gap-2.5 md:gap-3 mb-2 md:mb-3.5">
                <div className="flex items-start gap-2.5 md:gap-3 min-w-0 flex-1">
                  <div className="w-9 h-9 md:w-11 md:h-11 rounded-lg md:rounded-xl bg-indigo-50 dark:bg-primary/10 border border-indigo-100 dark:border-primary/20 shrink-0 mt-0.5" />
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="h-5 w-3/4 bg-slate-200/80 dark:bg-white/10 rounded-md" />
                    <div className="h-3.5 w-1/2 bg-slate-100 dark:bg-white/[0.06] rounded" />
                  </div>
                </div>
                <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-white/[0.06] shrink-0" />
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <div className="h-6 w-16 bg-indigo-50 dark:bg-indigo-950/40 rounded-lg border border-indigo-100 dark:border-indigo-800/30" />
                <div className="h-6 w-20 bg-slate-100 dark:bg-white/[0.06] rounded-lg" />
                <div className="h-6 w-16 bg-slate-100 dark:bg-white/[0.06] rounded-lg" />
              </div>

              <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-100 dark:border-white/[0.04]">
                <div className="h-5 w-16 bg-slate-100 dark:bg-white/[0.06] rounded-full" />
                <div className="h-3.5 w-20 bg-slate-100 dark:bg-white/[0.04] rounded" />
              </div>
            </div>

            <div className="px-3.5 md:px-5 py-2.5 md:py-3 bg-slate-50/60 dark:bg-white/[0.02] border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <div className="h-8 w-8 bg-slate-200/60 dark:bg-white/[0.04] rounded-lg" />
                <div className="h-8 w-16 bg-slate-200/60 dark:bg-white/[0.04] rounded-lg" />
              </div>
              <div className="h-8 w-24 bg-indigo-200/60 dark:bg-primary/20 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="py-16 px-6 text-center bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.06] p-8 shadow-xs">
        <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 mx-auto flex items-center justify-center mb-4 border border-indigo-100 dark:border-indigo-800/40">
          <Globe className="w-8 h-8" />
        </div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-foreground font-headline">
          কোনো অনলাইন পরীক্ষা পাওয়া যায়নি
        </h3>
        <p className="mt-1.5 text-xs sm:text-sm text-slate-500 dark:text-muted-foreground max-w-md mx-auto font-body">
          আপনার তৈরি করা যেকোনো বহুনির্বাচনি প্রশ্নপত্রকে নিরাপদ অনলাইন পরীক্ষায় রূপান্তর করে শুরু করুন।
        </p>
        <div className="mt-6">
          <Button
            asChild
            className="rounded-xl bg-primary text-primary-foreground font-bold h-10 px-5 gap-2 shadow-xs hover:shadow-md transition-all font-headline"
          >
            <Link href="/online-exam/create">
              <Plus className="w-4 h-4" />
              <span>নতুন পরীক্ষা তৈরি করুন</span>
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      {items.map((exam) => {
        const isEditable =
          exam.status !== "LIVE" &&
          exam.status !== "ENDED" &&
          exam.status !== "ARCHIVED"

        return (
          <article
            key={exam.id}
            className="bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.08] shadow-xs hover:shadow-md hover:border-indigo-300 dark:hover:border-primary/40 transition-all duration-200 flex flex-col justify-between overflow-hidden group select-none relative"
          >
            {/* Top Container */}
            <div className="p-6 pb-4">
              {/* Header: Icon, Title, Exam Code & Dropdown Actions */}
              <div className="flex items-start justify-between gap-3 mb-3.5">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-primary/10 border border-indigo-100 dark:border-primary/20 text-indigo-600 dark:text-primary flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white dark:group-hover:bg-primary dark:group-hover:text-primary-foreground transition-colors duration-200 shrink-0 mt-0.5">
                    <Globe className="w-5 h-5 stroke-[1.8]" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-bold font-headline text-slate-900 dark:text-foreground group-hover:text-indigo-600 dark:group-hover:text-primary transition-colors truncate">
                      {exam.title}
                    </h3>
                    <p className="text-xs font-medium text-slate-500 dark:text-muted-foreground font-mono mt-0.5 truncate">
                      কোড: {exam.examCode} •{" "}
                      <span className="font-body">
                        {toBengaliDigits(exam._count.questions)}টি প্রশ্ন
                      </span>
                    </p>
                  </div>
                </div>

                {/* More Action Menu */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="rounded-lg p-1.5 text-muted-foreground hover:text-foreground hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer h-8 w-8 shrink-0"
                    >
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    className="bg-popover border border-slate-200 dark:border-white/[0.08] shadow-lg rounded-xl p-1.5 min-w-[165px] font-headline"
                  >
                    <DropdownMenuItem
                      onClick={() => onCopyLink(exam.examCode, exam.passcode)}
                      className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-bold text-primary hover:bg-primary/10"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>লিংক কপি করুন</span>
                    </DropdownMenuItem>
                    {isEditable && (
                      <DropdownMenuItem
                        asChild
                        className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-foreground hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                      >
                        <Link href={`/online-exam/picker/${exam.id}`}>
                          <ListChecks className="h-3.5 w-3.5" />
                          <span>প্রশ্ন বাছাই করুন</span>
                        </Link>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem
                      asChild
                      className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-foreground hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                    >
                      <Link href={`/online-exam/${exam.id}`}>
                        <Eye className="h-3.5 w-3.5" />
                        <span>বিস্তারিত ও ফলাফল</span>
                      </Link>
                    </DropdownMenuItem>
                    {exam.status === "DRAFT" && (
                      <DropdownMenuItem
                        disabled={isMutating}
                        onClick={() => onPublish(exam.id)}
                        className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>প্রকাশ করুন</span>
                      </DropdownMenuItem>
                    )}
                    {exam.status === "LIVE" && (
                      <DropdownMenuItem
                        disabled={isMutating}
                        onClick={() => onEnd(exam.id)}
                        className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                      >
                        <StopCircle className="h-3.5 w-3.5" />
                        <span className="md:hidden">পরীক্ষা শেষ করুন</span>
                        <span className="hidden md:inline">সমাপ্ত করুন</span>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem
                      variant="destructive"
                      disabled={isMutating}
                      onClick={() => onDelete(exam.id)}
                      className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                    >
                      <Trash className="h-3.5 w-3.5" />
                      <span className="md:hidden">ডিলিট</span>
                      <span className="hidden md:inline">মুছে ফেলুন</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {/* Badges Row: Class, Marks, Duration, Attempts, Passcode */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <Badge
                  variant="outline"
                  className="rounded-lg px-2.5 py-0.5 border border-indigo-200 dark:border-indigo-800/40 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-semibold font-headline"
                >
                  <BookOpen className="w-3 h-3 mr-1" />
                  {exam.className || "সাধারণ"}
                </Badge>

                <Badge
                  variant="outline"
                  className="rounded-lg px-2 py-0.5 border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.03] text-muted-foreground text-xs font-medium font-body"
                >
                  পূর্ণমান: {toBengaliDigits(exam.totalMarks)}
                </Badge>

                <Badge
                  variant="outline"
                  className="rounded-lg px-2 py-0.5 border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.03] text-muted-foreground text-xs font-medium font-body"
                >
                  {formatDurationBn(exam.durationMinutes)}
                </Badge>

                <Badge
                  variant="outline"
                  className="rounded-lg px-2 py-0.5 border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.03] text-muted-foreground text-xs font-medium font-body gap-1"
                >
                  <Users className="w-3 h-3" />
                  {toBengaliDigits(exam._count.attempts)} জন
                </Badge>

                {exam.passcode && (
                  <Badge
                    variant="outline"
                    className="rounded-lg px-2 py-0.5 border border-amber-200 dark:border-amber-800/40 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-xs font-semibold font-headline gap-1"
                  >
                    <Lock className="w-3 h-3" />
                    প্রবেশ কোড
                  </Badge>
                )}
              </div>

              {/* Status and Created Date Row */}
              <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-100 dark:border-white/[0.04]">
                {getOnlineExamStatusBadge(exam.status)}

                {exam.createdAt && (
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground font-body">
                    <Clock className="h-3 w-3 shrink-0" />
                    <span>
                      {new Date(exam.createdAt).toLocaleDateString("bn-BD", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Footer Actions */}
            <div className="px-5 py-3 bg-slate-50/60 dark:bg-white/[0.02] border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between gap-2 text-xs font-body">
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => onCopyLink(exam.examCode, exam.passcode)}
                  className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-slate-200/60 dark:hover:bg-white/10 cursor-pointer"
                  title="পরীক্ষার লিংক কপি করুন"
                >
                  <Copy className="w-3.5 h-3.5" />
                </Button>

                {isEditable && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    asChild
                    className="h-8 w-8 rounded-lg text-muted-foreground hover:text-indigo-600 dark:hover:text-primary hover:bg-slate-200/60 dark:hover:bg-white/10 cursor-pointer"
                    title="প্রশ্ন বাছাই করুন"
                  >
                    <Link href={`/online-exam/picker/${exam.id}`}>
                      <ListChecks className="w-3.5 h-3.5" />
                    </Link>
                  </Button>
                )}

                {exam.status === "DRAFT" && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isMutating}
                    onClick={() => onPublish(exam.id)}
                    className="h-8 px-2.5 rounded-lg border-emerald-200 dark:border-emerald-800/40 bg-emerald-50/80 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-xs font-bold font-headline gap-1.5 cursor-pointer transition-colors shadow-2xs"
                    title="পরীক্ষাটি প্রকাশ করুন"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>প্রকাশ</span>
                  </Button>
                )}
              </div>

              <Button
                size="sm"
                asChild
                className="h-8 px-3.5 rounded-lg bg-primary hover:bg-primary/95 text-primary-foreground font-bold font-headline text-xs gap-1.5 cursor-pointer shadow-xs transition-all active:scale-98"
              >
                <Link href={`/online-exam/${exam.id}`}>
                  <Eye className="w-3.5 h-3.5" />
                  <span>বিস্তারিত দেখুন</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </Button>
            </div>
          </article>
        )
      })}
    </div>
  )
}
