"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import { Check, FileText, Loader2, Search } from "lucide-react"

export interface EligibleMcqPaper {
  id: string
  title: string
  examName: string
  classId: string
  className: string
  totalMarks: number
  timeInMinutes: number
  status: string
  mcqCount: number
}

interface QuestionPaperPickerModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedPaperId?: string
  onSelect: (paper: EligibleMcqPaper) => void
}

const toBengaliDigits = (num?: number | string | null): string => {
  if (num === null || num === undefined || num === "") return "০"
  const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"]
  return num
    .toString()
    .split("")
    .map((char) => (/\d/.test(char) ? bengaliDigits[parseInt(char)] : char))
    .join("")
}

export function QuestionPaperPickerModal({
  open,
  onOpenChange,
  selectedPaperId,
  onSelect,
}: QuestionPaperPickerModalProps) {
  const [search, setSearch] = useState("")

  const { data: papers = [], isLoading } = useQuery({
    ...trpc.onlineExam.eligibleMcqPapers.queryOptions(),
    enabled: open,
  })

  const filtered = papers.filter((p) => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      p.title.toLowerCase().includes(q) ||
      p.className.toLowerCase().includes(q) ||
      p.examName.toLowerCase().includes(q)
    )
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-1.25rem)] max-w-[calc(100vw-1.25rem)] sm:max-w-2xl max-h-[85dvh] p-0 gap-0 rounded-2xl border border-border/70 bg-card text-foreground overflow-hidden shadow-xl flex flex-col">
        <DialogHeader className="px-4 py-3 sm:px-5 sm:py-4 border-b border-border/60 bg-muted/20 text-left space-y-0 shrink-0">
          <div className="flex items-start gap-2.5 sm:gap-3 pr-6">
            <div className="size-8 sm:size-9 rounded-xl bg-primary/15 text-primary border border-primary/25 flex items-center justify-center shrink-0 mt-0.5">
              <FileText className="size-4" />
            </div>
            <div className="min-w-0 space-y-0.5">
              <DialogTitle className="text-sm sm:text-base font-bold text-foreground tracking-normal leading-snug">
                এমসিকিউ প্রশ্নপত্র ব্রাউজ করুন
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                শুধুমাত্র এমসিকিউ প্রশ্ন দিয়ে তৈরি প্রশ্নপত্রগুলো থেকে যেকোনো একটি নির্বাচন করুন।
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="px-4 py-2.5 sm:px-5 sm:py-3 border-b border-border/60 bg-muted/10 shrink-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="প্রশ্নপত্রের নাম বা শ্রেণি লিখে খুঁজুন..."
              className="pl-8.5 h-9 rounded-xl bg-background border-border/70 text-xs"
            />
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-border/50">
          {isLoading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="size-4 animate-spin text-primary" />
              প্রশ্নপত্র লোড হচ্ছে...
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              কোনো এমসিকিউ প্রশ্নপত্র পাওয়া যায়নি।
            </div>
          ) : (
            filtered.map((paper) => {
              const isSelected = paper.id === selectedPaperId
              return (
                <div
                  key={paper.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-muted/20 transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="font-semibold text-sm text-foreground truncate">
                      {paper.title}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground tabular-nums">
                      <Badge variant="outline" className="text-xs rounded-md">
                        {paper.className}
                      </Badge>
                      <span>{toBengaliDigits(paper.mcqCount)}টি এমসিকিউ</span>
                      <span>• {toBengaliDigits(paper.totalMarks)} নম্বর</span>
                      {paper.timeInMinutes > 0 && (
                        <span>• {toBengaliDigits(paper.timeInMinutes)} মিনিট</span>
                      )}
                    </div>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant={isSelected ? "default" : "outline"}
                    className="rounded-xl shrink-0 h-8 px-3 text-xs font-semibold cursor-pointer"
                    onClick={() => {
                      onSelect(paper)
                      onOpenChange(false)
                    }}
                  >
                    {isSelected ? (
                      <>
                        <Check className="size-3.5 mr-1" />
                        নির্বাচিত
                      </>
                    ) : (
                      "নির্বাচন করুন"
                    )}
                  </Button>
                </div>
              )
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
