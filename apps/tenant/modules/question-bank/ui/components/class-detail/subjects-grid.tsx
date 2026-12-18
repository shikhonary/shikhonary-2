"use client"

import React, { useState, useMemo } from "react"
import Link from "next/link"
import { BookOpen, ArrowRight, Layers } from "lucide-react"
import { toBengaliDigits } from "@/modules/subscription-plan/utils"
import type { AcademicSubjectWithChapters } from "../../../types"

interface SubjectsGridProps {
  subjects: AcademicSubjectWithChapters[]
  classId: string
  onSelectSubject: (subject: AcademicSubjectWithChapters) => void
  isLoading?: boolean
}

export const SubjectsGrid: React.FC<SubjectsGridProps> = ({
  subjects,
  classId,
  onSelectSubject,
  isLoading,
}) => {
  const [selectedGroup, setSelectedGroup] = useState<string>("all")

  const availableGroups = useMemo(() => {
    const groups = new Set<string>()
    subjects.forEach((s) => {
      if (s.group && s.group.trim()) {
        groups.add(s.group.trim())
      }
    })
    return Array.from(groups)
  }, [subjects])

  const filteredSubjects = useMemo(() => {
    if (selectedGroup === "all") return subjects
    return subjects.filter((s) => (s.group?.trim() || "") === selectedGroup)
  }, [subjects, selectedGroup])

  return (
    <section aria-labelledby="subjects-heading" className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2
            id="subjects-heading"
            className="text-base font-bold text-foreground tracking-normal"
          >
            পাঠ্য বিষয়সমূহ
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            প্রশ্ন দেখতে যেকোনো বিষয় নির্বাচন করুন
          </p>
        </div>

        {availableGroups.length > 0 && (
          <div
            className="inline-flex items-center p-1 rounded-xl bg-muted/60 border border-border/70"
            role="tablist"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedGroup === "all"}
              onClick={() => setSelectedGroup("all")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                selectedGroup === "all"
                  ? "bg-card text-foreground shadow-2xs border border-border/60"
                  : "text-muted-foreground hover:text-foreground border border-transparent"
              }`}
            >
              সকল বিষয়
            </button>
            {availableGroups.map((grp) => {
              const isActive = selectedGroup === grp
              return (
                <button
                  key={grp}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedGroup(grp)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? "bg-card text-foreground shadow-2xs border border-border/60"
                      : "text-muted-foreground hover:text-foreground border border-transparent"
                  }`}
                >
                  {grp}
                </button>
              )
            })}
          </div>
        )}
      </div>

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
                  <div className="h-5 w-28 bg-muted rounded" />
                  <div className="h-3 w-20 bg-muted/70 rounded" />
                </div>
              </div>
              <div className="h-8 bg-muted/50 rounded-xl" />
            </div>
          ))}
        </div>
      ) : filteredSubjects.length === 0 ? (
        <div className="rounded-2xl border border-border/70 bg-card py-14 px-6 text-center space-y-1.5">
          <BookOpen className="size-8 mx-auto text-muted-foreground/40" />
          <p className="text-sm font-semibold text-foreground">
            কোনো বিষয় পাওয়া যায়নি
          </p>
          <p className="text-xs text-muted-foreground">
            অন্য বিভাগ বা কিওয়ার্ড দিয়ে পুনরায় খুঁজুন।
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSubjects.map((sub) => (
            <article
              key={sub.id}
              className="group rounded-2xl border border-border/70 bg-card hover:border-primary/45 transition-colors flex flex-col justify-between overflow-hidden"
            >
              <div className="p-5 space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="size-10 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
                      <BookOpen className="size-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-foreground truncate tracking-normal">
                        {sub.nameBn}
                      </h3>
                      <p className="text-xs text-muted-foreground truncate">
                        {sub.nameEn}
                      </p>
                    </div>
                  </div>

                  {sub.code && (
                    <span className="px-2 py-0.5 rounded-md bg-muted text-muted-foreground text-xs font-mono shrink-0">
                      {sub.code}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 text-xs text-muted-foreground tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Layers className="size-3.5 text-muted-foreground" />
                    <span>{toBengaliDigits(sub.chaptersCount)} অধ্যায়</span>
                  </span>
                  <span>•</span>
                  <span className="font-semibold text-foreground">
                    {toBengaliDigits(sub.questionCount)}টি প্রশ্ন
                  </span>
                  {sub.group && (
                    <>
                      <span>•</span>
                      <span className="truncate">{sub.group}</span>
                    </>
                  )}
                </div>
              </div>

              <div className="px-5 py-3 border-t border-border/60 bg-muted/15 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectSubject(sub)}
                  className="text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
                >
                  অধ্যায় তালিকা
                </button>

                <Link
                  href={`/question-bank/${classId}/${sub.id}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  <span>প্রশ্ন দেখুন</span>
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
