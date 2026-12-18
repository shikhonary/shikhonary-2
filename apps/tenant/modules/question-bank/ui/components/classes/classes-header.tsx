"use client"

import React, { useEffect, useRef } from "react"
import Link from "next/link"
import { Search, FileText, X } from "lucide-react"
import { Input } from "@workspace/ui/components/input"
import { Button } from "@workspace/ui/components/button"

interface ClassesHeaderProps {
  search: string
  onSearchChange: (val: string) => void
}

export const ClassesHeader: React.FC<ClassesHeaderProps> = ({
  search,
  onSearchChange,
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
    <header className="w-full min-w-0 flex items-end justify-between gap-4 pb-1">
      <div className="space-y-1 min-w-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-2xl font-bold text-foreground tracking-normal">
            প্রশ্ন ব্যাংক
          </h1>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/15 text-primary border border-primary/25 shrink-0">
            <span className="size-1.5 rounded-full bg-current" />
            <span>সক্রিয় ভাণ্ডার</span>
          </span>
        </div>
        <p className="text-sm text-muted-foreground truncate max-w-2xl">
          জাতীয় শিক্ষাক্রম অনুযায়ী শ্রেণিভিত্তিক প্রশ্নভাণ্ডার ও পাঠ্যসূচি
          অন্বেষণ করুন
        </p>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <div className="relative w-64 lg:w-72">
          <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={searchInputRef}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="শ্রেণি বা বিষয় খুঁজুন..."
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
  )
}
