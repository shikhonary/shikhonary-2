"use client"

import Link from "next/link"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import { Copy, Eye, Lock, Play, StopCircle, Trash2, Users } from "lucide-react"
import type { OnlineExamItem } from "./online-exam-data-table"

interface OnlineExamMobileListProps {
  items: OnlineExamItem[]
  onCopyLink: (examCode: string, passcode?: string | null) => void
  onPublish: (id: string) => void
  onEnd: (id: string) => void
  onDelete: (id: string) => void
  isMutating?: boolean
}

export function OnlineExamMobileList({
  items,
  onCopyLink,
  onPublish,
  onEnd,
  onDelete,
  isMutating = false,
}: OnlineExamMobileListProps) {
  return (
    <div className="space-y-3">
      {items.map((exam) => (
        <div
          key={exam.id}
          className="bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.06] p-4 space-y-3 shadow-2xs"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-bold text-sm text-foreground font-headline truncate">
                {exam.title}
              </h3>
              <div className="flex flex-wrap items-center gap-1.5 mt-1 text-xs text-muted-foreground">
                <span className="font-mono bg-muted px-1.5 py-0.5 rounded">
                  {exam.examCode}
                </span>
                {exam.className && <span>• {exam.className}</span>}
                <span>• {exam._count.questions} প্রশ্ন</span>
                <span>• {exam.totalMarks} নম্বর</span>
              </div>
            </div>
            <Badge variant="outline" className="shrink-0 text-[11px]">
              {exam.status}
            </Badge>
          </div>

          <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t border-slate-100 dark:border-white/[0.06]">
            <span className="flex items-center gap-1">
              <Users className="w-3.5 h-3.5" />
              {exam._count.attempts} জন অংশগ্রহণ
            </span>
            {exam.passcode && (
              <span className="flex items-center gap-1">
                <Lock className="w-3 h-3" /> পাসকোড সুরক্ষিত
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button
              size="sm"
              variant="outline"
              className="h-8 rounded-xl text-xs flex-1"
              onClick={() => onCopyLink(exam.examCode, exam.passcode)}
            >
              <Copy className="w-3.5 h-3.5 mr-1" />
              লিংক কপি
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-8 rounded-xl text-xs flex-1"
              asChild
            >
              <Link href={`/online-exam/${exam.id}`}>
                <Eye className="w-3.5 h-3.5 mr-1" />
                মনিটর
              </Link>
            </Button>
            {exam.status === "DRAFT" && (
              <Button
                size="sm"
                className="h-8 rounded-xl text-xs"
                disabled={isMutating}
                onClick={() => onPublish(exam.id)}
              >
                <Play className="w-3.5 h-3.5" />
              </Button>
            )}
            {exam.status === "LIVE" && (
              <Button
                size="sm"
                variant="destructive"
                className="h-8 rounded-xl text-xs"
                disabled={isMutating}
                onClick={() => onEnd(exam.id)}
              >
                <StopCircle className="w-3.5 h-3.5" />
              </Button>
            )}
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 rounded-xl text-muted-foreground hover:text-destructive"
              disabled={isMutating}
              onClick={() => onDelete(exam.id)}
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>
      ))}
    </div>
  )
}
