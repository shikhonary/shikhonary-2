"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";
import { QUESTION_DIFFICULTY } from "@workspace/utils";
import {
  DataTableFilterBar,
  type ActiveFilterChip,
} from "@/components/shared";

import { useShuddhoAshuddhoSearchParams } from "../hooks/use-shuddho-ashuddho-search-params";
import {
  useAcademicClassesForSelection,
  useSubjectsForSelection,
  useChaptersForSelection,
} from "../services/use-shuddho-ashuddho";

const DIFFICULTY_LABELS: Record<string, string> = {
  [QUESTION_DIFFICULTY.EASY]: "সহজ (Easy)",
  [QUESTION_DIFFICULTY.MEDIUM]: "মাঝারি (Medium)",
  [QUESTION_DIFFICULTY.HARD]: "কঠিন (Hard)",
};

const SORT_LABELS: Record<string, string> = {
  newest: "নতুন থেকে পুরাতন",
  oldest: "পুরাতন থেকে নতুন",
  sentence_asc: "বাক্য (A-Z)",
  sentence_desc: "বাক্য (Z-A)",
  popularity: "সর্বাধিক জনপ্রিয়",
};

export function ShuddhoAshuddhoFilters() {
  const [params, setParams] = useShuddhoAshuddhoSearchParams();

  const { data: classesData } = useAcademicClassesForSelection();
  const { data: subjectsData } = useSubjectsForSelection({
    academicClassId: params.classId === "All" ? undefined : params.classId,
  });
  const { data: chaptersData } = useChaptersForSelection({
    subjectId: params.subjectId === "All" ? undefined : params.subjectId,
  });

  const handleClassChange = (value: string) => {
    setParams({
      classId: value,
      subjectId: "All",
      chapterId: "All",
      page: 1,
    });
  };

  const handleSubjectChange = (value: string) => {
    setParams({
      subjectId: value,
      chapterId: "All",
      page: 1,
    });
  };

  const handleChapterChange = (value: string) => {
    setParams({ chapterId: value, page: 1 });
  };

  const handleDifficultyChange = (value: string) => {
    setParams({ difficulty: value, page: 1 });
  };

  const handleIsActiveChange = (value: string) => {
    setParams({ isActive: value, page: 1 });
  };

  const handleSortChange = (value: string) => {
    setParams({
      sort: value as
        | "All"
        | "newest"
        | "oldest"
        | "sentence_asc"
        | "sentence_desc"
        | "popularity",
      page: 1,
    });
  };

  const handleResetAll = () => {
    setParams({
      query: "",
      classId: "All",
      subjectId: "All",
      chapterId: "All",
      difficulty: "All",
      isActive: "All",
      sort: "All",
      page: 1,
    });
  };

  const activeFilters: ActiveFilterChip[] = [];

  if (params.classId !== "All") {
    const cls = classesData?.find((c) => c.id === params.classId);
    const className = cls?.nameBn || cls?.nameEn || params.classId;
    activeFilters.push({
      id: "classId",
      label: `শ্রেণি: ${className}`,
      onRemove: () => handleClassChange("All"),
    });
  }

  if (params.subjectId !== "All") {
    const sub = subjectsData?.find((s) => s.id === params.subjectId);
    const subjectName = sub?.nameBn || sub?.nameEn || params.subjectId;
    activeFilters.push({
      id: "subjectId",
      label: `বিষয়: ${subjectName}`,
      onRemove: () => handleSubjectChange("All"),
    });
  }

  if (params.chapterId !== "All") {
    const chap = chaptersData?.find((c) => c.id === params.chapterId);
    const chapterName = chap?.nameBn || chap?.nameEn || params.chapterId;
    activeFilters.push({
      id: "chapterId",
      label: `অধ্যায়: ${chapterName}`,
      onRemove: () => handleChapterChange("All"),
    });
  }

  if (params.difficulty !== "All") {
    activeFilters.push({
      id: "difficulty",
      label: `কঠিন্য: ${DIFFICULTY_LABELS[params.difficulty] || params.difficulty}`,
      onRemove: () => handleDifficultyChange("All"),
    });
  }

  if (params.isActive !== "All") {
    activeFilters.push({
      id: "isActive",
      label: `স্ট্যাটাস: ${params.isActive === "ACTIVE" ? "অ্যাক্টিভ" : "ইনঅ্যাক্টিভ"}`,
      onRemove: () => handleIsActiveChange("All"),
    });
  }

  if (params.sort !== "All") {
    activeFilters.push({
      id: "sort",
      label: `সাজানো: ${SORT_LABELS[params.sort] || params.sort}`,
      onRemove: () => handleSortChange("All"),
    });
  }

  return (
    <DataTableFilterBar
      searchQuery={params.query}
      onSearchChange={(value) => setParams({ query: value, page: 1 })}
      searchPlaceholder="শুদ্ধ-অশুদ্ধ বাক্য, উত্তর বা রেফারেন্স দিয়ে খুঁজুন..."
      activeFilters={activeFilters}
      onResetAll={handleResetAll}
      filterButtonLabel="ফিল্টার"
      filtersHeading="ফিল্টারসমূহ"
      activeFiltersLabel="সক্রিয় ফিল্টার:"
      resetLabel="রিসেট"
      resetAllLabel="সব রিসেট"
      applyFiltersLabel="প্রয়োগ করুন"
      refineDisplayLabel="প্রশ্নের তালিকা ফিল্টার করুন"
    >
      <div className="min-w-[130px]">
        <Select value={params.classId} onValueChange={handleClassChange}>
          <SelectTrigger className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-card text-foreground py-2 px-3 text-xs font-medium h-10 hover:bg-slate-50 dark:hover:bg-white/[0.04] transition-colors cursor-pointer">
            <SelectValue placeholder="সকল শ্রেণি" />
          </SelectTrigger>
          <SelectContent className="bg-popover border border-slate-200 dark:border-white/[0.08] shadow-lg rounded-xl max-h-60 font-body">
            <SelectItem value="All">সকল শ্রেণি</SelectItem>
            {classesData?.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.nameBn || c.nameEn}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="min-w-[130px]">
        <Select
          value={params.subjectId}
          onValueChange={handleSubjectChange}
          disabled={!subjectsData?.length}
        >
          <SelectTrigger className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-card text-foreground py-2 px-3 text-xs font-medium h-10 hover:bg-slate-50 dark:hover:bg-white/[0.04] transition-colors cursor-pointer">
            <SelectValue placeholder="সকল বিষয়" />
          </SelectTrigger>
          <SelectContent className="bg-popover border border-slate-200 dark:border-white/[0.08] shadow-lg rounded-xl max-h-60 font-body">
            <SelectItem value="All">সকল বিষয়</SelectItem>
            {subjectsData?.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.nameBn || s.nameEn}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="min-w-[130px]">
        <Select
          value={params.chapterId}
          onValueChange={handleChapterChange}
          disabled={!chaptersData?.length}
        >
          <SelectTrigger className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-card text-foreground py-2 px-3 text-xs font-medium h-10 hover:bg-slate-50 dark:hover:bg-white/[0.04] transition-colors cursor-pointer">
            <SelectValue placeholder="সকল অধ্যায়" />
          </SelectTrigger>
          <SelectContent className="bg-popover border border-slate-200 dark:border-white/[0.08] shadow-lg rounded-xl max-h-60 font-body">
            <SelectItem value="All">সকল অধ্যায়</SelectItem>
            {chaptersData?.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.nameBn || c.nameEn}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="min-w-[130px]">
        <Select
          value={params.difficulty}
          onValueChange={handleDifficultyChange}
        >
          <SelectTrigger className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-card text-foreground py-2 px-3 text-xs font-medium h-10 hover:bg-slate-50 dark:hover:bg-white/[0.04] transition-colors cursor-pointer">
            <SelectValue placeholder="সকল কঠিন্য" />
          </SelectTrigger>
          <SelectContent className="bg-popover border border-slate-200 dark:border-white/[0.08] shadow-lg rounded-xl max-h-60 font-body">
            <SelectItem value="All">সকল কঠিন্য</SelectItem>
            <SelectItem value={QUESTION_DIFFICULTY.EASY}>সহজ (Easy)</SelectItem>
            <SelectItem value={QUESTION_DIFFICULTY.MEDIUM}>মাঝারি (Medium)</SelectItem>
            <SelectItem value={QUESTION_DIFFICULTY.HARD}>কঠিন (Hard)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="min-w-[130px]">
        <Select value={params.isActive} onValueChange={handleIsActiveChange}>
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
        <Select value={params.sort} onValueChange={handleSortChange}>
          <SelectTrigger className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-card text-foreground py-2 px-3 text-xs font-medium h-10 hover:bg-slate-50 dark:hover:bg-white/[0.04] transition-colors cursor-pointer">
            <SelectValue placeholder="ডিফল্ট অর্ডার" />
          </SelectTrigger>
          <SelectContent className="bg-popover border border-slate-200 dark:border-white/[0.08] shadow-lg rounded-xl max-h-60 font-body">
            <SelectItem value="All">ডিফল্ট অর্ডার</SelectItem>
            <SelectItem value="newest">নতুন থেকে পুরাতন</SelectItem>
            <SelectItem value="oldest">পুরাতন থেকে নতুন</SelectItem>
            <SelectItem value="sentence_asc">বাক্য (A-Z)</SelectItem>
            <SelectItem value="sentence_desc">বাক্য (Z-A)</SelectItem>
            <SelectItem value="popularity">সর্বাধিক জনপ্রিয়</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </DataTableFilterBar>
  );
}
