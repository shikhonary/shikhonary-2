"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import { toast } from "@workspace/ui/components/sonner"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Textarea } from "@workspace/ui/components/textarea"
import { Switch } from "@workspace/ui/components/switch"
import { DatePicker } from "@workspace/ui/components/date-picker"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FileText,
  Loader2,
  Lock,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react"
import {
  QuestionPaperPickerModal,
  type EligibleMcqPaper,
} from "./question-paper-picker-modal"

const toBengaliDigits = (num?: number | string | null): string => {
  if (num === null || num === undefined || num === "") return "০"
  const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"]
  return num
    .toString()
    .split("")
    .map((char) => (/\d/.test(char) ? bengaliDigits[parseInt(char)] : char))
    .join("")
}

function combineDateAndTime(date: Date | undefined, time: string): Date | null {
  if (!date) return null
  const [hoursStr, minutesStr] = time.split(":")
  const hours = Number(hoursStr ?? 0)
  const minutes = Number(minutesStr ?? 0)
  const combined = new Date(date)
  combined.setHours(hours, minutes, 0, 0)
  return combined
}

export function CreateOnlineExamView() {
  const router = useRouter()
  const queryClient = useQueryClient()

  // প্রশ্নপত্র ব্রাউজ মোডাল
  const [browseOpen, setBrowseOpen] = useState(false)
  const [selectedPaper, setSelectedPaper] = useState<EligibleMcqPaper | null>(
    null,
  )

  // সাধারণ ফর্ম (শ্রেণি ও বিষয়)
  const [classId, setClassId] = useState("")
  const [subjectId, setSubjectId] = useState("")
  const [marksPerQuestion, setMarksPerQuestion] = useState(1)

  // পরীক্ষার তথ্য ও সময়সূচি
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [startDate, setStartDate] = useState<Date | undefined>(undefined)
  const [startTime, setStartTime] = useState("09:00")
  const [endDate, setEndDate] = useState<Date | undefined>(undefined)
  const [endTime, setEndTime] = useState("23:59")
  const [durationMinutes, setDurationMinutes] = useState(30)
  const [maxAttempts, setMaxAttempts] = useState(1)
  const [passMarks, setPassMarks] = useState(0)
  const [passcode, setPasscode] = useState("")
  const [negativeMarking, setNegativeMarking] = useState(false)
  const [negativeMarkPerWrong, setNegativeMarkPerWrong] = useState(0.25)
  const [questionDisplayMode, setQuestionDisplayMode] = useState<
    "ONE_BY_ONE" | "ALL_AT_ONCE"
  >("ONE_BY_ONE")
  const [shuffleQuestions, setShuffleQuestions] = useState(true)
  const [shuffleOptions, setShuffleOptions] = useState(true)
  const [requireFullscreen, setRequireFullscreen] = useState(true)
  const [maxTabSwitches, setMaxTabSwitches] = useState(3)
  const [autoSubmitOnViolation, setAutoSubmitOnViolation] = useState(true)
  const [disableCopyPaste, setDisableCopyPaste] = useState(true)
  const [showResultImmediately, setShowResultImmediately] = useState(true)
  const [showCorrectAnswers, setShowCorrectAnswers] = useState(false)
  const [showLeaderboard, setShowLeaderboard] = useState(false)
  const [publishImmediately, setPublishImmediately] = useState(true)

  // অ্যাডভান্সড সেটিংস
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [enableWatermark, setEnableWatermark] = useState(true)
  const [enableDeviceLock, setEnableDeviceLock] = useState(false)
  const [noBacktracking, setNoBacktracking] = useState(false)
  const [restrictToRoster, setRestrictToRoster] = useState(false)
  const [allowedIdentifiersRaw, setAllowedIdentifiersRaw] = useState("")
  const [reqBatchName, setReqBatchName] = useState(false)
  const [reqInstitution, setReqInstitution] = useState(false)
  const [reqGuardianPhone, setReqGuardianPhone] = useState(false)

  // শ্রেণি ও বিষয় তালিকা
  const { data: classesData, isLoading: loadingClasses } = useQuery(
    trpc.academicClass.list.queryOptions({ limit: 100 }),
  )
  const classes = (classesData?.academicClasses ?? []) as Array<{
    id: string
    nameBn: string
    nameEn: string
  }>

  const { data: subjectsData, isLoading: loadingSubjects } = useQuery(
    trpc.academicSubject.list.queryOptions({
      limit: 100,
      classId: classId || undefined,
    }),
  )
  const subjects = (subjectsData?.academicSubjects ?? []) as Array<{
    id: string
    nameBn: string
    nameEn: string
  }>

  const selectedClassObj = classes.find((c) => c.id === classId)
  const selectedSubjectObj = subjects.find((s) => s.id === subjectId)

  const { data: subData } = useQuery({
    ...trpc.subscription.getMySubscription.queryOptions(),
    retry: false,
  })
  const creditQuota = subData?.quotas?.credits

  const createMutation = useMutation(
    trpc.onlineExam.create.mutationOptions({
      onSuccess: (created) => {
        queryClient.invalidateQueries({ queryKey: [["onlineExam"]] })
        queryClient.invalidateQueries({ queryKey: [["credit"]] })
        queryClient.invalidateQueries({ queryKey: [["subscription"]] })
        if (selectedPaper) {
          toast.success("অনলাইন পরীক্ষা সফলভাবে তৈরি হয়েছে!")
          router.push("/online-exam")
        } else {
          toast.success("পরীক্ষা তৈরি হয়েছে! এখন এমসিকিউ প্রশ্ন বাছাই করুন।")
          router.push(`/online-exam/picker/${created.id}`)
        }
      },
      onError: (err) => {
        toast.error(err.message || "অনলাইন পরীক্ষা তৈরি করতে সমস্যা হয়েছে।")
      },
    }),
  )

  const handleSelectPaperFromBrowse = (paper: EligibleMcqPaper) => {
    setSelectedPaper(paper)
    if (!title.trim()) {
      setTitle(paper.title)
    }
    if (paper.timeInMinutes > 0) {
      setDurationMinutes(paper.timeInMinutes)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!title.trim()) {
      toast.error("অনুগ্রহ করে পরীক্ষার শিরোনাম লিখুন।")
      return
    }

    if (!selectedPaper) {
      if (!classId) {
        toast.error("অনুগ্রহ করে শ্রেণি নির্বাচন করুন অথবা প্রশ্নপত্র ব্রাউজ করুন।")
        return
      }
      if (!subjectId) {
        toast.error("অনুগ্রহ করে বিষয় নির্বাচন করুন।")
        return
      }
    }

    const parsedAllowed = allowedIdentifiersRaw
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean)

    if (restrictToRoster && parsedAllowed.length === 0) {
      toast.error("অনুমোদিত রোল/ফোন তালিকা চালু করলে অন্তত একটি নম্বর লিখুন।")
      return
    }

    const parsedStart = combineDateAndTime(startDate, startTime)
    const parsedEnd = combineDateAndTime(endDate, endTime)
    if (parsedStart && parsedEnd && parsedEnd <= parsedStart) {
      toast.error("শেষের তারিখ ও সময় অবশ্যই শুরুর তারিখ ও সময়ের পরে হতে হবে।")
      return
    }

    createMutation.mutate({
      title: title.trim(),
      description: description.trim() || undefined,
      ...(selectedPaper
        ? { questionPaperId: selectedPaper.id }
        : {
            classId,
            className:
              selectedClassObj?.nameBn || selectedClassObj?.nameEn || undefined,
            subjectId,
            marksPerQuestion,
          }),
      startTime: parsedStart,
      endTime: parsedEnd,
      durationMinutes,
      maxAttempts,
      passMarks,
      passcode: passcode.trim() || null,
      negativeMarking,
      negativeMarkPerWrong,
      questionDisplayMode,
      noBacktracking:
        questionDisplayMode === "ONE_BY_ONE" ? noBacktracking : false,
      enableWatermark,
      enableDeviceLock,
      showLeaderboard,
      restrictToRoster,
      allowedIdentifiers: parsedAllowed,
      requiredStudentFields: {
        batchName: reqBatchName,
        institution: reqInstitution,
        guardianPhone: reqGuardianPhone,
      },
      shuffleQuestions,
      shuffleOptions,
      requireFullscreen,
      maxTabSwitches,
      autoSubmitOnViolation,
      disableCopyPaste,
      showResultImmediately,
      showCorrectAnswers,
      publishImmediately,
    })
  }

  const activeMcqCount = selectedPaper ? selectedPaper.mcqCount : 0

  const estimatedTotalMarks = selectedPaper ? selectedPaper.totalMarks : 0

  return (
    <div className="w-full space-y-3.5 md:space-y-8 font-solaiman">
      {/* হেডার অংশ */}
      <div className="flex flex-col gap-2 md:gap-4 md:flex-row md:items-center justify-between pb-2 border-b border-slate-200/80 dark:border-white/[0.08]">
        <div>
          <nav className="mb-1 md:mb-2 flex items-center space-x-2 text-xs text-muted-foreground">
            <Link
              href="/online-exam"
              className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>অনলাইন পরীক্ষা</span>
            </Link>
            <span>/</span>
            <span className="font-semibold text-indigo-600 dark:text-indigo-400">
              নতুন তৈরি
            </span>
          </nav>
          <h1 className="text-lg sm:text-xl md:text-3xl font-bold text-foreground tracking-tight">
            নতুন অনলাইন এমসিকিউ পরীক্ষা প্রণয়ন
          </h1>
          <p className="text-[11px] md:text-sm text-muted-foreground mt-0.5 md:mt-1 leading-snug">
            শ্রেণি ও বিষয় নির্বাচন করে অথবা তৈরিকৃত প্রশ্নপত্র ব্রাউজ করে অ্যান্টি-চিটিং সুবিধাসহ অনলাইন পরীক্ষা তৈরি করুন।
          </p>
        </div>
      </div>

      {/* দ্রুত শুরুর ব্যানার: প্রশ্নপত্র ব্রাউজ করুন */}
      <div className="p-3 md:p-5 rounded-xl md:rounded-2xl bg-gradient-to-r from-indigo-500/10 via-purple-500/5 to-transparent border border-indigo-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 md:gap-4 shadow-xs">
        <div className="flex items-start sm:items-center gap-2.5 md:gap-3.5">
          <div className="size-9 md:size-11 rounded-lg md:rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Bookmark className="w-4 h-4 md:w-5 md:h-5" />
          </div>
          <div>
            <h3 className="font-bold text-xs md:text-base text-foreground flex items-center gap-1.5 md:gap-2 flex-wrap">
              <span>তৈরিকৃত প্রশ্নপত্র দিয়ে দ্রুত শুরু করুন</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-600 text-white shadow-2xs">
                সময় বাঁচান
              </span>
            </h3>
            <p className="text-[11px] md:text-xs text-muted-foreground mt-0.5 leading-snug">
              আপনার পূর্বের তৈরি করা এমসিকিউ প্রশ্নপত্র থেকে এক ক্লিকেই অনলাইন পরীক্ষা তৈরি করুন
            </p>
          </div>
        </div>
        <Button
          type="button"
          onClick={() => setBrowseOpen(true)}
          className="h-8.5 md:h-10 px-3.5 md:px-4 rounded-lg md:rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shrink-0 cursor-pointer shadow-xs gap-1.5 transition-all active:scale-95 w-full sm:w-auto"
        >
          <Sparkles className="w-3.5 h-3.5 md:w-4 md:h-4 text-amber-300" />
          <span>প্রশ্নপত্র ব্রাউজ করুন</span>
        </Button>
      </div>

      {/* একক-পৃষ্ঠার ফর্ম */}
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 md:gap-6 items-start"
      >
        {/* বাম পাশের ২ কলাম: মূল সেকশনসমূহ */}
        <div className="lg:col-span-2 space-y-3.5 md:space-y-6">
          {/* কার্ড ১: প্রাথমিক তথ্য ও প্রশ্ন উৎস */}
          <section className="bg-card rounded-xl md:rounded-2xl border border-slate-200/80 dark:border-white/[0.06] p-3.5 md:p-6 shadow-xs space-y-3 md:space-y-5">
            <div className="flex items-center justify-between gap-2 pb-2 md:pb-3 border-b border-slate-100 dark:border-white/[0.06]">
              <div className="flex items-center gap-2 md:gap-2.5">
                <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <FileText className="w-3.5 h-3.5 md:w-4 md:h-4" />
                </div>
                <div>
                  <h2 className="text-sm md:text-base font-bold text-foreground">
                    পরীক্ষার প্রাথমিক তথ্য ও বিষয় নির্বাচন
                  </h2>
                  <p className="text-[11px] md:text-xs text-muted-foreground">
                    {selectedPaper
                      ? "নির্বাচিত এমসিকিউ প্রশ্নপত্র ব্যবহার করা হচ্ছে"
                      : "শ্রেণি ও বিষয় নির্বাচন করে স্বয়ংক্রিয়ভাবে এমসিকিউ যুক্ত করুন"}
                  </p>
                </div>
              </div>

              {selectedPaper && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setSelectedPaper(null)}
                  className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl"
                >
                  <X className="w-3.5 h-3.5 mr-1" />
                  প্রশ্নপত্র বাতিল
                </Button>
              )}
            </div>

            {selectedPaper ? (
              <div className="rounded-lg md:rounded-xl border border-indigo-200 dark:border-indigo-800/40 bg-indigo-50/50 dark:bg-indigo-950/20 p-3 md:p-4 flex items-center justify-between gap-2.5 md:gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    নির্বাচিত প্রশ্নপত্র
                  </div>
                  <div className="font-bold text-sm text-foreground">
                    {selectedPaper.title}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {selectedPaper.className} •{" "}
                    {toBengaliDigits(selectedPaper.mcqCount)}টি এমসিকিউ •{" "}
                    {toBengaliDigits(selectedPaper.totalMarks)} নম্বর
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setBrowseOpen(true)}
                  className="rounded-xl text-xs shrink-0"
                >
                  পরিবর্তন করুন
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
                <div className="space-y-1.5 md:space-y-2">
                  <Label className="text-xs md:text-sm">শ্রেণি নির্বাচন করুন *</Label>
                  <Select
                    value={classId}
                    onValueChange={(val) => {
                      setClassId(val)
                      setSubjectId("")
                    }}
                  >
                    <SelectTrigger className="w-full h-9 md:h-11 rounded-lg md:rounded-xl border-slate-200 dark:border-white/[0.08] bg-background">
                      <SelectValue
                        placeholder={
                          loadingClasses
                            ? "শ্রেণি লোড হচ্ছে..."
                            : "শ্রেণি বাছাই করুন"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl">
                      {classes.map((cls) => (
                        <SelectItem key={cls.id} value={cls.id}>
                          {cls.nameBn || cls.nameEn}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5 md:space-y-2">
                  <Label className="text-xs md:text-sm">বিষয় নির্বাচন করুন *</Label>
                  <Select
                    value={subjectId}
                    onValueChange={setSubjectId}
                    disabled={!classId}
                  >
                    <SelectTrigger className="w-full h-9 md:h-11 rounded-lg md:rounded-xl border-slate-200 dark:border-white/[0.08] bg-background">
                      <SelectValue
                        placeholder={
                          !classId
                            ? "আগে শ্রেণি নির্বাচন করুন"
                            : loadingSubjects
                              ? "বিষয় লোড হচ্ছে..."
                              : "বিষয় বাছাই করুন"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl">
                      {subjects.map((sub) => (
                        <SelectItem key={sub.id} value={sub.id}>
                          {sub.nameBn || sub.nameEn}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="sm:col-span-2 space-y-1.5 md:space-y-2">
                  <Label htmlFor="marks-per-q" className="text-xs md:text-sm">প্রতি প্রশ্নের নম্বর</Label>
                  <Input
                    id="marks-per-q"
                    type="number"
                    min={0.5}
                    max={10}
                    step="0.5"
                    value={marksPerQuestion}
                    onChange={(e) =>
                      setMarksPerQuestion(Number(e.target.value) || 1)
                    }
                    className="h-9 md:h-11 rounded-lg md:rounded-xl border-slate-200 dark:border-white/[0.08]"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
              <div className="space-y-1.5 md:space-y-2">
                <Label htmlFor="exam-title" className="text-xs md:text-sm">পরীক্ষার শিরোনাম *</Label>
                <Input
                  id="exam-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="যেমন: পদার্থবিজ্ঞান ৩য় অধ্যায় মূল্যায়ন"
                  className="h-9 md:h-11 rounded-lg md:rounded-xl border-slate-200 dark:border-white/[0.08]"
                  required
                />
              </div>

              <div className="space-y-1.5 md:space-y-2">
                <Label htmlFor="exam-passcode" className="flex items-center gap-1.5 text-xs md:text-sm">
                  <Lock className="w-3.5 h-3.5 text-muted-foreground" />
                  প্রবেশ পাসকোড (ঐচ্ছিক)
                </Label>
                <Input
                  id="exam-passcode"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="খালি রাখলে যে কেউ লিংক দিয়ে ঢুকতে পারবে"
                  className="h-9 md:h-11 rounded-lg md:rounded-xl border-slate-200 dark:border-white/[0.08]"
                />
              </div>
            </div>

            <div className="space-y-1.5 md:space-y-2">
              <Label htmlFor="exam-description" className="text-xs md:text-sm">নির্দেশনা / বিবরণ (ঐচ্ছিক)</Label>
              <Textarea
                id="exam-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="পরীক্ষার্থীদের জন্য বিশেষ কোনো নির্দেশনা থাকলে লিখুন..."
                className="rounded-lg md:rounded-xl border-slate-200 dark:border-white/[0.08] min-h-[68px] md:min-h-[84px]"
              />
            </div>
          </section>

          {/* কার্ড ২: সময়সূচি, সময়কাল ও নম্বর বণ্টন */}
          <section className="bg-card rounded-xl md:rounded-2xl border border-slate-200/80 dark:border-white/[0.06] p-3.5 md:p-6 shadow-xs space-y-3 md:space-y-5">
            <div className="flex items-center gap-2 md:gap-2.5 pb-2 md:pb-3 border-b border-slate-100 dark:border-white/[0.06]">
              <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Clock className="w-3.5 h-3.5 md:w-4 md:h-4" />
              </div>
              <div>
                <h2 className="text-sm md:text-base font-bold text-foreground">
                  সময়সূচি ও নম্বর বণ্টন
                </h2>
                <p className="text-[11px] md:text-xs text-muted-foreground">
                  পরীক্ষা শুরুর সময়সীমা, প্রশ্ন প্রদর্শন ধরন ও মূল্যায়ন নিয়ম নির্ধারণ করুন
                </p>
              </div>
            </div>

            {/* শ্যাডসিএন DatePicker দিয়ে সময়সীমা */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
              <div className="space-y-1.5 md:space-y-2">
                <Label className="text-xs md:text-sm">শুরুর তারিখ ও সময় (ঐচ্ছিক)</Label>
                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <DatePicker
                      date={startDate}
                      setDate={setStartDate}
                      placeholder="শুরুর তারিখ বাছাই করুন"
                      className="h-9 md:h-11 rounded-lg md:rounded-xl text-xs md:text-sm px-2.5 md:px-3.5"
                    />
                  </div>
                  <Input
                    type="time"
                    value={startTime}
                    disabled={!startDate}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-28 md:w-32 h-9 md:h-11 rounded-lg md:rounded-xl border-slate-200 dark:border-white/[0.08]"
                  />
                </div>
              </div>

              <div className="space-y-1.5 md:space-y-2">
                <Label className="text-xs md:text-sm">শেষের তারিখ ও সময় (ঐচ্ছিক)</Label>
                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <DatePicker
                      date={endDate}
                      setDate={setEndDate}
                      placeholder="শেষের তারিখ বাছাই করুন"
                      className="h-9 md:h-11 rounded-lg md:rounded-xl text-xs md:text-sm px-2.5 md:px-3.5"
                    />
                  </div>
                  <Input
                    type="time"
                    value={endTime}
                    disabled={!endDate}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-28 md:w-32 h-9 md:h-11 rounded-lg md:rounded-xl border-slate-200 dark:border-white/[0.08]"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 md:gap-4">
              <div className="space-y-1.5 md:space-y-2">
                <Label htmlFor="exam-duration" className="text-xs md:text-sm">সময়কাল (মিনিট)</Label>
                <Input
                  id="exam-duration"
                  type="number"
                  min={1}
                  max={360}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value) || 30)}
                  className="h-9 md:h-11 rounded-lg md:rounded-xl border-slate-200 dark:border-white/[0.08]"
                />
              </div>

              <div className="space-y-1.5 md:space-y-2">
                <Label htmlFor="exam-max-attempts" className="text-xs md:text-sm">সর্বোচ্চ অংশগ্রহণ</Label>
                <Input
                  id="exam-max-attempts"
                  type="number"
                  min={1}
                  max={10}
                  value={maxAttempts}
                  onChange={(e) => setMaxAttempts(Number(e.target.value) || 1)}
                  className="h-9 md:h-11 rounded-lg md:rounded-xl border-slate-200 dark:border-white/[0.08]"
                />
              </div>

              <div className="space-y-1.5 md:space-y-2">
                <Label htmlFor="exam-pass-marks" className="text-xs md:text-sm">পাস নম্বর</Label>
                <Input
                  id="exam-pass-marks"
                  type="number"
                  min={0}
                  step="0.5"
                  value={passMarks}
                  onChange={(e) => setPassMarks(Number(e.target.value) || 0)}
                  className="h-9 md:h-11 rounded-lg md:rounded-xl border-slate-200 dark:border-white/[0.08]"
                />
              </div>

              <div className="space-y-1.5 md:space-y-2">
                <Label htmlFor="exam-neg-mark" className="text-xs md:text-sm">ভুল উত্তরে কাটা নম্বর</Label>
                <Input
                  id="exam-neg-mark"
                  type="number"
                  min={0}
                  max={10}
                  step="0.25"
                  disabled={!negativeMarking}
                  value={negativeMarkPerWrong}
                  onChange={(e) =>
                    setNegativeMarkPerWrong(Number(e.target.value) || 0)
                  }
                  className="h-9 md:h-11 rounded-lg md:rounded-xl border-slate-200 dark:border-white/[0.08]"
                />
              </div>
            </div>

            <div className="space-y-1.5 md:space-y-2">
              <Label className="text-xs md:text-sm">প্রশ্ন প্রদর্শন ধরন</Label>
              <Select
                value={questionDisplayMode}
                onValueChange={(val) =>
                  setQuestionDisplayMode(val as "ONE_BY_ONE" | "ALL_AT_ONCE")
                }
              >
                <SelectTrigger className="w-full h-9 md:h-11 rounded-lg md:rounded-xl border-slate-200 dark:border-white/[0.08] bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="ONE_BY_ONE">
                    একটি করে প্রশ্ন (পর্যায়ক্রমে)
                  </SelectItem>
                  <SelectItem value="ALL_AT_ONCE">
                    সব প্রশ্ন একসাথে (স্ক্রলযোগ্য তালিকা)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 md:gap-3 text-xs md:text-sm pt-0.5 md:pt-1">
              <div className="flex items-center justify-between rounded-lg md:rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-muted/20 p-2.5 md:p-3">
                <span>নেগেটিভ মার্কিং</span>
                <Switch
                  checked={negativeMarking}
                  onCheckedChange={setNegativeMarking}
                />
              </div>

              <div className="flex items-center justify-between rounded-lg md:rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-muted/20 p-2.5 md:p-3">
                <span>তাৎক্ষণিক ফলাফল</span>
                <Switch
                  checked={showResultImmediately}
                  onCheckedChange={setShowResultImmediately}
                />
              </div>

              <div className="flex items-center justify-between rounded-lg md:rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-muted/20 p-2.5 md:p-3">
                <span>সঠিক উত্তর দেখানো</span>
                <Switch
                  checked={showCorrectAnswers}
                  onCheckedChange={setShowCorrectAnswers}
                />
              </div>

              <div className="flex items-center justify-between rounded-lg md:rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-muted/20 p-2.5 md:p-3">
                <span>লিডারবোর্ড / র‍্যাংক</span>
                <Switch
                  checked={showLeaderboard}
                  onCheckedChange={setShowLeaderboard}
                />
              </div>
            </div>
          </section>

          {/* কার্ড ৩: অ্যান্টি-চিটিং ও পরীক্ষা নিরাপত্তা */}
          <section className="bg-card rounded-xl md:rounded-2xl border border-slate-200/80 dark:border-white/[0.06] p-3.5 md:p-6 shadow-xs space-y-3 md:space-y-5">
            <div className="flex items-center gap-2 md:gap-2.5 pb-2 md:pb-3 border-b border-slate-100 dark:border-white/[0.06]">
              <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-3.5 h-3.5 md:w-4 md:h-4" />
              </div>
              <div>
                <h2 className="text-sm md:text-base font-bold text-foreground">
                  অ্যান্টি-চিটিং ও পরীক্ষা নিরাপত্তা
                </h2>
                <p className="text-[11px] md:text-xs text-muted-foreground">
                  নকল প্রতিরোধে প্রশ্ন রদবদল, ফুলস্ক্রিন লক ও ট্যাব-সুইচ সীমা নির্ধারণ করুন
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 md:gap-3 text-xs md:text-sm">
              <div className="flex items-center justify-between rounded-lg md:rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-muted/20 p-2.5 md:p-3.5">
                <div>
                  <div className="font-medium">প্রশ্ন এলোমেলো করুন</div>
                  <div className="text-xs text-muted-foreground">
                    প্রতি শিক্ষার্থীর জন্য ভিন্ন ক্রম
                  </div>
                </div>
                <Switch
                  checked={shuffleQuestions}
                  onCheckedChange={setShuffleQuestions}
                />
              </div>

              <div className="flex items-center justify-between rounded-lg md:rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-muted/20 p-2.5 md:p-3.5">
                <div>
                  <div className="font-medium">অপশন এলোমেলো করুন</div>
                  <div className="text-xs text-muted-foreground">
                    অপশনের (ক/খ/গ/ঘ) ক্রম পরিবর্তন
                  </div>
                </div>
                <Switch
                  checked={shuffleOptions}
                  onCheckedChange={setShuffleOptions}
                />
              </div>

              <div className="flex items-center justify-between rounded-lg md:rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-muted/20 p-2.5 md:p-3.5">
                <div>
                  <div className="font-medium">বাধ্যতামূলক ফুলস্ক্রিন</div>
                  <div className="text-xs text-muted-foreground">
                    ফুলস্ক্রিন ছাড়া পরীক্ষা চলবে না
                  </div>
                </div>
                <Switch
                  checked={requireFullscreen}
                  onCheckedChange={setRequireFullscreen}
                />
              </div>

              <div className="flex items-center justify-between rounded-lg md:rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-muted/20 p-2.5 md:p-3.5">
                <div>
                  <div className="font-medium">কপি-পেস্ট ও রাইট-ক্লিক বন্ধ</div>
                  <div className="text-xs text-muted-foreground">
                    প্রশ্ন কপি ও ডেভ-টুলস প্রতিরোধ
                  </div>
                </div>
                <Switch
                  checked={disableCopyPaste}
                  onCheckedChange={setDisableCopyPaste}
                />
              </div>

              <div className="flex items-center justify-between rounded-lg md:rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-muted/20 p-2.5 md:p-3.5">
                <div>
                  <div className="font-medium">সীমা ছাড়ালে স্বয়ংক্রিয় জমা</div>
                  <div className="text-xs text-muted-foreground">
                    ট্যাব পরিবর্তন সীমা পূর্ণ হলে অটো-সাবমিট
                  </div>
                </div>
                <Switch
                  checked={autoSubmitOnViolation}
                  onCheckedChange={setAutoSubmitOnViolation}
                />
              </div>

              <div className="flex items-center justify-between rounded-lg md:rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-muted/20 p-2.5 md:p-3.5">
                <div>
                  <div className="font-medium">সর্বোচ্চ ট্যাব সুইচ সীমা</div>
                  <div className="text-xs text-muted-foreground">
                    ০ দিলে শুধুমাত্র লগ সংরক্ষণ হবে
                  </div>
                </div>
                <Input
                  type="number"
                  min={0}
                  max={20}
                  className="w-16 h-8 md:h-9 text-center rounded-lg text-xs md:text-sm"
                  value={maxTabSwitches}
                  onChange={(e) => setMaxTabSwitches(Number(e.target.value) || 0)}
                />
              </div>
            </div>
          </section>

          {/* কার্ড ৪: কলাপসিবল অ্যাডভান্সড অ্যাক্সেস ও নিরাপত্তা সেটিংস */}
          <section className="bg-card rounded-xl md:rounded-2xl border border-slate-200/80 dark:border-white/[0.06] p-3.5 md:p-6 shadow-xs space-y-3 md:space-y-4">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="w-full flex items-center justify-between text-left"
            >
              <div className="flex items-center gap-2 md:gap-2.5">
                <div className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-slate-100 dark:bg-white/[0.08] text-foreground flex items-center justify-center shrink-0">
                  <SlidersHorizontal className="w-3.5 h-3.5 md:w-4 md:h-4" />
                </div>
                <div>
                  <h2 className="text-sm md:text-base font-bold text-foreground">
                    অ্যাডভান্সড অ্যাক্সেস ও অতিরিক্ত নিরাপত্তা সেটিংস
                  </h2>
                  <p className="text-[11px] md:text-xs text-muted-foreground">
                    ওয়াটারমার্ক, ডিভাইস লক, অনুমোদিত রোল তালিকা এবং শিক্ষার্থীর অতিরিক্ত তথ্য
                  </p>
                </div>
              </div>
              {showAdvanced ? (
                <ChevronUp className="w-5 h-5 text-muted-foreground shrink-0" />
              ) : (
                <ChevronDown className="w-5 h-5 text-muted-foreground shrink-0" />
              )}
            </button>

            {showAdvanced && (
              <div className="space-y-3 md:space-y-5 pt-2.5 md:pt-3 border-t border-slate-100 dark:border-white/[0.06]">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 md:gap-3 text-xs md:text-sm">
                  <div className="flex items-center justify-between rounded-lg md:rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-muted/20 p-2.5 md:p-3.5">
                    <div>
                      <div className="font-medium">স্ক্রিন ওয়াটারমার্ক</div>
                      <div className="text-xs text-muted-foreground">
                        নাম ও রোল প্রদর্শন
                      </div>
                    </div>
                    <Switch
                      checked={enableWatermark}
                      onCheckedChange={setEnableWatermark}
                    />
                  </div>

                  <div className="flex items-center justify-between rounded-lg md:rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-muted/20 p-2.5 md:p-3.5">
                    <div>
                      <div className="font-medium">ডিভাইস / ব্রাউজার লক</div>
                      <div className="text-xs text-muted-foreground">
                        এক ডিভাইসে ১ বারই জমা
                      </div>
                    </div>
                    <Switch
                      checked={enableDeviceLock}
                      onCheckedChange={setEnableDeviceLock}
                    />
                  </div>

                  <div className="flex items-center justify-between rounded-lg md:rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-muted/20 p-2.5 md:p-3.5">
                    <div>
                      <div className="font-medium">পেছনে ফেরা বন্ধ</div>
                      <div className="text-xs text-muted-foreground">
                        {questionDisplayMode === "ALL_AT_ONCE"
                          ? "একটি করে প্রশ্নে প্রযোজ্য"
                          : "উত্তর দিলে লক হবে"}
                      </div>
                    </div>
                    <Switch
                      disabled={questionDisplayMode === "ALL_AT_ONCE"}
                      checked={
                        questionDisplayMode === "ONE_BY_ONE"
                          ? noBacktracking
                          : false
                      }
                      onCheckedChange={setNoBacktracking}
                    />
                  </div>
                </div>

                {/* অনুমোদিত রোল তালিকা */}
                <div className="space-y-2 md:space-y-3 rounded-lg md:rounded-xl border border-slate-200/80 dark:border-white/[0.06] p-3 md:p-4 bg-muted/10">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium text-xs md:text-sm">
                        নির্দিষ্ট রোল / ফোন নম্বরে সীমাবদ্ধ রাখুন
                      </div>
                      <div className="text-xs text-muted-foreground">
                        চালু করলে শুধুমাত্র নিচের তালিকার শিক্ষার্থীরাই পরীক্ষা দিতে পারবে
                      </div>
                    </div>
                    <Switch
                      checked={restrictToRoster}
                      onCheckedChange={setRestrictToRoster}
                    />
                  </div>

                  {restrictToRoster && (
                    <Textarea
                      value={allowedIdentifiersRaw}
                      onChange={(e) => setAllowedIdentifiersRaw(e.target.value)}
                      placeholder="প্রতি লাইনে বা কমা (,) দিয়ে রোল নম্বর অথবা মোবাইল নম্বর লিখুন। যেমন:&#10;1001, 1002, 01711000000"
                      className="rounded-lg md:rounded-xl min-h-[72px] md:min-h-[90px] text-xs md:text-sm"
                    />
                  )}
                </div>

                {/* শিক্ষার্থীর অতিরিক্ত তথ্য */}
                <div className="space-y-2 md:space-y-2.5">
                  <Label className="text-xs md:text-sm">
                    পরীক্ষা শুরুর আগে শিক্ষার্থীর অতিরিক্ত তথ্য (বাধ্যতামূলক)
                  </Label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 md:gap-3 text-xs md:text-sm">
                    <div className="flex items-center justify-between rounded-lg md:rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-muted/20 p-2.5 md:p-3">
                      <span>ব্যাচের নাম</span>
                      <Switch
                        checked={reqBatchName}
                        onCheckedChange={setReqBatchName}
                      />
                    </div>
                    <div className="flex items-center justify-between rounded-lg md:rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-muted/20 p-2.5 md:p-3">
                      <span>প্রতিষ্ঠানের নাম</span>
                      <Switch
                        checked={reqInstitution}
                        onCheckedChange={setReqInstitution}
                      />
                    </div>
                    <div className="flex items-center justify-between rounded-lg md:rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-muted/20 p-2.5 md:p-3">
                      <span>অভিভাবকের ফোন</span>
                      <Switch
                        checked={reqGuardianPhone}
                        onCheckedChange={setReqGuardianPhone}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* ডান পাশের স্টিকি কলাম: সারসংক্ষেপ ও প্রকাশনা */}
        <aside className="lg:sticky lg:top-6 space-y-3.5 md:space-y-5">
          <div className="bg-card rounded-xl md:rounded-2xl border border-slate-200/80 dark:border-white/[0.06] p-3.5 md:p-6 shadow-xs space-y-3 md:space-y-5">
            <div className="flex items-center gap-2 font-bold text-sm md:text-base pb-2 md:pb-3 border-b border-slate-100 dark:border-white/[0.06]">
              <Sparkles className="w-4 h-4 text-primary" />
              <span>পরীক্ষার সারসংক্ষেপ</span>
            </div>

            <div className="space-y-2 md:space-y-3 text-xs md:text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">উৎস</span>
                <span className="font-semibold text-right max-w-[180px] truncate">
                  {selectedPaper
                    ? selectedPaper.title
                    : selectedSubjectObj
                      ? `${selectedClassObj?.nameBn || selectedClassObj?.nameEn || ""} • ${selectedSubjectObj.nameBn || selectedSubjectObj.nameEn}`
                      : "নির্বাচিত নয়"}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">মোট প্রশ্ন</span>
                <span className="font-semibold">
                  {toBengaliDigits(activeMcqCount)}টি এমসিকিউ
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">পূর্ণমান</span>
                <span className="font-semibold">
                  {toBengaliDigits(estimatedTotalMarks)} নম্বর
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">সময়কাল</span>
                <span className="font-semibold">
                  {toBengaliDigits(durationMinutes)} মিনিট
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">প্রবেশাধিকার</span>
                <span className="font-semibold">
                  {passcode.trim() ? "পাসকোড সুরক্ষিত" : "খোলা লিংক"}
                </span>
              </div>

              <div className="rounded-lg md:rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-800/40 p-2.5 md:p-3 space-y-1 md:space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-amber-800 dark:text-amber-300 font-medium">
                    বর্তমান ব্যালেন্স
                  </span>
                  <span className="font-bold text-amber-900 dark:text-amber-200">
                    {creditQuota !== undefined
                      ? `${toBengaliDigits(creditQuota.balance)} ক্রেডিট`
                      : "লোড হচ্ছে..."}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-amber-700 dark:text-amber-400">
                  <span>নতুন প্রশ্ন ফি</span>
                  <span className="font-semibold">
                    {selectedPaper
                      ? "০ ক্রেডিট (প্রশ্নপত্র থেকে)"
                      : "১ ক্রেডিট / MCQ"}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-2.5 md:pt-3 border-t border-slate-100 dark:border-white/[0.06] space-y-2 md:space-y-3">
              <div className="flex items-center justify-between rounded-lg md:rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-muted/20 p-2.5 md:p-3 text-xs md:text-sm">
                <span className="font-medium">এখনই লাইভ প্রকাশ করুন</span>
                <Switch
                  checked={publishImmediately}
                  onCheckedChange={setPublishImmediately}
                />
              </div>

              <Button
                type="submit"
                disabled={createMutation.isPending}
                className="w-full h-9.5 md:h-11 rounded-xl md:rounded-2xl bg-primary hover:bg-primary/95 text-white font-bold text-xs md:text-sm shadow-md shadow-primary/25 transition-all active:scale-95"
              >
                {createMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    তৈরি হচ্ছে...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="mr-2 h-4 w-4" />
                    {publishImmediately
                      ? "তৈরি ও লাইভ প্রকাশ করুন"
                      : "ড্রাফট হিসেবে সংরক্ষণ করুন"}
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="outline"
                asChild
                className="w-full h-9 md:h-10 rounded-lg md:rounded-xl text-xs md:text-sm"
              >
                <Link href="/online-exam">বাতিল করুন</Link>
              </Button>
            </div>
          </div>
        </aside>
      </form>

      {/* প্রশ্নপত্র ব্রাউজ মোডাল */}
      <QuestionPaperPickerModal
        open={browseOpen}
        onOpenChange={setBrowseOpen}
        selectedPaperId={selectedPaper?.id}
        onSelect={handleSelectPaperFromBrowse}
      />
    </div>
  )
}
