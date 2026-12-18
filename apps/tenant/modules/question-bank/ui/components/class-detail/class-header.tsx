"use client"

import React, { useEffect, useRef } from "react"
import Link from "next/link"
import { Search, FileText, X, ChevronRight } from "lucide-react"
import { Input } from "@workspace/ui/components/input"
import { Button } from "@workspace/ui/components/button"

interface ClassHeaderProps {
  classNameBn: string
  classNameEn: string
  classId: string
  totalSubjects: number
  totalChapters: number
  totalQuestions: number
  search: string
  onSearchChange: (val: string) => void
  isLoading?: boolean
}

export const ClassHeader: React.FC<ClassHeaderProps> = ({
  classNameBn,
  classNameEn,
  search,
  onSearchChange,
  isLoading,
}) => {
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])

  return (
    <div className="space-y-2.5">
      {/* Breadcrumb */}
      <nav
        aria-label="ব্রেডক্রাম্ব"
        className="flex items-center gap-1.5 text-xs text-muted-foreground"
      >
        <Link
          href="/question-bank"
          className="hover:text-foreground font-medium transition-colors"
        >
          প্রশ্ন ব্যাংক
        </Link>
        <ChevronRight className="size-3.5 text-muted-foreground/60" />
        <span className="font-semibold text-foreground truncate">
          {isLoading ? "লোড হচ্ছে..." : classNameBn}
        </span>
      </nav>

      {/* Editorial Header */}
      <header className="w-full min-w-0 flex items-end justify-between gap-4 pb-1">
        <div className="space-y-1 min-w-0">
          {isLoading ? (
            <div className="space-y-2 animate-pulse">
              <div className="h-7 w-40 bg-muted rounded" />
              <div className="h-4 w-56 bg-muted/70 rounded" />
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-bold text-foreground truncate tracking-normal">
                {classNameBn}
              </h1>
              <p className="text-sm text-muted-foreground truncate">
                {classNameEn} — পাঠ্য বিষয় ও অধ্যায়ভিত্তিক প্রশ্নভাণ্ডার
              </p>
            </>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="relative w-64 lg:w-72">
            <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              ref={searchInputRef}
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="বিষয় বা অধ্যায় খুঁজুন..."
              className="pl-8.5 pr-11 h-10 rounded-xl bg-card border-border/70 text-xs"
            />
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center">
              {search ? (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  className="text-muted-foreground hover:text-foreground cursor-pointer p-0.5"
                  aria-label="খোঁজা মুছুন"
                >
                  <X className="size-3.5" />
                </button>
              ) : (
                <kbd className="inline-flex items-center px-1.5 py-0.5 border border-border/70 rounded text-xs font-sans font-medium text-muted-foreground bg-muted/40 pointer-events-none">
                  ⌘K
                </kbd>
              )}
            </div>
          </div>

          <Button
            asChild
            className="h-10 px-4 rounded-xl text-xs font-semibold cursor-pointer shrink-0"
          >
            <Link href="/question-papers/create">
              <FileText className="size-4 mr-1.5" />
              <span>নতুন প্রশ্নপত্র</span>
            </Link>
          </Button>
        </div>
      </header>
    </div>
  )
}
