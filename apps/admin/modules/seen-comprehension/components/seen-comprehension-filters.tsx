"use client"

import { DataTableFilterBar, type ActiveFilterChip } from "@/components/shared/data-table-filter-bar"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { QUESTION_DIFFICULTY_OPTIONS, SEEN_COMPREHENSION_TYPES } from "@workspace/utils"
import {
  useAcademicClassesForSelection,
  useSubjectsForSelection,
  useChaptersForSelection,
  useSeenComprehensionBoardYears,
} from "../services/use-seen-comprehension"

interface SeenComprehensionFiltersProps {
  searchQuery: string
  onSearchChange: (val: string) => void
  classId: string
  onClassChange: (val: string) => void
  subjectId: string
  onSubjectChange: (val: string) => void
  chapterId: string
  onChapterChange: (val: string) => void
  comprehensionType: string
  onComprehensionTypeChange: (val: string) => void
  board: string
  onBoardChange: (val: string) => void
  difficulty: string
  onDifficultyChange: (val: string) => void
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
  title_asc: "শিরোনাম (A-Z)",
  title_desc: "শিরোনাম (Z-A)",
}

export function SeenComprehensionFilters({
  searchQuery,
  onSearchChange,
  classId,
  onClassChange,
  subjectId,
  onSubjectChange,
  chapterId,
  onChapterChange,
  comprehensionType,
  onComprehensionTypeChange,
  board,
  onBoardChange,
  difficulty,
  onDifficultyChange,
  sort,
  onSortChange,
  onReset,
}: SeenComprehensionFiltersProps) {
  const { data: classesData } = useAcademicClassesForSelection()
  const { data: subjectsData } = useSubjectsForSelection(
    classId !== "All" ? { academicClassId: classId } : undefined
  )
  const { data: chaptersData } = useChaptersForSelection(
    subjectId !== "All" ? { subjectId } : undefined
  )
  const { data: boardYearsData } = useSeenComprehensionBoardYears({
    subjectId: subjectId !== "All" ? subjectId : "",
    chapterId: chapterId !== "All" ? chapterId : undefined,
    comprehensionType: comprehensionType !== "All" ? comprehensionType : undefined,
  })

  const classes = Array.isArray(classesData) ? classesData : []
  const subjects = Array.isArray(subjectsData) ? subjectsData : []
  const chapters = Array.isArray(chaptersData) ? chaptersData : []
  const boardYears = Array.isArray(boardYearsData) ? boardYearsData : []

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
        onBoardChange("All")
      },
    })
  }

  if (subjectId !== "All") {
    const sub = subjects.find((s: any) => s.id === subjectId)
    activeFilters.push({
      id: "subjectId",
      label: `বিষয়: ${sub?.nameBn || sub?.nameEn || subjectId}`,
      onRemove: () => {
        onSubjectChange("All")
        onChapterChange("All")
        onBoardChange("All")
      },
    })
  }

  if (chapterId !== "All") {
    const ch = chapters.find((c: any) => c.id === chapterId)
    activeFilters.push({
      id: "chapterId",
      label: `অধ্যায়: ${ch?.nameBn || ch?.nameEn || chapterId}`,
      onRemove: () => {
        onChapterChange("All")
        onBoardChange("All")
      },
    })
  }

  if (comprehensionType !== "All") {
    activeFilters.push({
      id: "comprehensionType",
      label: `ধরন: ${comprehensionType === SEEN_COMPREHENSION_TYPES.SEEN_COMPREHENSION_2 ? "Seen 2" : "Seen 1"}`,
      onRemove: () => onComprehensionTypeChange("All"),
    })
  }

  if (board !== "All") {
    activeFilters.push({
      id: "board",
      label: `বোর্ড/সাল: ${board}`,
      onRemove: () => onBoardChange("All"),
    })
  }

  if (difficulty !== "All") {
    activeFilters.push({
      id: "difficulty",
      label: `কঠিন্য: ${difficultyLabels[difficulty] || difficulty}`,
      onRemove: () => onDifficultyChange("All"),
    })
  }

  if (sort !== "All") {
    activeFilters.push({
      id: "sort",
      label: `সাজান: ${sortLabels[sort] || sort}`,
      onRemove: () => onSortChange("All"),
    })
  }

  return (
    <DataTableFilterBar
      searchQuery={searchQuery}
      onSearchChange={onSearchChange}
      searchPlaceholder="প্যাসেজ, শিরোনাম বা রেফারেন্স দিয়ে খুঁজুন..."
      activeFilters={activeFilters}
      onResetAll={onReset}
      filterButtonLabel="ফিল্টার"
      filtersHeading="ফিল্টার করুন"
      activeFiltersLabel="সক্রিয় ফিল্টারসমূহ:"
      resetLabel="রিসেট করুন"
      resetAllLabel="সবগুলো রিসেট করুন"
      applyFiltersLabel="ফিল্টার প্রয়োগ করুন"
      refineDisplayLabel="প্যাসেজসমূহ ফিল্টার ও সাজান"
    >
      <div className="min-w-[130px]">
        <Select
          value={classId}
          onValueChange={(val) => {
            onClassChange(val)
            onSubjectChange("All")
            onChapterChange("All")
            onBoardChange("All")
          }}
        >
          <SelectTrigger className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-card text-foreground py-2 px-3 text-xs font-medium h-10 hover:bg-slate-50 dark:hover:bg-white/[0.04] transition-colors cursor-pointer">
            <SelectValue placeholder="শ্রেণি" />
          </SelectTrigger>
          <SelectContent className="bg-popover border border-slate-200 dark:border-white/[0.08] shadow-lg rounded-xl max-h-60 font-body">
            <SelectItem value="All">সকল শ্রেণি</SelectItem>
            {classes.map((cls: any) => (
              <SelectItem key={cls.id} value={cls.id}>
                {cls.nameBn || cls.nameEn}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="min-w-[130px]">
        <Select
          value={subjectId}
          disabled={classId === "All"}
          onValueChange={(val) => {
            onSubjectChange(val)
            onChapterChange("All")
            onBoardChange("All")
          }}
        >
          <SelectTrigger className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-card text-foreground py-2 px-3 text-xs font-medium h-10 hover:bg-slate-50 dark:hover:bg-white/[0.04] transition-colors cursor-pointer">
            <SelectValue placeholder="বিষয়" />
          </SelectTrigger>
          <SelectContent className="bg-popover border border-slate-200 dark:border-white/[0.08] shadow-lg rounded-xl max-h-60 font-body">
            <SelectItem value="All">সকল বিষয়</SelectItem>
            {subjects.map((sub: any) => (
              <SelectItem key={sub.id} value={sub.id}>
                {sub.nameBn || sub.nameEn}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="min-w-[130px]">
        <Select
          value={chapterId}
          disabled={subjectId === "All"}
          onValueChange={(val) => {
            onChapterChange(val)
            onBoardChange("All")
          }}
        >
          <SelectTrigger className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-card text-foreground py-2 px-3 text-xs font-medium h-10 hover:bg-slate-50 dark:hover:bg-white/[0.04] transition-colors cursor-pointer">
            <SelectValue placeholder="অধ্যায়" />
          </SelectTrigger>
          <SelectContent className="bg-popover border border-slate-200 dark:border-white/[0.08] shadow-lg rounded-xl max-h-60 font-body">
            <SelectItem value="All">সকল অধ্যায়</SelectItem>
            {chapters.map((ch: any) => (
              <SelectItem key={ch.id} value={ch.id}>
                {ch.nameBn || ch.nameEn}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="min-w-[130px]">
        <Select value={comprehensionType} onValueChange={onComprehensionTypeChange}>
          <SelectTrigger className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-card text-foreground py-2 px-3 text-xs font-medium h-10 hover:bg-slate-50 dark:hover:bg-white/[0.04] transition-colors cursor-pointer">
            <SelectValue placeholder="ধরন" />
          </SelectTrigger>
          <SelectContent className="bg-popover border border-slate-200 dark:border-white/[0.08] shadow-lg rounded-xl max-h-60 font-body">
            <SelectItem value="All">সকল ধরন</SelectItem>
            <SelectItem value={SEEN_COMPREHENSION_TYPES.SEEN_COMPREHENSION_1}>
              Seen 1 (MCQ/SA)
            </SelectItem>
            <SelectItem value={SEEN_COMPREHENSION_TYPES.SEEN_COMPREHENSION_2}>
              Seen 2 (Cloze/Flow)
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="min-w-[130px]">
        <Select value={board} disabled={subjectId === "All"} onValueChange={onBoardChange}>
          <SelectTrigger className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-card text-foreground py-2 px-3 text-xs font-medium h-10 hover:bg-slate-50 dark:hover:bg-white/[0.04] transition-colors cursor-pointer">
            <SelectValue placeholder="বোর্ড / সাল" />
          </SelectTrigger>
          <SelectContent className="bg-popover border border-slate-200 dark:border-white/[0.08] shadow-lg rounded-xl max-h-60 font-body">
            <SelectItem value="All">সকল বোর্ড/সাল</SelectItem>
            {boardYears.map((by: any) => {
              const val = typeof by === "string" ? by : by.value || `${by.source}-${by.year}`
              const label = typeof by === "string" ? by : by.label || val
              return (
                <SelectItem key={val} value={val}>
                  {label}
                </SelectItem>
              )
            })}
          </SelectContent>
        </Select>
      </div>

      <div className="min-w-[130px]">
        <Select value={difficulty} onValueChange={onDifficultyChange}>
          <SelectTrigger className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-card text-foreground py-2 px-3 text-xs font-medium h-10 hover:bg-slate-50 dark:hover:bg-white/[0.04] transition-colors cursor-pointer">
            <SelectValue placeholder="কঠিন্য" />
          </SelectTrigger>
          <SelectContent className="bg-popover border border-slate-200 dark:border-white/[0.08] shadow-lg rounded-xl max-h-60 font-body">
            <SelectItem value="All">সকল কঠিন্য</SelectItem>
            {QUESTION_DIFFICULTY_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {difficultyLabels[opt.value] || opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="min-w-[130px]">
        <Select value={sort} onValueChange={onSortChange}>
          <SelectTrigger className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-card text-foreground py-2 px-3 text-xs font-medium h-10 hover:bg-slate-50 dark:hover:bg-white/[0.04] transition-colors cursor-pointer">
            <SelectValue placeholder="সাজান" />
          </SelectTrigger>
          <SelectContent className="bg-popover border border-slate-200 dark:border-white/[0.08] shadow-lg rounded-xl max-h-60 font-body">
            <SelectItem value="All">ডিফল্ট (নতুন আগে)</SelectItem>
            <SelectItem value="newest">নতুন থেকে পুরাতন</SelectItem>
            <SelectItem value="oldest">পুরাতন থেকে নতুন</SelectItem>
            <SelectItem value="title_asc">শিরোনাম (A-Z)</SelectItem>
            <SelectItem value="title_desc">শিরোনাম (Z-A)</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </DataTableFilterBar>
  )
}
