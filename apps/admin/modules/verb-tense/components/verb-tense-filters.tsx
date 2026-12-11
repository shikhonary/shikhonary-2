"use client"

import { DataTableFilterBar, type ActiveFilterChip } from "@/components/shared/data-table-filter-bar"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { QUESTION_DIFFICULTY_OPTIONS } from "@workspace/utils"
import {
  useAcademicClassesForSelection,
  useSubjectsForSelection,
  useChaptersForSelection,
} from "../services/use-verb-tense"

interface VerbTenseFiltersProps {
  searchQuery: string
  onSearchChange: (val: string) => void
  classId: string
  onClassChange: (val: string) => void
  subjectId: string
  onSubjectChange: (val: string) => void
  chapterId: string
  onChapterChange: (val: string) => void
  difficulty: string
  onDifficultyChange: (val: string) => void
  isActive: string
  onIsActiveChange: (val: string) => void
  sort: string
  onSortChange: (val: string) => void
  onReset: () => void
}

const difficultyLabels: Record<string, string> = {
  EASY: "সহজ (Easy)",
  MEDIUM: "মাঝারি (Medium)",
  HARD: "কঠিন (Hard)",
}

const sortLabels: Record<string, string> = {
  newest: "নতুন থেকে পুরাতন",
  oldest: "পুরাতন থেকে নতুন",
  verb_asc: "ক্রিয়া (A-Z)",
  verb_desc: "ক্রিয়া (Z-A)",
  popularity: "সর্বাধিক জনপ্রিয়",
}

