"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import { toast } from "@workspace/ui/components/sonner"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Badge } from "@workspace/ui/components/badge"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/ui/components/alert-dialog"
import { cn } from "@workspace/ui/lib/utils"
import {
  AlertTriangle,
  ArrowLeft,
  ChevronRight,
  Loader2,
  Lock,
  Save,
  Shuffle,
  SlidersHorizontal,
} from "lucide-react"
import { McqPickerPanel } from "./mcq-picker-panel"

const toBengaliDigits = (num?: number | string | null): string => {
  if (num === null || num === undefined || num === "") return "০"
  const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"]
  return num
    .toString()
    .split("")
    .map((char) => (/\d/.test(char) ? bengaliDigits[parseInt(char)] : char))
    .join("")
}

interface OnlineExamPickerViewProps {
  examId: string
}

export function OnlineExamPickerView({ examId }: OnlineExamPickerViewProps) {
  const router = useRouter()
  const queryClient = useQueryClient()

  const { data: exam, isLoading } = useQuery(
    trpc.onlineExam.byId.queryOptions({ id: examId }),
  )

  const { data: subData } = useQuery({
    ...trpc.subscription.getMySubscription.queryOptions(),
    retry: false,
  })
  const creditQuota = subData?.quotas?.credits

  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [marksPerQuestion, setMarksPerQuestion] = useState(1)
  const [targetCount, setTargetCount] = useState<number>(25)
  const [tempTarget, setTempTarget] = useState<number>(25)
  const [targetEditOpen, setTargetEditOpen] = useState(false)
  const [initialized, setInitialized] = useState(false)
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false)

  useEffect(() => {
    if (exam && !initialized) {
      const existingIds = exam.questions
        .map((q) => q.sourceMcqId)
        .filter((id): id is string => Boolean(id))
      setSelectedIds(existingIds)
      const qMarks = exam.questions[0]?.marks || 1
      if (exam.questions[0]?.marks) {
        setMarksPerQuestion(qMarks)
      }

      // Calculate initial target:
      // If exam already has totalMarks > 0, calculate target = totalMarks / qMarks
      // Otherwise if existing questions exist, use that count, else default 25
      let initialTarget = 25
      if (exam.totalMarks > 0) {
        initialTarget = Math.max(1, Math.round(exam.totalMarks / qMarks))
      } else if (existingIds.length > 0) {
        initialTarget = existingIds.length
      }
      setTargetCount(initialTarget)
      setTempTarget(initialTarget)
      setInitialized(true)
    }
  }, [exam, initialized])

  const isLiveOrCompleted =
    exam?.status === "LIVE" ||
    exam?.status === "ENDED" ||
    exam?.status === "ARCHIVED"

  const remainingNeeded = Math.max(0, targetCount - selectedIds.length)
  const isTargetMet = targetCount > 0 && selectedIds.length === targetCount
  const isOverTarget = targetCount > 0 && selectedIds.length > targetCount
  const progressPercent =
    targetCount > 0
      ? Math.min(100, Math.round((selectedIds.length / targetCount) * 100))
      : 0

  const randomMutation = useMutation(
    trpc.onlineExam.randomMcqIds.mutationOptions({
      onSuccess: (ids) => {
        if (ids.length === 0) {
          toast.error("সিলেক্ট করার মতো কোনো প্রশ্ন পাওয়া যায়নি");
          return;
        }
        const picked = targetCount > 0 ? ids.slice(0, targetCount) : ids;
        setSelectedIds(picked);
        toast.success(
          `${toBengaliDigits(picked.length)}টি প্রশ্ন দৈবচয়নে নির্বাচন করা হয়েছে!`,
        );
      },
      onError: (err) => {
        toast.error(err.message || "র‍্যান্ডম বাছাই ব্যর্থ হয়েছে।");
      },
    }),
  );

  const handleRandomSelect = () => {
    if (isLoading || randomMutation.isPending || isLiveOrCompleted) return;
    if (targetCount <= 0) {
      toast.info("অনুগ্রহ করে প্রথমে একটি বৈধ প্রশ্ন সংখ্যা নির্ধারণ করুন।");
      return;
    }
    randomMutation.mutate({
      subjectId: exam?.subjectId ?? undefined,
      count: targetCount,
    });
  };

  const initialQuestionCount = exam?.questions.length ?? 0
  const mcqDelta = selectedIds.length - initialQuestionCount
  const extraCreditCost = Math.max(0, mcqDelta)
  const refundCreditAmount =
    mcqDelta < 0 && !exam?.questionPaperId ? Math.abs(mcqDelta) : 0

  const saveMutation = useMutation(
    trpc.onlineExam.replaceExamMcqs.mutationOptions({
      onSuccess: () => {
        toast.success("পরীক্ষার প্রশ্নসমূহ সফলভাবে সংরক্ষণ করা হয়েছে!")
        queryClient.invalidateQueries({ queryKey: [["onlineExam"]] })
        queryClient.invalidateQueries({ queryKey: [["credit"]] })
        queryClient.invalidateQueries({ queryKey: [["subscription"]] })
        router.push(`/online-exam/${examId}`)
      },
      onError: (err) => {
        toast.error(err.message || "প্রশ্ন সংরক্ষণ করতে সমস্যা হয়েছে।")
      },
    }),
  )

  const executeSave = () => {
    saveMutation.mutate({
      examId,
      mcqIds: selectedIds,
      marksPerQuestion,
    })
  }

  const handleInitiateSave = () => {
    if (isLiveOrCompleted) {
      toast.error(
        "পরীক্ষাটি বর্তমানে চলমান বা সমাপ্ত অবস্থায় রয়েছে। নতুন প্রশ্ন পরিবর্তন বা সংরক্ষণ করা যাবে না।",
      )
      return
    }
    if (selectedIds.length === 0) {
      toast.error("অনুগ্রহ করে অন্তত একটি এমসিকিউ প্রশ্ন নির্বাচন করুন।")
      return
    }
    if (
      extraCreditCost > 0 &&
      creditQuota !== undefined &&
      creditQuota.balance + 1e-6 < extraCreditCost
    ) {
      toast.error(
        `পর্যাপ্ত ক্রেডিট নেই! অতিরিক্ত ${toBengaliDigits(extraCreditCost)}টি প্রশ্নের জন্য ${toBengaliDigits(extraCreditCost)} ক্রেডিট প্রয়োজন (ব্যালেন্স: ${toBengaliDigits(creditQuota.balance)})।`,
      )
      return
    }
    if (targetCount > 0 && selectedIds.length < targetCount) {
      setConfirmDialogOpen(true)
      return
    }
    executeSave()
  }

  const totalMarks =
    Math.round(selectedIds.length * marksPerQuestion * 100) / 100

  return (
    <div className="flex flex-col w-full h-full min-h-0 max-h-full overflow-hidden bg-background font-solaiman">
      {/* Top Header (matching Question Paper Picker) */}
      <header className="h-14 sm:h-16 border-b border-border/80 bg-card/95 backdrop-blur-md shrink-0 z-40 shadow-2xs w-full">
        <div className="max-w-7xl 2xl:max-w-[1440px] mx-auto w-full h-full px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
          {/* Left Side: Back button, Breadcrumb & Title */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <Button
              variant="outline"
              size="icon"
              asChild
              className="h-8.5 w-8.5 sm:h-9 sm:w-9 rounded-xl border-border/70 bg-card hover:bg-muted text-muted-foreground hover:text-foreground shrink-0 shadow-2xs transition-all active:scale-95 cursor-pointer"
            >
              <Link href={`/online-exam/${examId}`} title="পরীক্ষার বিস্তারিতে ফিরে যান">
                <ArrowLeft className="w-4 h-4" />
              </Link>
            </Button>

            <div className="h-6 w-px bg-border/60 shrink-0 hidden sm:block" />

            <div className="flex flex-col justify-center min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <Link
                  href="/online-exam"
                  className="hidden sm:inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors shrink-0"
                >
                  <span className="font-semibold">অনলাইন পরীক্ষা</span>
                  <ChevronRight className="w-3 h-3 text-muted-foreground/50 shrink-0" />
                </Link>

                <h1
                  className="font-bold text-xs sm:text-base text-foreground truncate max-w-[180px] sm:max-w-[280px] md:max-w-md leading-tight"
                  title={exam?.title ?? "এমসিকিউ প্রশ্ন বাছাই"}
                >
                  {exam?.title ? `${exam.title} — প্রশ্ন বাছাই` : "এমসিকিউ প্রশ্ন বাছাই"}
                </h1>
              </div>

              {/* Mobile Sub-line with target progress info */}
              <div className="flex md:hidden items-center gap-1.5 mt-0.5 text-[10px] text-muted-foreground">
                <span>
                  যুক্ত:{" "}
                  <strong className="text-foreground">
                    {toBengaliDigits(selectedIds.length)}/{toBengaliDigits(targetCount)}টি
                  </strong>
                </span>
                <span>•</span>
                {isTargetMet ? (
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                    নির্ধারিত সংখ্যা পূর্ণ
                  </span>
                ) : isOverTarget ? (
                  <span className="text-amber-600 dark:text-amber-400 font-bold">
                    +{toBengaliDigits(selectedIds.length - targetCount)}টি অতিরিক্ত
                  </span>
                ) : (
                  <span>
                    বাকি:{" "}
                    <strong className="text-foreground">
                      {toBengaliDigits(remainingNeeded)}টি
                    </strong>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Center: Visual Target Progress Meter & Badges (Desktop / Tablet) */}
          <div className="hidden md:flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl bg-muted/30 dark:bg-white/[0.03] border border-border/60 text-xs shadow-2xs">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-muted-foreground">নির্ধারিত সংখ্যা:</span>
              <span className="font-bold text-foreground">
                {toBengaliDigits(selectedIds.length)}/{toBengaliDigits(targetCount)}টি
              </span>
            </div>

            {/* Progress mini meter bar */}
            <div className="w-16 lg:w-24 h-2 rounded-full bg-muted/80 dark:bg-white/10 overflow-hidden relative">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-300",
                  isTargetMet
                    ? "bg-emerald-500"
                    : isOverTarget
                    ? "bg-amber-500"
                    : "bg-primary",
                )}
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {/* Dynamic Status Badge */}
            {isTargetMet ? (
              <Badge className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 text-[11px] font-bold">
                ✓ নির্ধারিত সংখ্যা পূর্ণ
              </Badge>
            ) : isOverTarget ? (
              <Badge className="px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/25 text-[11px] font-bold">
                +{toBengaliDigits(selectedIds.length - targetCount)}টি অতিরিক্ত
              </Badge>
            ) : (
              <Badge className="px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/25 text-[11px] font-bold">
                বাকি: {toBengaliDigits(remainingNeeded)}টি
              </Badge>
            )}

            {/* Target change quick trigger */}
            <Popover open={targetEditOpen} onOpenChange={setTargetEditOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="text-[11px] text-muted-foreground hover:text-foreground font-semibold underline decoration-dotted cursor-pointer ml-0.5 transition-colors"
                  title="নির্ধারিত সংখ্যা পরিবর্তন করুন"
                >
                  পরিবর্তন
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="center"
                className="w-64 p-3 rounded-2xl space-y-2.5 font-solaiman text-xs shadow-xl"
              >
                <div className="font-bold text-foreground flex items-center justify-between">
                  <span>নির্ধারিত প্রশ্ন সংখ্যা</span>
                  <span className="text-primary font-bold">
                    {toBengaliDigits(targetCount)}টি
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[10, 15, 20, 25, 30, 40, 50, 100].map((num) => (
                    <Button
                      key={num}
                      size="sm"
                      variant={targetCount === num ? "default" : "outline"}
                      className="h-7 text-xs px-1 rounded-lg font-bold"
                      onClick={() => {
                        setTargetCount(num)
                        setTargetEditOpen(false)
                      }}
                    >
                      {toBengaliDigits(num)}টি
                    </Button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5 pt-1.5 border-t border-border/50">
                  <Input
                    type="number"
                    min={1}
                    max={200}
                    value={tempTarget}
                    onChange={(e) => setTempTarget(Number(e.target.value) || 1)}
                    className="h-8 text-xs text-center rounded-lg"
                    placeholder="নিজস্ব সংখ্যা"
                  />
                  <Button
                    size="sm"
                    className="h-8 px-3 text-xs shrink-0 rounded-lg font-bold"
                    onClick={() => {
                      if (tempTarget > 0) {
                        setTargetCount(tempTarget)
                        setTargetEditOpen(false)
                      }
                    }}
                  >
                    নির্ধারণ করুন
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          </div>

          {/* Right Side: Random Selection + Save button */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Random Select Button (matching DistributionPickerView) */}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRandomSelect}
              disabled={
                isLoading ||
                randomMutation.isPending ||
                isLiveOrCompleted ||
                targetCount <= 0
              }
              className="group/rand h-8.5 sm:h-9 w-8.5 sm:w-auto px-0 sm:px-3 rounded-xl border-border/70 bg-card hover:bg-primary/5 hover:border-primary/40 hover:text-primary text-xs font-bold text-foreground cursor-pointer flex items-center justify-center sm:justify-start gap-1.5 font-headline shrink-0 shadow-2xs transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-card disabled:hover:border-border/70 disabled:hover:text-foreground"
              title={
                selectedIds.length > 0
                  ? "পছন্দ না হলে পুনরায় দৈবচয়ন করুন"
                  : "তালিকা থেকে দৈবচয়নে প্রশ্ন বাছাই করুন"
              }
            >
              {randomMutation.isPending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-primary shrink-0" />
              ) : (
                <Shuffle className="w-3.5 h-3.5 text-primary shrink-0 transition-transform duration-300 group-hover/rand:rotate-45 group-active/rand:rotate-180" />
              )}
              <span className="hidden sm:inline">
                {selectedIds.length > 0 ? "পুনরায় দৈবচয়ন" : "দৈবচয়ন বাছাই"}
              </span>
            </Button>

            <Button
              onClick={handleInitiateSave}
              disabled={
                saveMutation.isPending || isLoading || isLiveOrCompleted
              }
              size="sm"
              className="h-9 px-3.5 sm:px-4 rounded-xl bg-primary hover:bg-primary/95 text-white font-bold text-xs shadow-sm gap-1.5 cursor-pointer active:scale-95"
            >
              {saveMutation.isPending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span className="hidden sm:inline">সংরক্ষণ হচ্ছে...</span>
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" />
                  <span>সংরক্ষণ করুন</span>
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Mobile Slim Target Progress Bar along bottom edge of header */}
        {targetCount > 0 && (
          <div className="md:hidden w-full h-[2.5px] bg-muted/60 relative overflow-hidden">
            <div
              className={cn(
                "h-full transition-all duration-300",
                isTargetMet
                  ? "bg-emerald-500"
                  : isOverTarget
                  ? "bg-amber-500"
                  : "bg-primary",
              )}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        )}
      </header>

      {/* Published / Live Status Warning Banner */}
      {isLiveOrCompleted && (
        <div className="mx-3 sm:mx-6 mt-3 p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/50 flex items-center gap-2.5 text-amber-900 dark:text-amber-200 text-xs shadow-2xs">
          <Lock className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
          <div>
            <h4 className="font-bold text-xs sm:text-sm">
              পরীক্ষাটি বর্তমানে চলমান বা সমাপ্ত অবস্থায় রয়েছে
            </h4>
            <p className="text-[11px] sm:text-xs text-amber-800 dark:text-amber-300">
              পরীক্ষা শুরু হয়ে যাওয়ায় নতুন প্রশ্ন নির্বাচন, পরিবর্তন বা সংরক্ষণ বন্ধ রাখা হয়েছে।
            </p>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      {isLoading ? (
        <div className="flex-1 flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" />
          পরীক্ষার তথ্য লোড হচ্ছে...
        </div>
      ) : (
        <McqPickerPanel
          subjectId={exam?.subjectId ?? undefined}
          selectedIds={selectedIds}
          onChangeSelectedIds={setSelectedIds}
          marksPerQuestion={marksPerQuestion}
          targetCount={targetCount}
        />
      )}

      {/* Floating Action Dock (matching question paper builder) */}
      {selectedIds.length > 0 && (
        <div className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] left-3 right-3 md:left-1/2 md:right-auto md:-translate-x-1/2 bg-card/95 backdrop-blur-xl border border-border/80 shadow-2xl rounded-2xl md:rounded-full p-2.5 md:px-5 md:py-2.5 flex flex-col md:flex-row items-center gap-2.5 md:gap-4 z-50 animate-in slide-in-from-bottom-5 select-none font-solaiman">
          <div className="text-xs md:text-sm font-bold text-foreground flex items-center justify-between w-full md:w-auto px-1 md:px-0">
            <span className="flex items-center gap-1.5">
              <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary font-bold text-xs">
                {toBengaliDigits(selectedIds.length)}টি
              </span>
              <span>প্রশ্ন নির্বাচিত</span>
            </span>
            <span className="text-muted-foreground md:ml-1 font-normal text-[11px] md:text-xs">
              {isTargetMet ? (
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  (নির্ধারিত সংখ্যা পূর্ণ হয়েছে)
                </span>
              ) : isOverTarget ? (
                <span className="text-amber-600 dark:text-amber-400 font-semibold">
                  (+{toBengaliDigits(selectedIds.length - targetCount)}টি অতিরিক্ত)
                </span>
              ) : (
                <span>
                  (প্রয়োজন: আরও {toBengaliDigits(remainingNeeded)}টি)
                </span>
              )}
            </span>
          </div>
          <div className="flex items-center gap-2 w-full md:w-auto">
            <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/40 shrink-0">
              {extraCreditCost > 0
                ? `খরচ: ${toBengaliDigits(extraCreditCost)} ক্রেডিট`
                : refundCreditAmount > 0
                  ? `ফেরত: +${toBengaliDigits(refundCreditAmount)} ক্রেডিট`
                  : "অতিরিক্ত খরচ: ০"}
              {creditQuota !== undefined
                ? ` • ব্যালেন্স: ${toBengaliDigits(creditQuota.balance)}`
                : ""}
            </span>
            <Button
              className="w-full md:w-auto rounded-xl md:rounded-full h-9 bg-primary hover:bg-primary/90 text-primary-foreground font-bold cursor-pointer gap-1.5 text-xs px-5 shrink-0 shadow-xs transition-all active:scale-95"
              disabled={saveMutation.isPending || isLiveOrCompleted}
              onClick={handleInitiateSave}
            >
              {saveMutation.isPending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>সংরক্ষণ করুন</span>
            </Button>
          </div>
        </div>
      )}

      {/* Under-Target Save Confirmation Dialog */}
      <AlertDialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
        <AlertDialogContent className="font-solaiman max-w-md rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold flex items-center gap-2 text-amber-600 dark:text-amber-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              প্রশ্ন সংখ্যা অপূর্ণ রয়েছে
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground leading-relaxed pt-1">
              আপনি নির্ধারিত <strong className="text-foreground">{toBengaliDigits(targetCount)}টি</strong> প্রশ্নের মধ্যে <strong className="text-foreground">{toBengaliDigits(selectedIds.length)}টি</strong> প্রশ্ন নির্বাচন করেছেন (আরও <strong className="text-foreground">{toBengaliDigits(remainingNeeded)}টি</strong> বাকি রয়েছে)।
              <br /><br />
              আপনি কি এই অবস্থাতেই পরীক্ষাটি সংরক্ষণ করতে চান?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-2">
            <AlertDialogCancel className="h-9 rounded-xl text-xs font-semibold cursor-pointer">
              আরও প্রশ্ন বাছাই করুন
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={executeSave}
              className="h-9 rounded-xl text-xs font-bold bg-primary hover:bg-primary/90 text-white cursor-pointer"
            >
              হ্যাঁ, এই অবস্থায় সংরক্ষণ করুন
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
