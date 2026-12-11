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
} from "../services/use-substitution-tables"

interface SubstitutionTablesFiltersProps {
  searchQuery: string
  onSearchChange: (val: string) => void
  classId: string
  onClassChange: (val: string) => void
  subjectId: string
  onSubjectChange: (val: string) => void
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
  popularity: "সর্বাধিক জনপ্রিয়",
}

export function SubstitutionTablesFilters({
  searchQuery,
  onSearchChange,
  classId,
  onClassChange,
  subjectId,
  onSubjectChange,
  difficulty,
  onDifficultyChange,
  isActive,
  onIsActiveChange,
  sort,
  onSortChange,
  onReset,
}: SubstitutionTablesFiltersProps) {
  const { data: classesData } = useAcademicClassesForSelection()
  const { data: subjectsData } = useSubjectsForSelection(
    classId !== "All" ? { academicClassId: classId } : undefined
  )

  const classes = Array.isArray(classesData) ? classesData : []
  const subjects = Array.isArray(subjectsData) ? subjectsData : []

  const activeFilters: ActiveFilterChip[] = []

  if (classId !== "All") {
    const cls = classes.find((c: any) => c.id === classId)
    activeFilters.push({
      id: "classId",
      label: `শ্রেণি: ${cls?.nameBn || cls?.nameEn || classId}`,
      onRemove: () => {
        onClassChange("All")
        onSubjectChange("All")
      },
    })
  }

  if (subjectId !== "All") {
    const sub = subjects.find((s: any) => s.id === subjectId)
    activeFilters.push({
      id: "subjectId",
      label: `বিষয়: ${sub?.nameBn || sub?.nameEn || subjectId}`,
      onRemove: () => onSubjectChange("All"),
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
      searchPlaceholder="কলাম বা রেফারেন্স দিয়ে অনুসন্ধান করুন..."
      activeFilters={activeFilters}
      onResetAll={onReset}
      filterButtonLabel="ফিল্টার"
      filtersHeading="ফিল্টারসমূহ"
      activeFiltersLabel="সক্রিয় ফিল্টার:"
      resetLabel="রিসেট"
      resetAllLabel="সব রিসেট"
      applyFiltersLabel="প্রয়োগ করুন"
      refineDisplayLabel="প্রশ্নের তালিকা ফিল্টার করুন"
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
            <SelectItem value="popularity">সর্বাধিক জনপ্রিয়</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </DataTableFilterBar>
  )
}
