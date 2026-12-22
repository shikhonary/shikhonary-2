"use client"

import React from "react"
import {
  BookOpen,
  Check,
  Gauge,
  GraduationCap,
  Layers,
  Library,
  RotateCcw,
} from "lucide-react"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import { Button } from "@workspace/ui/components/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

interface FilterOptionItem {
  id: string
  nameEn: string
  nameBn: string
}

interface MobileFilterSheetProps {
  isOpen: boolean
  onClose: () => void
  classId: string
  onClassChange: (val: string) => void
  subjectId: string
  onSubjectChange: (val: string) => void
  chapterId: string
  onChapterChange: (val: string) => void
  category: string
  onCategoryChange: (val: string) => void
  difficulty: string
  onDifficultyChange: (val: string) => void
  classes: FilterOptionItem[]
  subjects: FilterOptionItem[]
  chapters: FilterOptionItem[]
  categories: Array<{ code: string; nameEn: string; nameBn: string }>
  onReset: () => void
}

const DIFFICULTY_OPTIONS = [
  { key: "All", label: "সকল" },
  { key: "EASY", label: "সহজ" },
  { key: "MEDIUM", label: "মধ্যম" },
  { key: "HARD", label: "কঠিন" },
]

export const MobileFilterSheet: React.FC<MobileFilterSheetProps> = ({
  isOpen,
  onClose,
  classId,
  onClassChange,
  subjectId,
  onSubjectChange,
  chapterId,
  onChapterChange,
  category,
  onCategoryChange,
  difficulty,
  onDifficultyChange,
  classes,
  subjects,
  chapters,
  categories,
  onReset,
}) => {
  const activeCount =
    (classId !== "All" ? 1 : 0) +
    (subjectId !== "All" ? 1 : 0) +
    (chapterId !== "All" ? 1 : 0) +
    (difficulty !== "All" ? 1 : 0) +
    (category && category.toUpperCase() !== "ALL" ? 1 : 0)

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="bottom"
        className="rounded-t-2xl max-h-[80vh] flex flex-col p-0 border-t border-border bg-card text-foreground overflow-hidden z-[100]"
      >
        <div className="w-9 h-1 rounded-full bg-muted-foreground/30 mx-auto mt-2 shrink-0" />

        <SheetHeader className="px-3.5 py-2.5 border-b border-border/60 text-left shrink-0">
          <SheetTitle className="text-sm font-bold font-solaiman tracking-normal flex items-center justify-between pr-6">
            <span>ফিল্টার ও ক্রমবিন্যাস</span>
            {activeCount > 0 && (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                রিসেট
              </button>
            )}
          </SheetTitle>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3.5 font-solaiman">
          {/* Category Selector (Compact Wrap Chips) */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground inline-flex items-center gap-1.5 tracking-normal">
              <Layers className="h-3.5 w-3.5 text-primary" />
              প্রশ্ন ক্যাটাগরি
            </label>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => {
                const isSelected =
                  category.toUpperCase() === cat.code.toUpperCase()
                return (
                  <button
                    key={cat.code}
                    type="button"
                    onClick={() => onCategoryChange(cat.code)}
                    className={`h-9 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-foreground border-border/70"
                    }`}
                  >
                    {cat.nameBn || cat.nameEn}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Class Select */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground inline-flex items-center gap-1.5 tracking-normal">
              <GraduationCap className="h-3.5 w-3.5 text-primary" />
              শ্রেণি
            </label>
            <Select value={classId} onValueChange={onClassChange}>
              <SelectTrigger className="w-full h-9.5 rounded-xl bg-background border-border text-xs font-medium font-solaiman">
                <SelectValue placeholder="সকল শ্রেণি" />
              </SelectTrigger>
              <SelectContent className="max-h-56 rounded-xl border-border bg-popover font-solaiman">
                <SelectItem value="All">সকল শ্রেণি</SelectItem>
                {classes.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.nameBn || c.nameEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Subject Select */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground inline-flex items-center gap-1.5 tracking-normal">
              <Library className="h-3.5 w-3.5 text-primary" />
              বিষয়
            </label>
            <Select value={subjectId} onValueChange={onSubjectChange}>
              <SelectTrigger className="w-full h-9.5 rounded-xl bg-background border-border text-xs font-medium font-solaiman">
                <SelectValue placeholder="সকল বিষয়" />
              </SelectTrigger>
              <SelectContent className="max-h-56 rounded-xl border-border bg-popover font-solaiman">
                <SelectItem value="All">সকল বিষয়</SelectItem>
                {subjects.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.nameBn || s.nameEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Chapter Select */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground inline-flex items-center gap-1.5 tracking-normal">
              <BookOpen className="h-3.5 w-3.5 text-primary" />
              অধ্যায়
            </label>
            <Select
              value={chapterId}
              onValueChange={onChapterChange}
              disabled={!subjectId || subjectId === "All"}
            >
              <SelectTrigger className="w-full h-9.5 rounded-xl bg-background border-border text-xs font-medium font-solaiman disabled:opacity-50">
                <SelectValue placeholder="সকল অধ্যায়" />
              </SelectTrigger>
              <SelectContent className="max-h-56 rounded-xl border-border bg-popover font-solaiman">
                <SelectItem value="All">সকল অধ্যায়</SelectItem>
                {chapters.map((ch) => (
                  <SelectItem key={ch.id} value={ch.id}>
                    {ch.nameBn || ch.nameEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Difficulty Selection (Compact Wrap Chips) */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground inline-flex items-center gap-1.5 tracking-normal">
              <Gauge className="h-3.5 w-3.5 text-primary" />
              কাঠিন্যতা
            </label>
            <div className="flex flex-wrap gap-1.5">
              {DIFFICULTY_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => onDifficultyChange(opt.key)}
                  className={`h-9 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    difficulty === opt.key
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background text-foreground border-border/70"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="px-3.5 py-2.5 border-t border-border/60 bg-background/95 flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={onReset}
            disabled={activeCount === 0}
            className="h-9.5 px-3.5 rounded-xl text-xs font-bold font-solaiman cursor-pointer"
          >
            রিসেট
          </Button>
          <Button
            type="button"
            onClick={onClose}
            className="flex-1 h-9.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold font-solaiman inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Check className="h-3.5 w-3.5" />
            ফলাফল দেখুন
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
