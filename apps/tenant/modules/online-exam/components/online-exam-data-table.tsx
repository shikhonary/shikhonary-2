"use client"

import Link from "next/link"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@workspace/ui/components/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  Copy,
  Eye,
  Globe,
  ListChecks,
  Lock,
  MoreVertical,
  Play,
  ShieldCheck,
  StopCircle,
  Trash,
  Users,
} from "lucide-react"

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
  viewMode: "table" | "grid"
  onCopyLink: (examCode: string, passcode?: string | null) => void
  onPublish: (id: string) => void
  onEnd: (id: string) => void
  onDelete: (id: string) => void
  isMutating?: boolean
}

function getStatusBadge(status: string) {
  if (status === "LIVE") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/40 font-headline">
        <CheckCircle className="h-3.5 w-3.5 shrink-0" />
        <span>লাইভ</span>
      </span>
    )
  }
  if (status === "SCHEDULED") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-400 dark:border-indigo-800/40 font-headline">
        <Clock className="h-3.5 w-3.5 shrink-0" />
        <span>শিডিউলড</span>
      </span>
    )
  }
  if (status === "ENDED") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 dark:bg-white/[0.06] dark:text-slate-300 dark:border-white/[0.08] font-headline">
        <StopCircle className="h-3.5 w-3.5 shrink-0" />
        <span>সমাপ্ত</span>
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800/40 font-headline">
      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
      <span>ড্রাফট</span>
    </span>
  )
}

