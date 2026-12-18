"use client"

import React, { useState, useMemo } from "react"
import Link from "next/link"
import {
  Search,
  GraduationCap,
  ChevronRight,
  X,
  Plus,
} from "lucide-react"
import { Input } from "@workspace/ui/components/input"
import { Button } from "@workspace/ui/components/button"
import { toBengaliDigits } from "@/modules/subscription-plan/utils"
import type { AcademicClassItem } from "../../../types"

type EducationLevel = "all" | "primary" | "lower_secondary" | "secondary"

interface MobileClassesListProps {
  classes: AcademicClassItem[]
  isLoading?: boolean
  search: string
  onSearchChange: (val: string) => void
  onSelectClass: (c: AcademicClassItem) => void
  totalClasses?: number
  totalSubjects?: number
  totalQuestions?: number
  isQuestionsLoading?: boolean
}

export const MobileClassesList: React.FC<MobileClassesListProps> = ({
  classes,
  isLoading,
  search,
  onSearchChange,
  totalClasses = 0,
  totalSubjects = 0,
  totalQuestions = 0,
  isQuestionsLoading = false,
}) => {
  const [activeLevel, setActiveLevel] = useState<EducationLevel>("all")

  const filteredClasses = useMemo(() => {
    if (activeLevel === "all") return classes
    return classes.filter((cls) => {
      const pos = cls.position ?? 0
      if (activeLevel === "primary") return pos >= 1 && pos <= 5
      if (activeLevel === "lower_secondary") return pos >= 6 && pos <= 8
      if (activeLevel === "secondary") return pos >= 9
      return true
    })
  }, [classes, activeLevel])

  const levelTabs: { id: EducationLevel; label: string }[] = [
    { id: "all", label: "সব শ্রেণি" },
    { id: "primary", label: "প্রাথমিক" },
    { id: "lower_secondary", label: "নিম্ন মাধ্যমিক" },
    { id: "secondary", label: "মাধ্যমিক" },
  ]

  return (
    <div className="space-y-4 pb-6 w-full min-w-0">
      {/* 1. Compact Mobile Header */}
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-lg font-bold text-foreground truncate tracking-normal">
            প্রশ্ন ব্যাংক
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5 truncate">
            শ্রেণিভিত্তিক প্রশ্নভাণ্ডার ও পাঠ্যসূচি
          </p>
        </div>

        <Button
          asChild
          size="sm"
          className="h-9 px-3 rounded-xl font-semibold text-xs shrink-0 cursor-pointer"
        >
          <Link href="/question-papers/create">
            <Plus className="size-3.5 mr-1" />
            <span>প্রশ্নপত্র</span>
          </Link>
        </Button>
      </header>

      {/* 2. Compact 3-Cell Hairline Status Strip */}
      <section className="grid grid-cols-3 gap-px rounded-2xl border border-border/70 bg-border/60 overflow-hidden">
        <div className="bg-card px-3 py-2.5 text-center">
          <span className="text-xs text-muted-foreground block">শ্রেণি</span>
          <span className="text-sm font-bold text-foreground tabular-nums block mt-0.5">
            {toBengaliDigits(totalClasses)}টি
          </span>
        </div>
        <div className="bg-card px-3 py-2.5 text-center">
          <span className="text-xs text-muted-foreground block">বিষয়</span>
          <span className="text-sm font-bold text-foreground tabular-nums block mt-0.5">
            {toBengaliDigits(totalSubjects)}টি
          </span>
        </div>
        <div className="bg-card px-3 py-2.5 text-center">
          <span className="text-xs text-muted-foreground block">মোট প্রশ্ন</span>
          <span className="text-sm font-bold text-primary tabular-nums block mt-0.5">
            {isQuestionsLoading ? "..." : `${toBengaliDigits(totalQuestions)}`}
          </span>
        </div>
      </section>

      {/* 3. Search + Horizontally Scrollable Level Chips */}
      <div className="space-y-2.5 min-w-0">
        <div className="relative">
          <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="শ্রেণি বা বিষয় খুঁজুন..."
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

        <div
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 touch-pan-x"
          role="tablist"
        >
          {levelTabs.map((tab) => {
            const isActive = activeLevel === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveLevel(tab.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                  isActive
                    ? "bg-primary/15 text-primary border-primary/30"
                    : "bg-card text-muted-foreground border-border/70"
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* 4. Flat Hairline Classes List */}
      <section className="rounded-2xl border border-border/70 bg-card overflow-hidden">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-14 rounded-xl bg-muted/40 animate-pulse"
              />
            ))}
          </div>
        ) : filteredClasses.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-1.5">
            <GraduationCap className="size-7 mx-auto text-muted-foreground/40" />
            <p className="text-xs font-semibold text-foreground">
              কোনো শ্রেণি পাওয়া যায়নি
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border/50">
            {filteredClasses.map((cls) => (
              <Link
                key={cls.id}
                href={`/question-bank/${cls.id}`}
                className="px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-muted/20 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="size-9 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
                    <GraduationCap className="size-4.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">
                      {cls.nameBn}
                    </p>
                    <p className="text-xs text-muted-foreground truncate tabular-nums">
                      {cls.nameEn} • {toBengaliDigits(cls.subjectCount)}টি বিষয়
                    </p>
                  </div>
                </div>

                <ChevronRight className="size-4 text-muted-foreground shrink-0" />
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
