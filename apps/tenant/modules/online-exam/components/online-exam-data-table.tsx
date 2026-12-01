"use client"

import React from "react"
import Link from "next/link"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  AlertTriangle,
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
import {
  OnlineExamCardGrid,
  getOnlineExamStatusBadge,
} from "./online-exam-card-grid"
import type { OnlineExamViewMode } from "./online-exam-filter-bar"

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

export interface OnlineExamItem {
  id: string
  title: string
  examCode: string
  passcode: string | null
  className: string | null
  status: string
  durationMinutes: number
  totalMarks: number
  requireFullscreen: boolean
  maxTabSwitches: number
  shuffleQuestions: boolean
  negativeMarking: boolean
  negativeMarkPerWrong: number
  createdAt?: string | Date
  _count: {
    questions: number
    attempts: number
  }
}

interface OnlineExamDataTableProps {
  items: OnlineExamItem[]
  isLoading?: boolean
  isError?: boolean
  viewMode: OnlineExamViewMode
  onCopyLink: (examCode: string, passcode?: string | null) => void
  onPublish: (id: string) => void
  onEnd: (id: string) => void
  onDelete: (id: string) => void
  isMutating?: boolean
}

export function OnlineExamDataTable({
  items,
  isLoading = false,
  isError = false,
  viewMode = "table",
  onCopyLink,
  onPublish,
  onEnd,
  onDelete,
  isMutating = false,
}: OnlineExamDataTableProps) {
  // Grid view mode on desktop
  if (viewMode === "grid") {
    if (isLoading) {
      return (
        <OnlineExamCardGrid
          items={[]}
          isLoading={true}
          onCopyLink={onCopyLink}
          onPublish={onPublish}
          onEnd={onEnd}
          onDelete={onDelete}
          isMutating={isMutating}
        />
      )
    }

    if (isError) {
      return (
        <div className="p-12 text-center text-red-500 font-headline bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.06] shadow-xs">
          <AlertTriangle className="h-10 w-10 mx-auto text-red-400 mb-3" />
          <p className="text-base font-bold">অনলাইন পরীক্ষা তালিকা লোড করা যায়নি।</p>
          <p className="text-xs text-muted-foreground mt-1">
            অনুগ্রহ করে পুনরায় পেজটি হালনাগাদ করুন বা পরে চেষ্টা করুন।
          </p>
        </div>
      )
    }

    return (
      <OnlineExamCardGrid
        items={items}
        isLoading={false}
        onCopyLink={onCopyLink}
        onPublish={onPublish}
        onEnd={onEnd}
        onDelete={onDelete}
        isMutating={isMutating}
      />
    )
  }

  if (isLoading) {
    return (
      <>
        {/* Mobile View Skeleton */}
        <div className="md:hidden">
          <OnlineExamCardGrid
            items={[]}
            isLoading={true}
            onCopyLink={onCopyLink}
            onPublish={onPublish}
            onEnd={onEnd}
            onDelete={onDelete}
            isMutating={isMutating}
          />
        </div>

        {/* Desktop View Skeleton */}
        <div className="hidden md:block overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card shadow-xs">
          <div className="bg-slate-50/70 dark:bg-card/70 border-b border-slate-200/80 dark:border-white/[0.06] px-6 py-3.5 flex items-center justify-between">
            <div className="h-4 w-32 bg-slate-200/80 dark:bg-white/10 rounded animate-pulse" />
            <div className="h-4 w-20 bg-slate-200/60 dark:bg-white/[0.06] rounded animate-pulse" />
          </div>
          <div className="divide-y divide-slate-100 dark:divide-white/[0.04] p-2">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="flex items-center justify-between gap-6 px-4 py-4 animate-pulse"
              >
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-primary/10 border border-indigo-100 dark:border-primary/20 shrink-0" />
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="h-4 w-48 bg-slate-200/80 dark:bg-white/10 rounded" />
                    <div className="h-3 w-32 bg-slate-100 dark:bg-white/[0.06] rounded" />
                  </div>
                </div>
                <div className="h-6 w-20 bg-indigo-50 dark:bg-indigo-950/40 rounded-lg border border-indigo-100 dark:border-indigo-800/30 shrink-0" />
                <div className="h-4 w-28 bg-slate-100 dark:bg-white/[0.06] rounded shrink-0 hidden lg:block" />
                <div className="h-6 w-20 bg-slate-100 dark:bg-white/[0.06] rounded-full shrink-0" />
                <div className="h-4 w-24 bg-slate-100 dark:bg-white/[0.06] rounded shrink-0 hidden xl:block" />
                <div className="flex items-center gap-2 shrink-0">
                  <div className="h-8 w-24 bg-indigo-100/70 dark:bg-primary/20 rounded-xl" />
                  <div className="h-8 w-8 bg-slate-100 dark:bg-white/[0.06] rounded-xl" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </>
    )
  }

  if (isError) {
    return (
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card shadow-xs p-12 text-center text-red-500 font-headline">
        <AlertTriangle className="h-10 w-10 mx-auto text-red-400 mb-3" />
        <p className="text-base font-bold">অনলাইন পরীক্ষা তালিকা লোড করা যায়নি।</p>
        <p className="text-xs text-muted-foreground mt-1">
          অনুগ্রহ করে পুনরায় পেজটি হালনাগাদ করুন বা পরে চেষ্টা করুন।
        </p>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card shadow-xs py-16 px-6 text-center">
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
    <>
      {/* Mobile View — Direct Card Grid matching QuestionPaperDataTable */}
      <div className="md:hidden">
        <OnlineExamCardGrid
          items={items}
          isLoading={false}
          onCopyLink={onCopyLink}
          onPublish={onPublish}
          onEnd={onEnd}
          onDelete={onDelete}
          isMutating={isMutating}
        />
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card shadow-xs">
        <Table className="w-full text-left">
          <TableHeader className="bg-slate-50/70 dark:bg-card/70 border-b border-slate-200/80 dark:border-white/[0.06]">
            <TableRow className="border-b border-slate-200/80 dark:border-white/[0.06] hover:bg-transparent">
              <TableHead className="px-6 py-3.5 font-bold text-xs text-slate-500 dark:text-muted-foreground font-headline">
                পরীক্ষার বিবরণ
              </TableHead>
              <TableHead className="px-6 py-3.5 font-bold text-xs text-slate-500 dark:text-muted-foreground font-headline">
                শ্রেণি
              </TableHead>
              <TableHead className="px-6 py-3.5 font-bold text-xs text-slate-500 dark:text-muted-foreground font-headline">
                পূর্ণমান / সময়
              </TableHead>
              <TableHead className="px-6 py-3.5 font-bold text-xs text-slate-500 dark:text-muted-foreground font-headline">
                অবস্থা
              </TableHead>
              <TableHead className="px-6 py-3.5 font-bold text-xs text-slate-500 dark:text-muted-foreground font-headline">
                অংশগ্রহণ ও তারিখ
              </TableHead>
              <TableHead className="px-6 py-3.5 text-right font-bold text-xs text-slate-500 dark:text-muted-foreground font-headline">
                অ্যাকশন
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-slate-100 dark:divide-white/[0.04]">
            {items.map((exam) => {
              const isEditable =
                exam.status !== "LIVE" &&
                exam.status !== "ENDED" &&
                exam.status !== "ARCHIVED"

              return (
                <TableRow
                  key={exam.id}
                  className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors border-b border-slate-100 dark:border-white/[0.04] group"
                >
                  <TableCell className="py-4 px-6">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-bold text-foreground font-headline">
                          {exam.title}
                        </p>
                        {exam.passcode && (
                          <Badge
                            variant="outline"
                            className="rounded-md px-1.5 py-0 border border-amber-200 dark:border-amber-800/40 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-[10px] font-semibold gap-1 font-headline"
                          >
                            <Lock className="w-2.5 h-2.5" />
                            প্রবেশ কোড
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground font-mono">
                        কোড: {exam.examCode} •{" "}
                        <span className="font-body">
                          {toBengaliDigits(exam._count.questions)}টি বহুনির্বাচনি
                        </span>
                      </p>
                    </div>
                  </TableCell>

                  <TableCell className="py-4 px-6">
                    <Badge
                      variant="outline"
                      className="rounded-lg px-2.5 py-0.5 border border-indigo-200 dark:border-indigo-800/40 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-semibold font-headline"
                    >
                      {exam.className || "সাধারণ"}
                    </Badge>
                  </TableCell>

                  <TableCell className="py-4 px-6 font-body">
                    <div className="flex flex-col">
                      <span className="text-xs text-foreground font-bold font-solaiman">
                        পূর্ণমান: {toBengaliDigits(exam.totalMarks)}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        সময়: {formatDurationBn(exam.durationMinutes)}
                      </span>
                    </div>
                  </TableCell>

                  <TableCell className="py-4 px-6">
                    {getOnlineExamStatusBadge(exam.status)}
                  </TableCell>

                  <TableCell className="py-4 px-6">
                    <div className="flex flex-col gap-0.5 text-xs">
                      <span className="font-semibold text-foreground inline-flex items-center gap-1 font-body">
                        <Users className="w-3.5 h-3.5 text-muted-foreground" />
                        {toBengaliDigits(exam._count.attempts)} জন অংশগ্রহণ
                      </span>
                      {exam.createdAt && (
                        <span className="text-[11px] text-muted-foreground font-body">
                          {new Date(exam.createdAt).toLocaleDateString("bn-BD", {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          })}
                        </span>
                      )}
                    </div>
                  </TableCell>

                  <TableCell className="py-4 px-6 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        asChild
                        className="rounded-xl h-8 gap-1.5 border-primary/30 text-primary hover:bg-primary/10 font-bold text-xs cursor-pointer font-headline"
                      >
                        <Link href={`/online-exam/${exam.id}`}>
                          <Eye className="h-3.5 w-3.5" />
                          <span>বিস্তারিত</span>
                        </Link>
                      </Button>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="rounded-lg p-1.5 text-muted-foreground hover:text-foreground hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer h-8 w-8"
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
                              <span>সমাপ্ত করুন</span>
                            </DropdownMenuItem>
                          )}

                          <DropdownMenuItem
                            variant="destructive"
                            disabled={isMutating}
                            onClick={() => onDelete(exam.id)}
                            className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                          >
                            <Trash className="h-3.5 w-3.5" />
                            <span>মুছে ফেলুন</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </>
  )
}