export function OnlineExamDataTable({
  items,
  viewMode,
  onCopyLink,
  onPublish,
  onEnd,
  onDelete,
  isMutating = false,
}: OnlineExamDataTableProps) {
  if (viewMode === "grid") {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.map((exam) => (
          <div
            key={exam.id}
            className="bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.08] shadow-xs flex flex-col justify-between overflow-hidden hover:border-primary/30 transition-colors"
          >
            <div className="p-6 pb-4 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-primary/10 border border-indigo-100 dark:border-primary/20 flex items-center justify-center text-indigo-600 dark:text-primary shrink-0 mt-0.5">
                    <Globe className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-bold text-foreground font-headline truncate">
                      {exam.title}
                    </h3>
                    <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
                      <span className="font-mono bg-muted px-1.5 py-0.5 rounded">
                        {exam.examCode}
                      </span>
                      {exam.passcode && (
                        <span className="inline-flex items-center gap-1">
                          <Lock className="w-3 h-3" /> পাসকোড
                        </span>
                      )}
                    </div>
                  </div>
                </div>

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
                    className="bg-popover border border-slate-200 dark:border-white/[0.08] shadow-lg rounded-xl p-1.5 min-w-[160px] font-headline"
                  >
                    <DropdownMenuItem
                      onClick={() => onCopyLink(exam.examCode, exam.passcode)}
                      className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>লিংক কপি করুন</span>
                    </DropdownMenuItem>
                    {exam.status === "DRAFT" && (
                      <DropdownMenuItem
                        disabled={isMutating}
                        onClick={() => onPublish(exam.id)}
                        className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-400"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>পাবলিশ করুন</span>
                      </DropdownMenuItem>
                    )}
                    {exam.status === "LIVE" && (
                      <DropdownMenuItem
                        disabled={isMutating}
                        onClick={() => onEnd(exam.id)}
                        className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-amber-700 dark:text-amber-400"
                      >
                        <StopCircle className="h-3.5 w-3.5" />
                        <span>পরীক্ষা শেষ করুন</span>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem
                      variant="destructive"
                      disabled={isMutating}
                      onClick={() => onDelete(exam.id)}
                      className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400"
                    >
                      <Trash className="h-3.5 w-3.5" />
                      <span>ডিলিট করুন</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {exam.className && (
                  <Badge
                    variant="outline"
                    className="rounded-lg px-2.5 py-0.5 border border-indigo-200 dark:border-indigo-800/40 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-semibold font-headline"
                  >
                    {exam.className}
                  </Badge>
                )}
                {getStatusBadge(exam.status)}
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground pt-1">
                <div>
                  পূর্ণমান:{" "}
                  <strong className="text-foreground">
                    {toBengaliDigits(exam.totalMarks)}
                  </strong>
                </div>
                <div>
                  সময়:{" "}
                  <strong className="text-foreground">
                    {formatDurationBn(exam.durationMinutes)}
                  </strong>
                </div>
                <div>
                  প্রশ্ন:{" "}
                  <strong className="text-foreground">
                    {toBengaliDigits(exam._count.questions)}টি
                  </strong>
                </div>
                <div>
                  অংশগ্রহণ:{" "}
                  <strong className="text-foreground">
                    {toBengaliDigits(exam._count.attempts)} জন
                  </strong>
                </div>
              </div>
            </div>

            <div className="px-6 py-3.5 bg-slate-50/70 dark:bg-white/[0.02] border-t border-slate-100 dark:border-white/[0.05] flex items-center justify-between gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onCopyLink(exam.examCode, exam.passcode)}
                className="rounded-xl h-8 text-xs font-semibold"
              >
                <Copy className="h-3.5 w-3.5 mr-1.5" />
                লিংক কপি
              </Button>
              <Button
                variant="outline"
                size="sm"
                asChild
                className="rounded-xl h-8 gap-1.5 border-primary/30 text-primary hover:bg-primary/10 font-bold text-xs font-headline"
              >
                <Link href={`/online-exam/${exam.id}`}>
                  <Eye className="h-3.5 w-3.5" />
                  <span>মনিটর ও ফলাফল</span>
                </Link>
              </Button>
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/[0.06] bg-card shadow-xs">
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
              অংশগ্রহণ ও নিরাপত্তা
            </TableHead>
            <TableHead className="px-6 py-3.5 font-bold text-xs text-slate-500 dark:text-muted-foreground font-headline">
              স্ট্যাটাস
            </TableHead>
            <TableHead className="px-6 py-3.5 text-right font-bold text-xs text-slate-500 dark:text-muted-foreground font-headline">
              অ্যাকশন
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="divide-y divide-slate-100 dark:divide-white/[0.04]">
          {items.map((exam) => (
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
                        className="rounded-md px-1.5 py-0 border border-amber-200 dark:border-amber-800/40 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-[10px] font-semibold gap-1"
                      >
                        <Lock className="w-2.5 h-2.5" />
                        পাসকোড
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground font-mono">
                    কোড: {exam.examCode} • {toBengaliDigits(exam._count.questions)}টি এমসিকিউ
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
                <div className="flex flex-col gap-0.5 text-xs">
                  <span className="font-medium text-foreground inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-muted-foreground" />
                    {toBengaliDigits(exam._count.attempts)} জন অংশগ্রহণ
                  </span>
                  <span className="text-[11px] text-muted-foreground inline-flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-emerald-500" />
                    {exam.requireFullscreen ? "ফুলস্ক্রিন" : "নরমাল"} •{" "}
                    {toBengaliDigits(exam.maxTabSwitches)} ট্যাব সীমা
                  </span>
                </div>
              </TableCell>

              <TableCell className="py-4 px-6">
                {getStatusBadge(exam.status)}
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
                      <span>মনিটর</span>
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

                      <DropdownMenuItem
                        asChild
                        className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-foreground hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                      >
                        <Link href={`/online-exam/picker/${exam.id}`}>
                          <ListChecks className="h-3.5 w-3.5" />
                          <span>প্রশ্ন বাছাই (Picker)</span>
                        </Link>
                      </DropdownMenuItem>

                      <DropdownMenuItem
                        asChild
                        className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-foreground hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                      >
                        <Link href={`/online-exam/${exam.id}`}>
                          <Eye className="h-3.5 w-3.5" />
                          <span>মনিটর ও ফলাফল</span>
                        </Link>
                      </DropdownMenuItem>

                      {exam.status === "DRAFT" && (
                        <DropdownMenuItem
                          disabled={isMutating}
                          onClick={() => onPublish(exam.id)}
                          className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                        >
                          <Play className="h-3.5 w-3.5" />
                          <span>পাবলিশ করুন</span>
                        </DropdownMenuItem>
                      )}

                      {exam.status === "LIVE" && (
                        <DropdownMenuItem
                          disabled={isMutating}
                          onClick={() => onEnd(exam.id)}
                          className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                        >
                          <StopCircle className="h-3.5 w-3.5" />
                          <span>পরীক্ষা শেষ করুন</span>
                        </DropdownMenuItem>
                      )}

                      <DropdownMenuItem
                        variant="destructive"
                        disabled={isMutating}
                        onClick={() => onDelete(exam.id)}
                        className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                      >
                        <Trash className="h-3.5 w-3.5" />
                        <span>ডিলিট করুন</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
