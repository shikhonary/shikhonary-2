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
      <DialogContent className="max-w-[calc(100%-1.5rem)] md:max-w-2xl max-h-[85vh] flex flex-col font-solaiman p-3.5 md:p-6 gap-2.5 md:gap-4 rounded-xl md:rounded-2xl">
        <DialogHeader className="space-y-1 text-left">
          <DialogTitle className="flex items-center gap-2 text-base md:text-lg">
            <FileText className="w-4 h-4 md:w-5 md:h-5 text-indigo-600" />
            এমসিকিউ প্রশ্নপত্র ব্রাউজ করুন
          </DialogTitle>
          <DialogDescription className="text-xs md:text-sm">
            শুধুমাত্র এমসিকিউ প্রশ্ন দিয়ে তৈরি প্রশ্নপত্রগুলো থেকে যেকোনো একটি নির্বাচন করুন।
          </DialogDescription>
        </DialogHeader>

        <div className="relative">
          <Search className="absolute left-2.5 md:left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 md:w-4 md:h-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="প্রশ্নপত্রের নাম বা শ্রেণি লিখে খুঁজুন..."
            className="pl-8 md:pl-9 h-9 md:h-10 rounded-lg md:rounded-xl text-xs md:text-sm"
          />
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 md:space-y-2.5 pr-0.5 md:pr-1 min-h-[200px] md:min-h-[240px]">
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
                  className="rounded-lg md:rounded-xl border border-slate-200/80 dark:border-white/[0.08] p-2.5 md:p-3.5 flex items-center justify-between gap-2 md:gap-3 hover:border-indigo-500/40 transition-colors bg-card"
                >
                  <div className="min-w-0 space-y-0.5 md:space-y-1">
                    <div className="font-bold text-xs md:text-sm text-foreground truncate">
                      {paper.title}
                    </div>
                    <div className="flex flex-wrap items-center gap-1 md:gap-1.5 text-[11px] md:text-xs text-muted-foreground">
                      <Badge variant="outline" className="text-[10px] md:text-[11px] rounded-md">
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
                    className="rounded-lg md:rounded-xl shrink-0 h-8 md:h-9 px-2.5 md:px-3 text-xs"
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
