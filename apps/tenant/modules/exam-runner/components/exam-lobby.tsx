"use client"

import { useEffect, useState } from "react"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Badge } from "@workspace/ui/components/badge"
import { Checkbox } from "@workspace/ui/components/checkbox"
import {
  AlertTriangle,
  Award,
  BookOpen,
  Clock,
  Globe,
  HelpCircle,
  Loader2,
  Lock,
  PlayCircle,
  RotateCcw,
  ShieldCheck,
  StopCircle,
  UserCheck,
} from "lucide-react"
import {
  type ExamLobbyData,
  formatDurationBn,
  formatSecondsBn,
  toBengaliDigits,
} from "./exam-runner-shared"

interface SavedSessionResume {
  studentName: string
  studentIdentifier: string
}

interface ExamLobbyProps {
  lobbyData: ExamLobbyData
  isStarting: boolean
  savedResume?: SavedSessionResume | null
  onResumePrevious?: () => void
  onDiscardResume?: () => void
  onStart: (values: {
    studentName: string
    studentIdentifier: string
    batchName?: string
    institution?: string
    guardianPhone?: string
    passcode?: string
  }) => void
}

export function ExamLobby({
  lobbyData,
  isStarting,
  savedResume,
  onResumePrevious,
  onDiscardResume,
  onStart,
}: ExamLobbyProps) {
  const { tenant, exam } = lobbyData

  const [studentName, setStudentName] = useState("")
  const [studentIdentifier, setStudentIdentifier] = useState("")
  const [batchName, setBatchName] = useState("")
  const [institution, setInstitution] = useState("")
  const [guardianPhone, setGuardianPhone] = useState("")
  const [passcode, setPasscode] = useState("")
  const [agreedRules, setAgreedRules] = useState(false)
  const [nowMs, setNowMs] = useState(() => Date.now())

  const startMs = exam.startTime ? new Date(exam.startTime).getTime() : null
  const endMs = exam.endTime ? new Date(exam.endTime).getTime() : null

  const isScheduledWaiting = Boolean(startMs && startMs > nowMs)
  const isEnded =
    exam.status === "ENDED" || Boolean(endMs && endMs <= nowMs)

  // Live countdown ticker when scheduled or when end time is approaching
  useEffect(() => {
    if (!isScheduledWaiting) return
    const timer = setInterval(() => {
      setNowMs(Date.now())
    }, 1000)
    return () => clearInterval(timer)
  }, [isScheduledWaiting])

  const secondsUntilStart =
    startMs && startMs > nowMs
      ? Math.max(0, Math.floor((startMs - nowMs) / 1000))
      : 0

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (isScheduledWaiting || isEnded || !agreedRules) return
    onStart({
      studentName: studentName.trim(),
      studentIdentifier: studentIdentifier.trim(),
      batchName: batchName.trim() || undefined,
      institution: institution.trim() || undefined,
      guardianPhone: guardianPhone.trim() || undefined,
      passcode: passcode.trim() || undefined,
    })
  }

  return (
    <div className="flex-1 bg-background text-foreground py-6 sm:py-10 px-4 flex flex-col items-center justify-center font-solaiman">
      <div className="max-w-2xl w-full space-y-5">
        {/* Institution Header Strip */}
        <div className="bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.06] shadow-xs p-5 sm:p-6">
          <div className="flex items-start gap-3.5">
            <div className="shrink-0 w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-primary/10 border border-indigo-100/80 dark:border-primary/20 flex items-center justify-center text-indigo-600 dark:text-primary shadow-2xs">
              <Globe className="w-6 h-6 stroke-[1.8]" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="text-xs font-bold text-primary font-headline">
                {tenant.nameBn || tenant.name}
              </div>
              <h1 className="text-xl sm:text-2xl font-bold font-headline text-foreground leading-snug">
                {exam.title}
              </h1>
              {exam.description && (
                <p className="text-xs sm:text-sm text-muted-foreground font-body leading-relaxed">
                  {exam.description}
                </p>
              )}
            </div>
          </div>

          {/* Badges / Quick Metrics */}
          <div className="flex flex-wrap items-center gap-2 pt-4 mt-4 border-t border-slate-100 dark:border-white/[0.06]">
            {exam.className && (
              <Badge
                variant="outline"
                className="rounded-lg px-2.5 py-0.5 border border-indigo-200 dark:border-indigo-800/40 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-semibold font-headline gap-1"
              >
                <BookOpen className="w-3 h-3" />
                {exam.className}
              </Badge>
            )}
            <Badge
              variant="outline"
              className="rounded-lg px-2.5 py-0.5 bg-muted/40 border-border/60 text-foreground text-xs font-semibold font-headline gap-1"
            >
              <HelpCircle className="w-3 h-3 text-primary" />
              {toBengaliDigits(exam.questionCount)}টি বহুনির্বাচনি
            </Badge>
            <Badge
              variant="outline"
              className="rounded-lg px-2.5 py-0.5 bg-muted/40 border-border/60 text-foreground text-xs font-semibold font-headline gap-1"
            >
              <Award className="w-3 h-3 text-emerald-600" />
              পূর্ণমান: {toBengaliDigits(exam.totalMarks)} (পাস:{" "}
              {toBengaliDigits(exam.passMarks)})
            </Badge>
            <Badge
              variant="outline"
              className="rounded-lg px-2.5 py-0.5 bg-muted/40 border-border/60 text-foreground text-xs font-semibold font-headline gap-1"
            >
              <Clock className="w-3 h-3 text-amber-600" />
              সময়: {formatDurationBn(exam.durationMinutes)}
            </Badge>
            {exam.negativeMarking && (
              <Badge
                variant="outline"
                className="rounded-lg px-2.5 py-0.5 border-rose-200 dark:border-rose-800/40 bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 text-xs font-semibold font-headline"
              >
                ভুল উত্তরে -{toBengaliDigits(exam.negativeMarkPerWrong)} কর্তন
              </Badge>
            )}
            {exam.restrictToRoster && (
              <Badge
                variant="outline"
                className="rounded-lg px-2.5 py-0.5 border-amber-200 dark:border-amber-800/40 bg-amber-50/70 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 text-xs font-semibold font-headline gap-1"
              >
                <UserCheck className="w-3 h-3" />
                নির্ধারিত তালিকাভুক্ত
              </Badge>
            )}
          </div>
        </div>

        {/* Resume Previous In-Progress Session Banner */}
        {savedResume && !isEnded && !isScheduledWaiting && onResumePrevious && (
          <div className="bg-card rounded-2xl border border-emerald-500/35 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-sm font-bold font-headline text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>অসমাপ্ত পরীক্ষা পুনরায় শুরু করুন</span>
              </div>
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-body">
                পরীক্ষার্থী: <strong>{savedResume.studentName}</strong> (
                {savedResume.studentIdentifier}) — আপনার পূর্বের উত্তরসমূহ সংরক্ষিত আছে।
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {onDiscardResume && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={onDiscardResume}
                  className="h-9 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  বাতিল
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                disabled={isStarting}
                onClick={onResumePrevious}
                className="h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-1.5 font-headline cursor-pointer"
              >
                <PlayCircle className="w-4 h-4" />
                <span>চলমান পরীক্ষা চালিয়ে যান</span>
              </Button>
            </div>
          </div>
        )}

        {/* Scheduled Countdown Notice OR Ended Notice OR Registration Form */}
        {isEnded ? (
          <div className="bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.06] shadow-xs p-8 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-muted mx-auto flex items-center justify-center text-muted-foreground">
              <StopCircle className="w-7 h-7" />
            </div>
            <h2 className="text-lg font-bold font-headline text-foreground">
              পরীক্ষার সময়সীমা সমাপ্ত হয়েছে
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto font-body">
              এই অনলাইন পরীক্ষাটি ইতিমধ্যেই শেষ হয়ে গেছে। নতুন করে আর অংশগ্রহণ করা যাবে না।
            </p>
          </div>
        ) : isScheduledWaiting ? (
          <div className="bg-card rounded-2xl border border-indigo-200/80 dark:border-indigo-800/40 shadow-xs p-6 sm:p-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-primary/10 border border-indigo-100 dark:border-primary/20 mx-auto flex items-center justify-center text-primary">
              <Clock className="w-7 h-7 animate-pulse" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-bold font-headline text-foreground">
                পরীক্ষা শুরু হতে বাকি
              </h2>
              <p className="text-xs text-muted-foreground font-body">
                নির্ধারিত সময় পূর্ণ হলে স্বয়ংক্রিয়ভাবে প্রবেশ ফর্ম উন্মুক্ত হবে
              </p>
            </div>
            <div className="inline-flex items-center justify-center px-6 py-3 rounded-2xl bg-indigo-50 dark:bg-primary/10 border border-indigo-200/70 dark:border-primary/20 font-mono text-2xl sm:text-3xl font-bold text-primary tracking-wider">
              {formatSecondsBn(secondsUntilStart)}
            </div>
            {exam.startTime && (
              <p className="text-xs text-muted-foreground font-body">
                শুরুর নির্ধারিত সময়:{" "}
                <strong className="text-foreground">
                  {new Date(exam.startTime).toLocaleString("bn-BD", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </strong>
              </p>
            )}
          </div>
        ) : (
          <div className="bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.06] shadow-xs p-5 sm:p-6 space-y-5">
            {/* Security & Delivery Rules Box */}
            <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-muted/25 p-4 space-y-2.5">
              <div className="font-bold flex items-center gap-2 text-sm font-headline text-foreground">
                <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
                <span>পরীক্ষার নিয়মাবলি ও নিরাপত্তা নির্দেশনা</span>
              </div>
              <ul className="space-y-1.5 text-xs text-muted-foreground font-body list-disc pl-5">
                <li>
                  প্রশ্ন প্রদর্শন পদ্ধতি:{" "}
                  <strong className="text-foreground">
                    {exam.questionDisplayMode === "ALL_AT_ONCE"
                      ? "সব প্রশ্ন একসাথে"
                      : "একটি করে প্রশ্ন"}
                  </strong>
                  {exam.questionDisplayMode === "ONE_BY_ONE" &&
                    exam.noBacktracking &&
                    " (পূর্ববর্তী প্রশ্নে ফিরে যাওয়া যাবে না)"}
                </li>
                {exam.requireFullscreen && (
                  <li>
                    পরীক্ষাটি <strong className="text-foreground">পূর্ণ-পর্দা মোডে</strong> পরিচালিত হবে। পর্দা থেকে বের হওয়া নিয়ম ভঙ্গ হিসেবে নথিভুক্ত হবে।
                  </li>
                )}
                {exam.maxTabSwitches > 0 && (
                  <li>
                    ট্যাব বা উইন্ডো পরিবর্তন পর্যবেক্ষণ করা হবে। সর্বোচ্চ{" "}
                    <strong className="text-foreground">
                      {toBengaliDigits(exam.maxTabSwitches)} বার
                    </strong>{" "}
                    সীমা অতিক্রম করলে{" "}
                    {exam.autoSubmitOnViolation
                      ? "পরীক্ষা স্বয়ংক্রিয়ভাবে জমা হয়ে যাবে।"
                      : "শিক্ষকের কাছে সতর্কতা প্রেরিত হবে।"}
                  </li>
                )}
                {exam.disableCopyPaste && (
                  <li>প্রশ্ন কপি-পেস্ট, রাইট-ক্লিক এবং ডেভেলপার টুল ব্যবহার সম্পূর্ণ নিষিদ্ধ।</li>
                )}
                {exam.enableDeviceLock && (
                  <li>প্রতিটি ডিভাইস থেকে কেবল একবারই পরীক্ষা জমা দেওয়া যাবে।</li>
                )}
                <li>
                  ফলাফল:{" "}
                  {exam.showResultImmediately
                    ? "পরীক্ষা জমা দেওয়ার সাথে সাথেই নম্বর দেখতে পারবেন।"
                    : "পরীক্ষা শেষে শিক্ষক ফলাফল প্রকাশ করবেন।"}
                </li>
              </ul>
            </div>

            {/* Identity Verification Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="student-name" className="text-xs font-bold font-headline">
                    শিক্ষার্থীর পূর্ণ নাম <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="student-name"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="আপনার পূর্ণ নাম লিখুন"
                    className="h-11 rounded-xl border-slate-200 dark:border-white/[0.08] bg-background font-body text-sm"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="student-id" className="text-xs font-bold font-headline">
                    রোল নম্বর / মোবাইল / ইমেইল{" "}
                    <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="student-id"
                    value={studentIdentifier}
                    onChange={(e) => setStudentIdentifier(e.target.value)}
                    placeholder="যেমন: ১০৪২ বা 017XXXXXXXX"
                    className="h-11 rounded-xl border-slate-200 dark:border-white/[0.08] bg-background font-body text-sm"
                    required
                  />
                </div>

                {exam.requiredStudentFields.batchName && (
                  <div className="space-y-1.5">
                    <Label htmlFor="student-batch" className="text-xs font-bold font-headline">
                      ব্যাচের নাম <span className="text-rose-500">*</span>
                    </Label>
                    <Input
                      id="student-batch"
                      value={batchName}
                      onChange={(e) => setBatchName(e.target.value)}
                      placeholder="আপনার ব্যাচের নাম লিখুন"
                      className="h-11 rounded-xl border-slate-200 dark:border-white/[0.08] bg-background font-body text-sm"
                      required
                    />
                  </div>
                )}

                {exam.requiredStudentFields.institution && (
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="student-institution"
                      className="text-xs font-bold font-headline"
                    >
                      শিক্ষাপ্রতিষ্ঠানের নাম <span className="text-rose-500">*</span>
                    </Label>
                    <Input
                      id="student-institution"
                      value={institution}
                      onChange={(e) => setInstitution(e.target.value)}
                      placeholder="আপনার স্কুল বা কলেজের নাম লিখুন"
                      className="h-11 rounded-xl border-slate-200 dark:border-white/[0.08] bg-background font-body text-sm"
                      required
                    />
                  </div>
                )}

                {exam.requiredStudentFields.guardianPhone && (
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="student-guardian"
                      className="text-xs font-bold font-headline"
                    >
                      অভিভাবকের মোবাইল নম্বর{" "}
                      <span className="text-rose-500">*</span>
                    </Label>
                    <Input
                      id="student-guardian"
                      value={guardianPhone}
                      onChange={(e) => setGuardianPhone(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="h-11 rounded-xl border-slate-200 dark:border-white/[0.08] bg-background font-body text-sm"
                      required
                    />
                  </div>
                )}

                {exam.requiresPasscode && (
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="exam-passcode"
                      className="text-xs font-bold font-headline flex items-center gap-1.5"
                    >
                      <Lock className="h-3.5 w-3.5 text-amber-600" />
                      <span>
                        পরীক্ষার প্রবেশ কোড <span className="text-rose-500">*</span>
                      </span>
                    </Label>
                    <Input
                      id="exam-passcode"
                      type="password"
                      value={passcode}
                      onChange={(e) => setPasscode(e.target.value)}
                      placeholder="শিক্ষক প্রদত্ত প্রবেশ কোড লিখুন"
                      className="h-11 rounded-xl border-slate-200 dark:border-white/[0.08] bg-background font-body text-sm"
                      required
                    />
                  </div>
                )}
              </div>

              <div className="flex items-start gap-2.5 pt-2 rounded-xl bg-muted/20 p-3 border border-border/50">
                <Checkbox
                  id="agree-rules"
                  checked={agreedRules}
                  onCheckedChange={(c) => setAgreedRules(Boolean(c))}
                  className="mt-0.5"
                />
                <label
                  htmlFor="agree-rules"
                  className="text-xs text-foreground/90 leading-relaxed cursor-pointer font-body"
                >
                  আমি পরীক্ষার সকল নিয়মাবলি এবং নকল প্রতিরোধ নির্দেশনা ভালোভাবে পড়েছি ও বুঝেছি। আমি সততার সাথে অন্য কোনো সাহায্য বা ট্যাব পরিবর্তন ছাড়াই পরীক্ষা সম্পন্ন করব।
                </label>
              </div>

              <Button
                type="submit"
                disabled={isStarting || !agreedRules}
                className="w-full h-11 rounded-2xl bg-primary hover:bg-primary/95 text-primary-foreground font-bold text-sm shadow-md shadow-primary/20 transition-all active:scale-[0.99] cursor-pointer font-headline gap-2 disabled:opacity-50"
              >
                {isStarting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>পরীক্ষা শুরু হচ্ছে...</span>
                  </>
                ) : (
                  <>
                    <PlayCircle className="h-4 w-4" />
                    <span>
                      {exam.requireFullscreen
                        ? "পূর্ণ-পর্দায় পরীক্ষা শুরু করুন"
                        : "পরীক্ষা শুরু করুন"}
                    </span>
                  </>
                )}
              </Button>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}