export function VerbTenseFilters({
  searchQuery,
  onSearchChange,
  classId,
  onClassChange,
  subjectId,
  onSubjectChange,
  chapterId,
  onChapterChange,
  difficulty,
  onDifficultyChange,
  isActive,
  onIsActiveChange,
  sort,
  onSortChange,
  onReset,
}: VerbTenseFiltersProps) {
  const { data: classesData } = useAcademicClassesForSelection()
  const { data: subjectsData } = useSubjectsForSelection(
    classId !== "All" ? { academicClassId: classId } : undefined
  )
  const { data: chaptersData } = useChaptersForSelection(
    subjectId !== "All" ? { subjectId } : undefined
  )

  const classes = Array.isArray(classesData) ? classesData : []
  const subjects = Array.isArray(subjectsData) ? subjectsData : []
  const chapters = Array.isArray(chaptersData) ? chaptersData : []

  const activeFilters: ActiveFilterChip[] = []

  if (classId !== "All") {
    const cls = classes.find((c: any) => c.id === classId)
    activeFilters.push({
      id: "classId",
      label: `শ্রেণি: ${cls?.nameBn || cls?.nameEn || classId}`,
      onRemove: () => {
        onClassChange("All")
        onSubjectChange("All")
        onChapterChange("All")
      },
    })
  }

  if (subjectId !== "All") {
    const sub = subjects.find((s: any) => s.id === subjectId)
    activeFilters.push({
      id: "subjectId",
      label: `বিষয়: ${sub?.nameBn || sub?.nameEn || subjectId}`,
      onRemove: () => {
        onSubjectChange("All")
        onChapterChange("All")
      },
    })
  }

  if (chapterId !== "All") {
    const chap = chapters.find((c: any) => c.id === chapterId)
    activeFilters.push({
      id: "chapterId",
      label: `অধ্যায়: ${chap?.nameBn || chap?.nameEn || chapterId}`,
      onRemove: () => onChapterChange("All"),
    })
  }

  if (difficulty !== "All") {
    activeFilters.push({
      id: "difficulty",
      label: `কঠিন্য: ${difficultyLabels[difficulty] || difficulty}`,
      onRemove: () => onDifficultyChange("All"),
    })
  }

  if (isActive !== "All") {
    activeFilters.push({
      id: "isActive",
      label: `স্ট্যাটাস: ${isActive === "ACTIVE" ? "অ্যাক্টিভ" : "ইনঅ্যাক্টিভ"}`,
      onRemove: () => onIsActiveChange("All"),
    })
  }

  if (sort !== "All") {
    activeFilters.push({
      id: "sort",
      label: `সাজানো: ${sortLabels[sort] || sort}`,
      onRemove: () => onSortChange("All"),
    })
  }

  return (
    <DataTableFilterBar
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      searchPlaceholder="ক্রিয়া, কাল বা রেফারেন্স দিয়ে অনুসন্ধান করুন..."
      activeFilters={activeFilters}
      onResetAll={onReset}
      filterButtonLabel="ফিল্টার"
      filtersHeading="ফিল্টারসমূহ"
      activeFiltersLabel="সক্রিয় ফিল্টার:"
      resetLabel="রিসেট"
      resetAllLabel="সব রিসেট"
      applyFiltersLabel="প্রয়োগ করুন"
      refineDisplayLabel="ক্রিয়ার কালের তালিকা ফিল্টার করুন"
    >
      <div className="min-w-[130px]">
        <Select value={classId} onValueChange={onClassChange}>
          <SelectTrigger className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-card text-foreground py-2 px-3 text-xs font-medium h-10 hover:bg-slate-50 dark:hover:bg-white/[0.04] transition-colors cursor-pointer">
            <SelectValue placeholder="সকল শ্রেণি" />
          </SelectTrigger>
          <SelectContent className="bg-popover border border-slate-200 dark:border-white/[0.08] shadow-lg rounded-xl max-h-60 font-body">
            <SelectItem value="All">সকল শ্রেণি</SelectItem>
            {classes.map((c: any) => (
              <SelectItem key={c.id} value={c.id}>
                {c.nameBn || c.nameEn}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="min-w-[130px]">
        <Select
          value={subjectId}
          onValueChange={onSubjectChange}
          disabled={!subjects.length}
        >
          <SelectTrigger className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-card text-foreground py-2 px-3 text-xs font-medium h-10 hover:bg-slate-50 dark:hover:bg-white/[0.04] transition-colors cursor-pointer">
            <SelectValue placeholder="সকল বিষয়" />
          </SelectTrigger>
          <SelectContent className="bg-popover border border-slate-200 dark:border-white/[0.08] shadow-lg rounded-xl max-h-60 font-body">
            <SelectItem value="All">সকল বিষয়</SelectItem>
            {subjects.map((s: any) => (
              <SelectItem key={s.id} value={s.id}>
                {s.nameBn || s.nameEn}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="min-w-[130px]">
        <Select
          value={chapterId}
          onValueChange={onChapterChange}
          disabled={!chapters.length}
        >
          <SelectTrigger className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-card text-foreground py-2 px-3 text-xs font-medium h-10 hover:bg-slate-50 dark:hover:bg-white/[0.04] transition-colors cursor-pointer">
            <SelectValue placeholder="সকল অধ্যায়" />
          </SelectTrigger>
          <SelectContent className="bg-popover border border-slate-200 dark:border-white/[0.08] shadow-lg rounded-xl max-h-60 font-body">
            <SelectItem value="All">সকল অধ্যায়</SelectItem>
            {chapters.map((c: any) => (
              <SelectItem key={c.id} value={c.id}>
                {c.nameBn || c.nameEn}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="min-w-[130px]">
        <Select value={difficulty} onValueChange={onDifficultyChange}>
          <SelectTrigger className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-card text-foreground py-2 px-3 text-xs font-medium h-10 hover:bg-slate-50 dark:hover:bg-white/[0.04] transition-colors cursor-pointer">
            <SelectValue placeholder="সকল কঠিন্য" />
          </SelectTrigger>
          <SelectContent className="bg-popover border border-slate-200 dark:border-white/[0.08] shadow-lg rounded-xl max-h-60 font-body">
            <SelectItem value="All">সকল কঠিন্য</SelectItem>
            {QUESTION_DIFFICULTY_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="min-w-[130px]">
        <Select value={isActive} onValueChange={onIsActiveChange}>
          <SelectTrigger className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-card text-foreground py-2 px-3 text-xs font-medium h-10 hover:bg-slate-50 dark:hover:bg-white/[0.04] transition-colors cursor-pointer">
            <SelectValue placeholder="সকল স্ট্যাটাস" />
          </SelectTrigger>
          <SelectContent className="bg-popover border border-slate-200 dark:border-white/[0.08] shadow-lg rounded-xl max-h-60 font-body">
            <SelectItem value="All">সকল স্ট্যাটাস</SelectItem>
            <SelectItem value="ACTIVE">অ্যাক্টিভ</SelectItem>
            <SelectItem value="INACTIVE">ইনঅ্যাক্টিভ</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="min-w-[130px]">
        <Select value={sort} onValueChange={onSortChange}>
          <SelectTrigger className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-card text-foreground py-2 px-3 text-xs font-medium h-10 hover:bg-slate-50 dark:hover:bg-white/[0.04] transition-colors cursor-pointer">
            <SelectValue placeholder="ডিফল্ট অর্ডার" />
          </SelectTrigger>
          <SelectContent className="bg-popover border border-slate-200 dark:border-white/[0.08] shadow-lg rounded-xl max-h-60 font-body">
            <SelectItem value="All">ডিফল্ট অর্ডার</SelectItem>
            <SelectItem value="newest">নতুন থেকে পুরাতন</SelectItem>
            <SelectItem value="oldest">পুরাতন থেকে নতুন</SelectItem>
            <SelectItem value="verb_asc">ক্রিয়া (A-Z)</SelectItem>
            <SelectItem value="verb_desc">ক্রিয়া (Z-A)</SelectItem>
            <SelectItem value="popularity">সর্বাধিক জনপ্রিয়</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </DataTableFilterBar>
  )
}
