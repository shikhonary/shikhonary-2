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
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col font-solaiman">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <FileText className="w-5 h-5 text-indigo-600" />
            এমসিকিউ প্রশ্নপত্র ব্রাউজ করুন
          </DialogTitle>
          <DialogDescription>
            শুধুমাত্র এমসিকিউ প্রশ্ন দিয়ে তৈরি প্রশ্নপত্রগুলো থেকে যেকোনো একটি নির্বাচন করুন।
          </DialogDescription>
        </DialogHeader>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="প্রশ্নপত্রের নাম বা শ্রেণি লিখে খুঁজুন..."
            className="pl-9 h-10 rounded-xl"
          />
        </div>

        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 min-h-[240px]">
          {isLoading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" />
              প্রশ্নপত্র লোড হচ্ছে...
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              কোনো এমসিকিউ প্রশ্নপত্র পাওয়া যায়নি।
            </div>
          ) : (
            filtered.map((paper) => {
              const isSelected = paper.id === selectedPaperId
              return (
                <div
                  key={paper.id}
                  className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] p-3.5 flex items-center justify-between gap-3 hover:border-indigo-500/40 transition-colors bg-card"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="font-bold text-sm text-foreground truncate">
                      {paper.title}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                      <Badge variant="outline" className="text-[11px] rounded-md">
                        {paper.className}
                      </Badge>
                      <span>• {toBengaliDigits(paper.mcqCount)}টি এমসিকিউ</span>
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
                    className="rounded-xl shrink-0"
                    onClick={() => {
                      onSelect(paper)
                      onOpenChange(false)
                    }}
                  >
                    {isSelected ? (
                      <>
                        <Check className="w-3.5 h-3.5 mr-1" />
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
