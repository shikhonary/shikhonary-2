"use client"

import React, { useState, useMemo } from "react"
import Link from "next/link"
import {
  ArrowLeft,
  Search,
  BookOpen,
  ChevronRight,
  X,
  Layers,
} from "lucide-react"
import { Input } from "@workspace/ui/components/input"
import { toBengaliDigits } from "@/modules/subscription-plan/utils"
import type { AcademicSubjectWithChapters } from "../../../types"

interface MobileClassDetailProps {
  classNameBn: string
  classNameEn: string
  classId: string
  totalSubjects: number
  totalChapters: number
  totalQuestions: number
  subjects: AcademicSubjectWithChapters[]
  isLoading?: boolean
  search: string
  onSearchChange: (val: string) => void
  onSelectSubject: (subject: AcademicSubjectWithChapters) => void
}

export const MobileClassDetail: React.FC<MobileClassDetailProps> = ({
  classNameBn,
  classId,
  totalSubjects,
  totalChapters,
  totalQuestions,
  subjects,
  isLoading,
  search,
  onSearchChange,
  onSelectSubject,
}) => {
  const [selectedGroup, setSelectedGroup] = useState<string>("all")

  const availableGroups = useMemo(() => {
    const groups = new Set<string>()
    subjects.forEach((s) => {
      if (s.group && s.group.trim()) groups.add(s.group.trim())
    })
    return Array.from(groups)
  }, [subjects])

  const filteredSubjects = useMemo(() => {
    if (selectedGroup === "all") return subjects
    return subjects.filter((s) => (s.group?.trim() || "") === selectedGroup)
  }, [subjects, selectedGroup])

  return (
    <div className="space-y-4 pb-6 w-full min-w-0">
      {/* 1. Compact Back Header */}
      <header className="flex items-center gap-2.5 min-w-0">
        <Link
          href="/question-bank"
          className="size-9 rounded-xl bg-card border border-border/70 flex items-center justify-center text-muted-foreground hover:text-foreground shrink-0"
          aria-label="প্রশ্ন ব্যাংকে ফিরে যান"
        >
          <ArrowLeft className="size-4" />
        </Link>

        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-bold text-foreground truncate tracking-normal">
            {isLoading ? "লোড হচ্ছে..." : classNameBn}
          </h1>
          <p className="text-xs text-muted-foreground truncate tabular-nums">
            {toBengaliDigits(totalSubjects)}টি বিষয় •{" "}
            {toBengaliDigits(totalQuestions)}টি প্রশ্ন
          </p>
        </div>
      </header>

      {/* 2. Compact 3-Cell Hairline Strip */}
      <section className="grid grid-cols-3 gap-px rounded-2xl border border-border/70 bg-border/60 overflow-hidden">
        <div className="bg-card px-3 py-2.5 text-center">
          <span className="text-xs text-muted-foreground block">বিষয়</span>
          <span className="text-sm font-bold text-foreground tabular-nums block mt-0.5">
            {toBengaliDigits(totalSubjects)}টি
          </span>
        </div>
        <div className="bg-card px-3 py-2.5 text-center">
          <span className="text-xs text-muted-foreground block">অধ্যায়</span>
          <span className="text-sm font-bold text-foreground tabular-nums block mt-0.5">
            {toBengaliDigits(totalChapters)}টি
          </span>
        </div>
        <div className="bg-card px-3 py-2.5 text-center">
          <span className="text-xs text-muted-foreground block">প্রশ্ন</span>
          <span className="text-sm font-bold text-primary tabular-nums block mt-0.5">
            {toBengaliDigits(totalQuestions)}টি
          </span>
        </div>
      </section>

      {/* 3. Search + Group Chips */}
      <div className="space-y-2.5 min-w-0">
        <div className="relative">
          <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="বিষয় বা অধ্যায় খুঁজুন..."
            className="pl-8.5 pr-8 h-9 rounded-xl bg-card border-border/70 text-xs"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              aria-label="খোঁজা মুছুন"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        {availableGroups.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 touch-pan-x">
            <button
              type="button"
              onClick={() => setSelectedGroup("all")}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 border cursor-pointer ${
                selectedGroup === "all"
                  ? "bg-primary/15 text-primary border-primary/30"
                  : "bg-card text-muted-foreground border-border/70"
              }`}
            >
              সকল বিষয়
            </button>
            {availableGroups.map((grp) => (
              <button
                key={grp}
                type="button"
                onClick={() => setSelectedGroup(grp)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 border cursor-pointer ${
                  selectedGroup === grp
                    ? "bg-primary/15 text-primary border-primary/30"
                    : "bg-card text-muted-foreground border-border/70"
                }`}
              >
                {grp}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 4. Flat Hairline Subjects List */}
      <section className="rounded-2xl border border-border/70 bg-card overflow-hidden">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-14 rounded-xl bg-muted/40 animate-pulse"
              />
            ))}
          </div>
        ) : filteredSubjects.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-1.5">
            <BookOpen className="size-7 mx-auto text-muted-foreground/40" />
            <p className="text-xs font-semibold text-foreground">
              কোনো বিষয় পাওয়া যায়নি
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border/50">
            {filteredSubjects.map((sub) => (
              <div
                key={sub.id}
                className="px-4 py-3 flex items-center justify-between gap-2"
              >
                <Link
                  href={`/question-bank/${classId}/${sub.id}`}
                  className="flex items-center gap-3 min-w-0 flex-1"
                >
                  <div className="size-9 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
                    <BookOpen className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">
                      {sub.nameBn}
                    </p>
                    <p className="text-xs text-muted-foreground truncate tabular-nums">
                      {toBengaliDigits(sub.chaptersCount)} অধ্যায় •{" "}
                      {toBengaliDigits(sub.questionCount)}টি প্রশ্ন
                    </p>
                  </div>
                </Link>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectSubject(sub)}
                    className="h-8 px-2.5 rounded-lg bg-muted/60 border border-border/60 text-xs font-semibold text-muted-foreground hover:text-foreground inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Layers className="size-3" />
                    <span>অধ্যায়</span>
                  </button>
                  <Link
                    href={`/question-bank/${classId}/${sub.id}`}
                    className="size-8 rounded-lg flex items-center justify-center text-muted-foreground"
                    aria-label={`${sub.nameBn} প্রশ্ন দেখুন`}
                  >
                    <ChevronRight className="size-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
