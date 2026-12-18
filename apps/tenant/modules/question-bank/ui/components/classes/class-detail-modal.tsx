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
import { GraduationCap, BookOpen, FileText, ChevronRight } from "lucide-react"
import { toBengaliDigits } from "@/modules/subscription-plan/utils"
import type { AcademicClassItem } from "../../../types"

interface ClassDetailModalProps {
  selectedClass: AcademicClassItem | null
  onClose: () => void
}

export const ClassDetailModal: React.FC<ClassDetailModalProps> = ({
  selectedClass,
  onClose,
}) => {
  if (!selectedClass) return null

  return (
    <Dialog
      open={Boolean(selectedClass)}
      onOpenChange={(open) => !open && onClose()}
    >
      <DialogContent className="w-[calc(100vw-1.25rem)] max-w-[calc(100vw-1.25rem)] sm:max-w-xl max-h-[88dvh] flex flex-col bg-card border border-border/70 text-foreground p-0 gap-0 rounded-2xl overflow-hidden">
        <DialogHeader className="px-4 py-3.5 sm:px-6 sm:py-5 border-b border-border/60 bg-muted/20 shrink-0">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
              <GraduationCap className="size-5" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-lg font-bold text-foreground tracking-normal">
                {selectedClass.nameBn}
              </DialogTitle>
              <p className="text-xs text-muted-foreground mt-0.5 tabular-nums">
                {selectedClass.nameEn} •{" "}
                {toBengaliDigits(selectedClass.subjectCount)}টি পাঠ্য বিষয়
              </p>
            </div>
          </div>
        </DialogHeader>

        {/* Flat Hairline Subjects List */}
        <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-border/50">
          {selectedClass.subjects.map((sub) => (
            <Link
              key={sub.id}
              href={`/question-bank/${selectedClass.id}/${sub.id}`}
              onClick={onClose}
              className="px-6 py-3 flex items-center justify-between gap-3 hover:bg-muted/25 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <BookOpen className="size-4 text-primary shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">
                    {sub.nameBn}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {sub.nameEn} {sub.code ? `(${sub.code})` : ""}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {sub.group && (
                  <span className="px-2 py-0.5 rounded-full text-xs bg-muted text-muted-foreground border border-border/60">
                    {sub.group}
                  </span>
                )}
                <ChevronRight className="size-4 text-muted-foreground" />
              </div>
            </Link>
          ))}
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
            <Link href="/question-papers/create">
              <FileText className="size-3.5 mr-1.5" />
              <span>এই শ্রেণির প্রশ্নপত্র তৈরি</span>
            </Link>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
