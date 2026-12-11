"use client"

import * as React from "react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { DataTableFilterBar, type ActiveFilterChip } from "@/components/shared/data-table-filter-bar"
import { QUESTION_DIFFICULTY_OPTIONS } from "@workspace/utils"

interface OptionItem {
  id: string
  nameEn: string
  nameBn?: string
}

interface StoryQuestionFiltersProps {
  searchQuery: string
  onSearchChange: (value: string) => void
  selectedAcademicClassId: string
  onAcademicClassChange: (value: string) => void
  academicClasses?: OptionItem[]
  selectedSubjectId: string
  onSubjectChange: (value: string) => void
  subjects?: OptionItem[]
  selectedChapterId: string
  onChapterChange: (value: string) => void
  chapters?: OptionItem[]
  selectedDifficulty: string
  onDifficultyChange: (value: string) => void
  selectedIsActive: string
  onIsActiveChange: (value: string) => void
  selectedSort: string
  onSortChange: (value: string) => void
  onResetAll?: () => void
}

export function StoryQuestionFilters({
  searchQuery,
  onSearchChange,
  selectedAcademicClassId,
  onAcademicClassChange,
  academicClasses = [],
  selectedSubjectId,
  onSubjectChange,
  subjects = [],
  selectedChapterId,
  onChapterChange,
  chapters = [],
  selectedDifficulty,
  onDifficultyChange,
  selectedIsActive,
  onIsActiveChange,
  selectedSort,
  onSortChange,
  onResetAll,
}: StoryQuestionFiltersProps) {
  const getDifficultyLabel = (diff: string) => {
    switch (diff) {
      case "EASY":
        return "সহজ (Easy)"
      case "MEDIUM":
        return "মাঝারি (Medium)"
      case "HARD":
        return "কঠিন (Hard)"
      default:
        return diff
    }
  }

  const activeFilterChips: ActiveFilterChip[] = []

  if (selectedAcademicClassId && selectedAcademicClassId !== "All") {
    const cls = academicClasses.find((c) => c.id === selectedAcademicClassId)
    activeFilterChips.push({
      id: "class",
      label: `শ্রেণি: ${cls ? cls.nameBn || cls.nameEn : selectedAcademicClassId}`,
      onRemove: () => {
        onAcademicClassChange("All")
        onSubjectChange("All")
        onChapterChange("All")
      },
    })
  }

  if (selectedSubjectId && selectedSubjectId !== "All") {
    const subj = subjects.find((s) => s.id === selectedSubjectId)
    activeFilterChips.push({
      id: "subject",
      label: `বিষয়: ${subj ? subj.nameBn || subj.nameEn : selectedSubjectId}`,
      onRemove: () => {
        onSubjectChange("All")
        onChapterChange("All")
      },
    })
  }

  if (selectedChapterId && selectedChapterId !== "All") {
    const chap = chapters.find((ch) => ch.id === selectedChapterId)
    activeFilterChips.push({
      id: "chapter",
      label: `অধ্যায়: ${chap ? chap.nameBn || chap.nameEn : selectedChapterId}`,
      onRemove: () => onChapterChange("All"),
    })
  }

  if (selectedDifficulty && selectedDifficulty !== "All") {
    activeFilterChips.push({
      id: "difficulty",
      label: `কঠিনতা: ${getDifficultyLabel(selectedDifficulty)}`,
      onRemove: () => onDifficultyChange("All"),
    })
  }

  if (selectedIsActive && selectedIsActive !== "All") {
    activeFilterChips.push({
      id: "isActive",
      label: `স্ট্যাটাস: ${selectedIsActive === "ACTIVE" ? "অ্যাক্টিভ" : "ইনঅ্যাক্টিভ"}`,
      onRemove: () => onIsActiveChange("All"),
    })
  }

  const handleReset = () => {
    onSearchChange("")
    onAcademicClassChange("All")
    onSubjectChange("All")
    onChapterChange("All")
    onDifficultyChange("All")
    onIsActiveChange("All")
    onSortChange("All")
    onResetAll?.()
  }

  return (
    <DataTableFilterBar
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      searchPlaceholder="গল্পের প্রশ্ন, উত্তর বা রেফারেন্স দিয়ে খুঁজুন..."
      activeFilters={activeFilterChips}
      onResetAll={handleReset}
      filterButtonLabel="ফিল্টার"
      filtersHeading="গল্পের প্রশ্ন ফিল্টারসমূহ"
      activeFiltersLabel="অ্যাক্টিভ ফিল্টারসমূহ:"
      resetLabel="রিসেট"
      resetAllLabel="সব রিসেট"
      applyFiltersLabel="ফিল্টার প্রয়োগ করুন"
      refineDisplayLabel="শ্রেণি, বিষয় বা অধ্যায় অনুযায়ী খুঁজুন"
    >
      <div className="min-w-[130px]">
        <Select
          value={selectedAcademicClassId}
          onValueChange={(val) => {
            onAcademicClassChange(val ?? "All")
            onSubjectChange("All")
            onChapterChange("All")
          }}
        >
          <SelectTrigger className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-card text-foreground py-2 px-3 text-xs font-medium h-10 cursor-pointer">
            <SelectValue placeholder="সকল শ্রেণি" />
          </SelectTrigger>
          <SelectContent className="bg-popover border border-slate-200 dark:border-white/[0.08] shadow-lg rounded-xl max-h-60 font-body">
            <SelectItem value="All">সকল শ্রেণি</SelectItem>
            {academicClasses.map((cls) => (
              <SelectItem key={cls.id} value={cls.id}>
                {cls.nameBn || cls.nameEn}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="min-w-[140px]">
        <Select
          value={selectedSubjectId}
          onValueChange={(val) => {
            onSubjectChange(val ?? "All")
            onChapterChange("All")
          }}
        >
          <SelectTrigger className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-card text-foreground py-2 px-3 text-xs font-medium h-10 cursor-pointer">
            <SelectValue placeholder="সকল বিষয়" />
          </SelectTrigger>
          <SelectContent className="bg-popover border border-slate-200 dark:border-white/[0.08] shadow-lg rounded-xl max-h-60 font-body">
            <SelectItem value="All">সকল বিষয়</SelectItem>
            {subjects.map((subj) => (
              <SelectItem key={subj.id} value={subj.id}>
                {subj.nameBn || subj.nameEn}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="min-w-[140px]">
        <Select
          disabled={!selectedSubjectId || selectedSubjectId === "All"}
          value={selectedChapterId}
          onValueChange={(val) => onChapterChange(val ?? "All")}
        >
          <SelectTrigger className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-card text-foreground py-2 px-3 text-xs font-medium h-10 cursor-pointer disabled:opacity-50">
            <SelectValue placeholder="সকল অধ্যায়" />
          </SelectTrigger>
          <SelectContent className="bg-popover border border-slate-200 dark:border-white/[0.08] shadow-lg rounded-xl max-h-60 font-body">
            <SelectItem value="All">সকল অধ্যায়</SelectItem>
            {chapters.map((ch) => (
              <SelectItem key={ch.id} value={ch.id}>
                {ch.nameBn || ch.nameEn}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="min-w-[130px]">
        <Select
          value={selectedDifficulty}
          onValueChange={(val) => onDifficultyChange(val ?? "All")}
        >
          <SelectTrigger className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-card text-foreground py-2 px-3 text-xs font-medium h-10 cursor-pointer">
            <SelectValue placeholder="সকল কঠিনতা" />
          </SelectTrigger>
          <SelectContent className="bg-popover border border-slate-200 dark:border-white/[0.08] shadow-lg rounded-xl max-h-60 font-body">
            <SelectItem value="All">সকল কঠিনতা</SelectItem>
            {QUESTION_DIFFICULTY_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {getDifficultyLabel(opt.value)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="min-w-[130px]">
        <Select
          value={selectedSort}
          onValueChange={(val) => onSortChange(val ?? "All")}
        >
          <SelectTrigger className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-card text-foreground py-2 px-3 text-xs font-medium h-10 cursor-pointer">
            <SelectValue placeholder="ডিফল্ট ক্রম" />
          </SelectTrigger>
          <SelectContent className="bg-popover border border-slate-200 dark:border-white/[0.08] shadow-lg rounded-xl max-h-60 font-body">
            <SelectItem value="All">ডিফল্ট ক্রম</SelectItem>
            <SelectItem value="newest">নতুন যুক্ত</SelectItem>
            <SelectItem value="oldest">পুরাতন যুক্ত</SelectItem>
            <SelectItem value="question_asc">প্রশ্ন (A থেকে Z)</SelectItem>
            <SelectItem value="question_desc">প্রশ্ন (Z থেকে A)</SelectItem>
            <SelectItem value="popularity">জনপ্রিয়তা অনুযায়ী</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </DataTableFilterBar>
  )
}
