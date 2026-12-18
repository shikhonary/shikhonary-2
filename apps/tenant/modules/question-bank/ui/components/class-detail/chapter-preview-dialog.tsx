"use client"

import React from "react"
import Link from "next/link"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Button } from "@workspace/ui/components/button"
import { BookOpen, ChevronRight, ArrowRight } from "lucide-react"
import { toBengaliDigits } from "@/modules/subscription-plan/utils"
import type { AcademicSubjectWithChapters } from "../../../types"

interface ChapterPreviewDialogProps {
  selectedSubject: AcademicSubjectWithChapters | null
  classId: string
  classNameBn?: string
  onClose: () => void
}

export const ChapterPreviewDialog: React.FC<ChapterPreviewDialogProps> = ({
  selectedSubject,
  classId,
  classNameBn,
  onClose,
}) => {
  if (!selectedSubject) return null

  return (
    <Dialog
      open={Boolean(selectedSubject)}
      onOpenChange={(open) => !open && onClose()}
    >
      <DialogContent className="w-[calc(100vw-1.25rem)] max-w-[calc(100vw-1.25rem)] sm:max-w-xl max-h-[88dvh] flex flex-col bg-card border border-border/70 text-foreground p-0 gap-0 rounded-2xl overflow-hidden">
        <DialogHeader className="px-4 py-3.5 sm:px-6 sm:py-5 border-b border-border/60 bg-muted/20 text-left shrink-0">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
              <BookOpen className="size-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <DialogTitle className="text-base sm:text-lg font-bold text-foreground tracking-normal">
                  {selectedSubject.nameBn}
                </DialogTitle>
                {selectedSubject.code && (
                  <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-muted text-muted-foreground">
                    {selectedSubject.code}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5 truncate tabular-nums">
                {classNameBn ? `${classNameBn} • ` : ""}
                {toBengaliDigits(selectedSubject.chaptersCount)}টি অধ্যায় •{" "}
                {toBengaliDigits(selectedSubject.questionCount)}টি প্রশ্ন
              </p>
            </div>
          </div>
        </DialogHeader>

        {/* Flat Hairline Chapters List */}
        <div className="flex-1 min-h-0 overflow-y-auto">
          {selectedSubject.chapters.length === 0 ? (
            <div className="py-12 px-6 text-center text-xs text-muted-foreground">
              এই বিষয়ের কোনো অধ্যায় এখনও তালিকাভুক্ত করা হয়নি।
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {selectedSubject.chapters.map((ch, idx) => (
                <Link
                  key={ch.id}
                  href={`/question-bank/${classId}/${selectedSubject.id}?chapterId=${ch.id}`}
                  onClick={onClose}
                  className="px-5 sm:px-6 py-3 flex items-center justify-between gap-3 hover:bg-muted/25 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="size-7 rounded-lg bg-muted text-muted-foreground text-xs font-semibold tabular-nums flex items-center justify-center shrink-0">
                      {toBengaliDigits(idx + 1)}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {ch.nameBn}
                      </p>
                      {ch.nameEn && (
                        <p className="text-xs text-muted-foreground truncate">
                          {ch.nameEn}
                        </p>
                      )}
                    </div>
                  </div>

                  <ChevronRight className="size-4 text-muted-foreground shrink-0" />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="px-4 py-3 sm:px-6 sm:py-3.5 border-t border-border/60 bg-muted/15 flex items-center justify-between gap-3 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            className="h-9 px-3.5 rounded-xl text-xs font-semibold cursor-pointer"
          >
            বন্ধ করুন
          </Button>

          <Button
            asChild
            size="sm"
            className="h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            <Link
              href={`/question-bank/${classId}/${selectedSubject.id}`}
              onClick={onClose}
            >
              <span>সব প্রশ্ন দেখুন</span>
              <ArrowRight className="size-3.5 ml-1.5" />
            </Link>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
