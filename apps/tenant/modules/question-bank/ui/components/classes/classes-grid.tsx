"use client"

import React, { useState, useMemo } from "react"
import Link from "next/link"
import { GraduationCap, BookOpen, ArrowRight } from "lucide-react"
import { toBengaliDigits } from "@/modules/subscription-plan/utils"
import type { AcademicClassItem } from "../../../types"

type EducationLevel = "all" | "primary" | "lower_secondary" | "secondary"

interface ClassesGridProps {
  classes: AcademicClassItem[]
  isLoading?: boolean
  onSelectClass: (c: AcademicClassItem) => void
}

export const ClassesGrid: React.FC<ClassesGridProps> = ({
  classes,
  isLoading,
  onSelectClass,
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
    { id: "all", label: "সকল শ্রেণি" },
    { id: "primary", label: "প্রাথমিক" },
    { id: "lower_secondary", label: "নিম্ন মাধ্যমিক" },
    { id: "secondary", label: "মাধ্যমিক" },
  ]

  return (
    <section aria-labelledby="classes-heading" className="space-y-4">
      {/* Section Header & Level Filter Bar */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2
            id="classes-heading"
            className="text-base font-bold text-foreground tracking-normal"
          >
            উপলব্ধ শ্রেণিসমূহ
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            প্রশ্ন অন্বেষণ করতে যেকোনো শ্রেণি নির্বাচন করুন
          </p>
        </div>

        <div
          className="inline-flex items-center p-1 rounded-xl bg-muted/60 border border-border/70"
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
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? "bg-card text-foreground shadow-2xs border border-border/60"
                    : "text-muted-foreground hover:text-foreground border border-transparent"
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="rounded-2xl border border-border/70 bg-card p-5 space-y-4 animate-pulse"
            >
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-muted" />
                <div className="space-y-1.5">
                  <div className="h-5 w-24 bg-muted rounded" />
                  <div className="h-3 w-16 bg-muted/70 rounded" />
                </div>
              </div>
              <div className="h-10 bg-muted/50 rounded-xl" />
            </div>
          ))}
        </div>
      ) : filteredClasses.length === 0 ? (
        <div className="rounded-2xl border border-border/70 bg-card py-14 px-6 text-center space-y-1.5">
          <GraduationCap className="size-8 mx-auto text-muted-foreground/40" />
          <p className="text-sm font-semibold text-foreground">
            কোনো শ্রেণি পাওয়া যায়নি
          </p>
          <p className="text-xs text-muted-foreground">
            অন্য স্তর বা কিওয়ার্ড দিয়ে পুনরায় খুঁজুন।
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredClasses.map((cls) => {
            const visibleSubjects = cls.subjects.slice(0, 3)
            const extraCount = Math.max(0, cls.subjects.length - 3)

            return (
              <article
                key={cls.id}
                className="group rounded-2xl border border-border/70 bg-card hover:border-primary/45 transition-colors flex flex-col justify-between overflow-hidden"
              >
                <div className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="size-10 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
                        <GraduationCap className="size-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-foreground truncate tracking-normal">
                          {cls.nameBn}
                        </h3>
                        <p className="text-xs text-muted-foreground truncate">
                          {cls.nameEn}
                        </p>
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-muted/60 text-foreground border border-border/60 shrink-0 tabular-nums">
                      <BookOpen className="size-3 text-primary" />
                      <span>{toBengaliDigits(cls.subjectCount)} বিষয়</span>
                    </span>
                  </div>

                  {/* Subject Preview Pills */}
                  {visibleSubjects.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {visibleSubjects.map((sub) => (
                        <Link
                          key={sub.id}
                          href={`/question-bank/${cls.id}/${sub.id}`}
                          className="px-2.5 py-1 rounded-lg bg-muted/40 hover:bg-primary/10 hover:text-primary border border-border/50 text-xs text-muted-foreground transition-colors truncate max-w-[140px]"
                        >
                          {sub.nameBn}
                        </Link>
                      ))}
                      {extraCount > 0 && (
                        <button
                          type="button"
                          onClick={() => onSelectClass(cls)}
                          className="px-2.5 py-1 rounded-lg bg-muted/40 hover:bg-muted text-xs font-semibold text-primary cursor-pointer"
                        >
                          +{toBengaliDigits(extraCount)} আরও
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Footer Bar */}
                <div className="px-5 py-3 border-t border-border/60 bg-muted/15 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectClass(cls)}
                    className="text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
                  >
                    পাঠ্যসূচি দেখুন
                  </button>

                  <Link
                    href={`/question-bank/${cls.id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    <span>বিষয়সমূহ</span>
                    <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
