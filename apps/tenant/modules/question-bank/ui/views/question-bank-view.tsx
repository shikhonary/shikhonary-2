"use client"

import React, { useState, useMemo } from "react"
import { ClassesHeader } from "../components/classes/classes-header"
import { ClassesStats } from "../components/classes/classes-stats"
import { ClassesGrid } from "../components/classes/classes-grid"
import { MobileClassesList } from "../components/classes/mobile-classes-list"
import { ClassDetailModal } from "../components/classes/class-detail-modal"
import {
  useQuestionBankClasses,
  useQuestionBankStats,
} from "../../services/use-question-bank"
import type { AcademicClassItem } from "../../types"

export const QuestionBankView: React.FC = () => {
  const [search, setSearch] = useState("")
  const [selectedClass, setSelectedClass] = useState<AcademicClassItem | null>(
    null
  )

  const { data: classesData, isLoading } = useQuestionBankClasses()
  const { data: statsData, isLoading: isStatsLoading } = useQuestionBankStats()

  const allClasses = (classesData?.classes as AcademicClassItem[]) ?? []
  const totalClasses = classesData?.totalClasses ?? allClasses.length
  const totalSubjects = classesData?.totalSubjects ?? 0
  const totalQuestions = statsData?.totalQuestions ?? 0

  const filteredClasses = useMemo(() => {
    if (!search.trim()) return allClasses
    const q = search.trim().toLowerCase()
    return allClasses.filter((c) => {
      const matchClassName =
        c.nameBn.toLowerCase().includes(q) ||
        c.nameEn.toLowerCase().includes(q)
      const matchSubject = c.subjects.some(
        (s) =>
          s.nameBn.toLowerCase().includes(q) ||
          s.nameEn.toLowerCase().includes(q)
      )
      return matchClassName || matchSubject
    })
  }, [allClasses, search])

  return (
    <>
      {/* ── Desktop View (hidden on mobile) ───────────────────────── */}
      <div className="hidden md:block w-full min-w-0">
        <div className="max-w-7xl mx-auto space-y-6 w-full min-w-0">
          <ClassesHeader search={search} onSearchChange={setSearch} />

          <ClassesStats
            totalClasses={totalClasses}
            totalSubjects={totalSubjects}
            totalQuestions={totalQuestions}
            isLoading={isLoading}
            isQuestionsLoading={isStatsLoading}
          />

          <ClassesGrid
            classes={filteredClasses}
            isLoading={isLoading}
            onSelectClass={(cls) => setSelectedClass(cls)}
          />
        </div>
      </div>

      {/* ── Mobile View (hidden on desktop) ────────────────────────── */}
      <div className="md:hidden w-full min-w-0">
        <MobileClassesList
          classes={filteredClasses}
          isLoading={isLoading}
          search={search}
          onSearchChange={setSearch}
          onSelectClass={(cls) => setSelectedClass(cls)}
          totalClasses={totalClasses}
          totalSubjects={totalSubjects}
          totalQuestions={totalQuestions}
          isQuestionsLoading={isStatsLoading}
        />
      </div>

      {/* ── Class Curriculum Detail Modal ─────────────────────────── */}
      <ClassDetailModal
        selectedClass={selectedClass}
        onClose={() => setSelectedClass(null)}
      />
    </>
  )
}
