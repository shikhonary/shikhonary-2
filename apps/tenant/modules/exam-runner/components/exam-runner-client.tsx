"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useMutation, useQuery } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import { toast } from "@workspace/ui/components/sonner"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Badge } from "@workspace/ui/components/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@workspace/ui/components/card"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { cn } from "@workspace/ui/lib/utils"
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Loader2,
  Lock,
  Maximize2,
  Send,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react"
import { useExamAntiCheat, type ViolationType } from "../hooks/use-exam-anti-cheat"

interface ExamRunnerClientProps {
  tenantSlug: string
  examCode: string
}

type SanitizedQuestion = {
  id: string
  number: number
  question: string
  options: string[]
  statements: string[]
  isMath: boolean
  questionUrl: string | null
  marks: number
}

type AttemptSession = {
  attemptId: string
  attemptToken: string
  expiresAt: Date
  exam: {
    id: string
    title: string
    durationMinutes: number
    totalMarks: number
    negativeMarking: boolean
    negativeMarkPerWrong: number
    questionDisplayMode: "ONE_BY_ONE" | "ALL_AT_ONCE"
    noBacktracking: boolean
    enableWatermark: boolean
    studentName: string
    studentIdentifier: string
    requireFullscreen: boolean
    maxTabSwitches: number
    autoSubmitOnViolation: boolean
    disableCopyPaste: boolean
  }
  questions: SanitizedQuestion[]
}

type SubmitResult = {
  status: string
  submittedAt: Date | null
  showResultImmediately: boolean
  showCorrectAnswers: boolean
  showLeaderboard: boolean
  result: {
    score: number
    totalMarks: number
    passMarks: number
    passed: boolean
    correctCount: number
    wrongCount: number
    unansweredCount: number
    tabSwitchCount: number
    violationCount: number
    rank: number | null
    totalParticipants: number
  } | null
  leaderboard: Array<{
    rank: number
    studentName: string
    score: number
    isCurrentStudent: boolean
  }> | null
  answerKey: Array<{
    number: number
    question: string
    isMath: boolean
    correctAnswer: string
    selectedOption: string | null
    explanation: string | null
  }> | null
}

function formatSeconds(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const hrs = Math.floor(s / 3600)
  const mins = Math.floor((s % 3600) / 60)
  const secs = s % 60
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
}

const OPTION_LABELS = ["A", "B", "C", "D", "E", "F"]

export function ExamRunnerClient({ tenantSlug, examCode }: ExamRunnerClientProps) {
  // 1. Lobby Query
  const {
    data: lobbyData,
    isLoading: loadingLobby,
    error: lobbyError,
  } = useQuery(
    trpc.examRunner.getLobby.queryOptions({
      tenantSlug,
      examCode,
    }),
  )

  // Lobby form state
  const [studentName, setStudentName] = useState("")
  const [studentIdentifier, setStudentIdentifier] = useState("")
  const [batchName, setBatchName] = useState("")
  const [institution, setInstitution] = useState("")
  const [guardianPhone, setGuardianPhone] = useState("")
  const [passcode, setPasscode] = useState("")
  const [agreedRules, setAgreedRules] = useState(false)

  // Active attempt state
  const [session, setSession] = useState<AttemptSession | null>(null)
  const [currentIdx, setCurrentIdx] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string | null>>({})
  const [flagged, setFlagged] = useState<Record<string, boolean>>({})
  const [remainingSeconds, setRemainingSeconds] = useState(0)
  const [tabSwitchCount, setTabSwitchCount] = useState(0)
  const [violationCount, setViolationCount] = useState(0)
  const [savingQuestionId, setSavingQuestionId] = useState<string | null>(null)
  const [finalResult, setFinalResult] = useState<SubmitResult | null>(null)

  const submittingRef = useRef(false)

  // Mutations
  const startMutation = useMutation(
    trpc.examRunner.startAttempt.mutationOptions({
      onSuccess: (data) => {
        const initialAnswers: Record<string, string | null> = {}
        const initialFlagged: Record<string, boolean> = {}
        for (const a of data.savedAnswers) {
          initialAnswers[a.examQuestionId] = a.selectedOption
          initialFlagged[a.examQuestionId] = a.isFlagged
        }

        const serverDiff = Math.max(
          0,
          Math.floor(
            (new Date(data.expiresAt).getTime() - new Date(data.serverNow).getTime()) /
              1000,
          ),
        )

        setAnswers(initialAnswers)
        setFlagged(initialFlagged)
        setRemainingSeconds(serverDiff)
        setTabSwitchCount(data.tabSwitchCount)
        setViolationCount(data.violationCount)
        setCurrentIdx(0)
        setSession({
          attemptId: data.attemptId,
          attemptToken: data.attemptToken,
          expiresAt: new Date(data.expiresAt),
          exam: data.exam,
          questions: data.questions,
        })
      },
      onError: (err) => {
        toast.error(err.message || "Could not start exam.")
      },
    }),
  )

  const saveAnswerMutation = useMutation(
    trpc.examRunner.saveAnswer.mutationOptions({
      onSuccess: (res) => {
        if (res.status === "AUTO_SUBMITTED") {
          handleFinalizeExam()
        }
      },
      onSettled: () => setSavingQuestionId(null),
    }),
  )

  const submitMutation = useMutation(
    trpc.examRunner.submitAttempt.mutationOptions({
      onSuccess: (res) => {
        setFinalResult(res)
        setSession(null)
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {})
        }
      },
      onError: (err) => {
        submittingRef.current = false
        toast.error(err.message || "Failed to submit exam.")
      },
    }),
  )

  const handleFinalizeExam = useCallback(() => {
    if (!session || submittingRef.current) return
    submittingRef.current = true
    submitMutation.mutate({
      tenantSlug,
      attemptId: session.attemptId,
      attemptToken: session.attemptToken,
    })
  }, [session, submitMutation, tenantSlug])

  const logViolationMutation = useMutation(
    trpc.examRunner.logViolation.mutationOptions({
      onSuccess: (res) => {
        setViolationCount(res.violationCount)
        setTabSwitchCount(res.tabSwitchCount)
        if (res.autoSubmitted) {
          toast.error("Violation limit reached. Your exam has been auto-submitted.")
          handleFinalizeExam()
        }
      },
    }),
  )

  const handleViolation = useCallback(
    (type: ViolationType, metadata?: Record<string, unknown>) => {
      if (!session || submittingRef.current) return

      if (type === "TAB_SWITCH" || type === "WINDOW_BLUR" || type === "FULLSCREEN_EXIT") {
        const limit = session.exam.maxTabSwitches
        toast.warning(
          limit > 0
            ? `Security warning (${type.replace("_", " ")}). Max allowed: ${limit}`
            : `Security warning: ${type.replace("_", " ")} logged.`,
        )
      }

      logViolationMutation.mutate({
        tenantSlug,
        attemptId: session.attemptId,
        attemptToken: session.attemptToken,
        type,
        metadata,
      })
    },
    [session, logViolationMutation, tenantSlug],
  )

  const { isFullscreen, enterFullscreen } = useExamAntiCheat({
    enabled: Boolean(session) && !finalResult,
    requireFullscreen: session?.exam.requireFullscreen ?? false,
    disableCopyPaste: session?.exam.disableCopyPaste ?? false,
    onViolation: handleViolation,
  })

  // Countdown tick (1s)
  useEffect(() => {
    if (!session || finalResult) return
    const timer = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          handleFinalizeExam()
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [session, finalResult, handleFinalizeExam])

  // Server heartbeat every 25s
  const { data: heartbeatData } = useQuery({
    ...trpc.examRunner.heartbeat.queryOptions({
      tenantSlug,
      attemptId: session?.attemptId ?? "",
      attemptToken: session?.attemptToken ?? "",
    }),
    enabled: Boolean(session) && !finalResult,
    refetchInterval: 25_000,
  })

  useEffect(() => {
    if (!heartbeatData) return
    if (heartbeatData.status !== "IN_PROGRESS") {
      handleFinalizeExam()
      return
    }
    setRemainingSeconds(heartbeatData.remainingSeconds)
  }, [heartbeatData, handleFinalizeExam])

  const getOrCreateDeviceId = () => {
    if (typeof window === "undefined") return undefined
    const key = "shikhonary_exam_device_id"
    let id = window.localStorage.getItem(key)
    if (!id) {
      id =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`
      window.localStorage.setItem(key, id)
    }
    return id
  }

  const handleStartExam = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!agreedRules) {
      toast.error("Please agree to the exam & anti-cheating rules.")
      return
    }
    if (lobbyData?.exam.requireFullscreen && document.documentElement.requestFullscreen) {
      try {
        await document.documentElement.requestFullscreen()
      } catch {
        // Proceed; overlay will prompt fullscreen if blocked
      }
    }
    startMutation.mutate({
      tenantSlug,
      examCode,
      studentName: studentName.trim(),
      studentIdentifier: studentIdentifier.trim(),
      batchName: batchName.trim() || undefined,
      institution: institution.trim() || undefined,
      guardianPhone: guardianPhone.trim() || undefined,
      deviceId: getOrCreateDeviceId(),
      passcode: passcode.trim() || undefined,
    })
  }

  const handleSelectOption = (questionId: string, optionValue: string) => {
    if (!session) return
    setAnswers((prev) => ({ ...prev, [questionId]: optionValue }))
    setSavingQuestionId(questionId)
    saveAnswerMutation.mutate({
      tenantSlug,
      attemptId: session.attemptId,
      attemptToken: session.attemptToken,
      examQuestionId: questionId,
      selectedOption: optionValue,
      isFlagged: flagged[questionId] ?? false,
    })
  }

  const handleToggleFlag = (questionId: string) => {
    if (!session) return
    const nextFlag = !(flagged[questionId] ?? false)
    setFlagged((prev) => ({ ...prev, [questionId]: nextFlag }))
    saveAnswerMutation.mutate({
      tenantSlug,
      attemptId: session.attemptId,
      attemptToken: session.attemptToken,
      examQuestionId: questionId,
      selectedOption: answers[questionId] ?? null,
      isFlagged: nextFlag,
    })
  }

  const answeredCount = useMemo(
    () => Object.values(answers).filter((v) => v !== null && v !== undefined).length,
    [answers],
  )

  // ── Loading & Error States ──────────────────────────────────────────────────
  if (loadingLobby) {
    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading exam details...
        </div>
      </div>
    )
  }

  if (lobbyError || !lobbyData) {
    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <Card className="max-w-md w-full">
          <CardContent className="py-10 text-center space-y-3">
            <XCircle className="h-10 w-10 text-destructive mx-auto" />
            <h2 className="text-lg font-semibold">Exam Unavailable</h2>
            <p className="text-sm text-muted-foreground">
              {lobbyError?.message || "This exam link is invalid or no longer active."}
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ── Result Screen ───────────────────────────────────────────────────────────
  if (finalResult) {
    return (
      <div className="flex-1 max-w-3xl w-full mx-auto p-4 sm:p-8 space-y-6">
        <Card>
          <CardHeader className="text-center space-y-2">
            <CheckCircle2 className="h-12 w-12 text-emerald-600 mx-auto" />
            <CardTitle className="text-2xl">
              {finalResult.status === "AUTO_SUBMITTED"
                ? "Exam Auto-Submitted"
                : "Exam Submitted Successfully"}
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              {lobbyData.tenant.name} • {lobbyData.exam.title}
            </p>
          </CardHeader>

          <CardContent className="space-y-6">
            {finalResult.showResultImmediately && finalResult.result ? (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div className="rounded-lg border p-3 bg-muted/30">
                    <div className="text-xs text-muted-foreground">Score</div>
                    <div className="text-2xl font-bold text-primary">
                      {finalResult.result.score} / {finalResult.result.totalMarks}
                    </div>
                  </div>
                  <div className="rounded-lg border p-3 bg-emerald-50/50 dark:bg-emerald-950/20">
                    <div className="text-xs text-muted-foreground">Correct</div>
                    <div className="text-2xl font-bold text-emerald-600">
                      {finalResult.result.correctCount}
                    </div>
                  </div>
                  <div className="rounded-lg border p-3 bg-rose-50/50 dark:bg-rose-950/20">
                    <div className="text-xs text-muted-foreground">Wrong</div>
                    <div className="text-2xl font-bold text-rose-600">
                      {finalResult.result.wrongCount}
                    </div>
                  </div>
                  <div className="rounded-lg border p-3">
                    <div className="text-xs text-muted-foreground">Status</div>
                    <div className="mt-1">
                      <Badge
                        variant={finalResult.result.passed ? "default" : "destructive"}
                      >
                        {finalResult.result.passed ? "PASSED" : "FAILED"}
                      </Badge>
                    </div>
                  </div>
                </div>

                {finalResult.result.rank !== null && (
                  <div className="rounded-lg border border-indigo-200 dark:border-indigo-800/40 bg-indigo-50/50 dark:bg-indigo-950/20 p-3 text-center text-sm">
                    Your Rank:{" "}
                    <strong className="text-indigo-600 dark:text-indigo-400">
                      #{finalResult.result.rank}
                    </strong>{" "}
                    out of {finalResult.result.totalParticipants} participants
                  </div>
                )}

                {finalResult.result.violationCount > 0 && (
                  <div className="rounded-md border border-amber-300 bg-amber-50/60 dark:bg-amber-950/20 p-3 text-xs flex items-center gap-2 text-amber-800 dark:text-amber-300">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    Recorded {finalResult.result.tabSwitchCount} tab/focus warning(s) and{" "}
                    {finalResult.result.violationCount} total security event(s).
                  </div>
                )}

                {finalResult.showLeaderboard &&
                  finalResult.leaderboard &&
                  finalResult.leaderboard.length > 0 && (
                    <div className="space-y-2 pt-3 border-t">
                      <h3 className="font-semibold text-sm">
                        Leaderboard (Top 10)
                      </h3>
                      <div className="rounded-lg border overflow-hidden">
                        <table className="w-full text-xs">
                          <thead className="bg-muted/40">
                            <tr className="text-left">
                              <th className="py-2 px-3">Rank</th>
                              <th className="py-2 px-3">Student</th>
                              <th className="py-2 px-3 text-right">Score</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y">
                            {finalResult.leaderboard.map((row) => (
                              <tr
                                key={`${row.rank}-${row.studentName}`}
                                className={
                                  row.isCurrentStudent
                                    ? "bg-primary/5 font-semibold"
                                    : ""
                                }
                              >
                                <td className="py-2 px-3">#{row.rank}</td>
                                <td className="py-2 px-3">
                                  {row.studentName}
                                  {row.isCurrentStudent && " (You)"}
                                </td>
                                <td className="py-2 px-3 text-right">
                                  {row.score}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
              </>
            ) : (
              <div className="text-center text-sm text-muted-foreground py-4">
                Your responses have been recorded. Results will be published by your
                instructor.
              </div>
            )}

            {finalResult.answerKey && (
              <div className="space-y-3 pt-4 border-t">
                <h3 className="font-semibold">Answer Key Review</h3>
                {finalResult.answerKey.map((item) => {
                  const isCorrect =
                    item.selectedOption?.trim() === item.correctAnswer.trim()
                  return (
                    <div key={item.number} className="rounded-lg border p-3 space-y-1.5 text-sm">
                      <div className="font-medium">
                        {item.number}. {item.question}
                      </div>
                      <div className="flex flex-wrap gap-3 text-xs">
                        <span>
                          Your Answer:{" "}
                          <strong
                            className={
                              isCorrect ? "text-emerald-600" : "text-rose-600"
                            }
                          >
                            {item.selectedOption ?? "Unanswered"}
                          </strong>
                        </span>
                        <span>
                          Correct Answer:{" "}
                          <strong className="text-emerald-600">
                            {item.correctAnswer}
                          </strong>
                        </span>
                      </div>
                      {item.explanation && (
                        <p className="text-xs text-muted-foreground pt-1">
                          {item.explanation}
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  // ── Active Exam Runner ──────────────────────────────────────────────────────
  if (session) {
    const currentQ = session.questions[currentIdx]
    const totalQ = session.questions.length

    return (
      <div
        className={cn(
          "flex-1 flex flex-col relative",
          session.exam.disableCopyPaste && "select-none",
        )}
      >
        {/* Diagonal Screen Watermark */}
        {session.exam.enableWatermark && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-20 overflow-hidden flex flex-wrap items-center justify-center gap-16 opacity-[0.06]"
          >
            {Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                className="-rotate-24 text-sm font-bold tracking-widest whitespace-nowrap"
              >
                {session.exam.studentName} • {session.exam.studentIdentifier}
              </div>
            ))}
          </div>
        )}
        {/* Fullscreen Blocking Overlay */}
        {!isFullscreen && session.exam.requireFullscreen && (
          <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm flex items-center justify-center p-6">
            <Card className="max-w-md w-full border-destructive">
              <CardContent className="py-8 text-center space-y-4">
                <ShieldAlert className="h-12 w-12 text-destructive mx-auto" />
                <h2 className="text-xl font-bold">Fullscreen Required</h2>
                <p className="text-sm text-muted-foreground">
                  You exited fullscreen mode. This event has been logged. Please
                  return to fullscreen immediately to continue your exam.
                </p>
                <Button onClick={enterFullscreen} className="w-full">
                  <Maximize2 className="mr-2 h-4 w-4" />
                  Return to Fullscreen
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur px-4 py-3">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-semibold text-sm sm:text-base leading-tight">
                {session.exam.title}
              </div>
              <div className="text-xs text-muted-foreground">
                {answeredCount} of {totalQ} answered
              </div>
            </div>

            <div className="flex items-center gap-3">
              {session.exam.maxTabSwitches > 0 && (
                <Badge
                  variant={tabSwitchCount > 0 ? "destructive" : "outline"}
                  className="gap-1"
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Warnings: {tabSwitchCount}/{session.exam.maxTabSwitches}
                </Badge>
              )}

              <Badge
                variant={remainingSeconds < 60 ? "destructive" : "secondary"}
                className="font-mono text-sm px-3 py-1 gap-1.5"
              >
                <Clock className="h-3.5 w-3.5" />
                {formatSeconds(remainingSeconds)}
              </Badge>

              <Button
                size="sm"
                onClick={handleFinalizeExam}
                disabled={submitMutation.isPending}
              >
                <Send className="mr-1.5 h-3.5 w-3.5" />
                Submit
              </Button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        {session.exam.questionDisplayMode === "ALL_AT_ONCE" ? (
          <div className="flex-1 max-w-4xl w-full mx-auto p-4 space-y-4">
            {session.questions.map((q) => (
              <Card key={q.id}>
                <CardHeader className="flex flex-row items-center justify-between pb-3 border-b">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">
                      Question {q.number} of {totalQ}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      ({q.marks} {q.marks === 1 ? "mark" : "marks"})
                    </span>
                  </div>
                  {savingQuestionId === q.id && (
                    <span className="text-xs text-muted-foreground">Saving...</span>
                  )}
                </CardHeader>
                <CardContent className="pt-4 space-y-4">
                  <div className="text-base font-medium leading-relaxed">
                    {q.question}
                  </div>
                  {q.statements.length > 0 && (
                    <div className="rounded-md bg-muted/40 p-3 space-y-1 text-sm">
                      {q.statements.map((stmt, idx) => (
                        <div key={idx}>{stmt}</div>
                      ))}
                    </div>
                  )}
                  <div className="space-y-2">
                    {q.options.map((opt, idx) => {
                      const isSelected = answers[q.id] === opt
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleSelectOption(q.id, opt)}
                          className={cn(
                            "w-full text-left rounded-lg border p-3 transition-all flex items-start gap-3",
                            isSelected
                              ? "border-primary bg-primary/5 ring-1 ring-primary"
                              : "hover:bg-muted/50",
                          )}
                        >
                          <span
                            className={cn(
                              "h-6 w-6 rounded-full border text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5",
                              isSelected
                                ? "bg-primary text-primary-foreground border-primary"
                                : "bg-background",
                            )}
                          >
                            {OPTION_LABELS[idx] ?? idx + 1}
                          </span>
                          <span className="text-sm">{opt}</span>
                        </button>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            ))}

            <div className="pt-2 pb-8 flex justify-end">
              <Button
                size="lg"
                onClick={handleFinalizeExam}
                disabled={submitMutation.isPending}
              >
                <Send className="mr-2 h-4 w-4" />
                Finish &amp; Submit Exam
              </Button>
            </div>
          </div>
        ) : (
        <div className="flex-1 max-w-6xl w-full mx-auto p-4 grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Question Area */}
          <div className="lg:col-span-3 space-y-4">
            {currentQ && (
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-3 border-b">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">
                      Question {currentQ.number} of {totalQ}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      ({currentQ.marks} {currentQ.marks === 1 ? "mark" : "marks"})
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {savingQuestionId === currentQ.id && (
                      <span className="text-xs text-muted-foreground">Saving...</span>
                    )}
                    <Button
                      size="sm"
                      variant={flagged[currentQ.id] ? "default" : "ghost"}
                      onClick={() => handleToggleFlag(currentQ.id)}
                    >
                      <Flag className="mr-1.5 h-3.5 w-3.5" />
                      {flagged[currentQ.id] ? "Flagged" : "Flag"}
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="pt-5 space-y-5">
                  <div className="text-base sm:text-lg font-medium leading-relaxed">
                    {currentQ.question}
                  </div>

                  {currentQ.statements.length > 0 && (
                    <div className="rounded-md bg-muted/40 p-3 space-y-1 text-sm">
                      {currentQ.statements.map((stmt, idx) => (
                        <div key={idx}>{stmt}</div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-2.5">
                    {currentQ.options.map((opt, idx) => {
                      const isSelected = answers[currentQ.id] === opt
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleSelectOption(currentQ.id, opt)}
                          className={cn(
                            "w-full text-left rounded-lg border p-3.5 transition-all flex items-start gap-3",
                            isSelected
                              ? "border-primary bg-primary/5 ring-1 ring-primary"
                              : "hover:bg-muted/50",
                          )}
                        >
                          <span
                            className={cn(
                              "h-6 w-6 rounded-full border text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5",
                              isSelected
                                ? "bg-primary text-primary-foreground border-primary"
                                : "bg-background",
                            )}
                          >
                            {OPTION_LABELS[idx] ?? idx + 1}
                          </span>
                          <span className="text-sm sm:text-base">{opt}</span>
                        </button>
                      )
                    })}
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t">
                    {!session.exam.noBacktracking ? (
                      <Button
                        variant="outline"
                        disabled={currentIdx === 0}
                        onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                      >
                        <ChevronLeft className="mr-1.5 h-4 w-4" />
                        Previous
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        Backtracking disabled
                      </span>
                    )}

                    {currentIdx < totalQ - 1 ? (
                      <Button
                        onClick={() =>
                          setCurrentIdx((i) => Math.min(totalQ - 1, i + 1))
                        }
                      >
                        Next
                        <ChevronRight className="ml-1.5 h-4 w-4" />
                      </Button>
                    ) : (
                      <Button
                        onClick={handleFinalizeExam}
                        disabled={submitMutation.isPending}
                      >
                        <Send className="mr-1.5 h-4 w-4" />
                        Finish &amp; Submit
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Question Palette */}
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Question Navigator</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-5 gap-2">
                  {session.questions.map((q, idx) => {
                    const isAnswered = Boolean(answers[q.id])
                    const isFlag = Boolean(flagged[q.id])
                    const isCurrent = idx === currentIdx
                    const isLockedBack =
                      session.exam.noBacktracking && idx < currentIdx
                    return (
                      <button
                        key={q.id}
                        type="button"
                        disabled={isLockedBack}
                        onClick={() => setCurrentIdx(idx)}
                        className={cn(
                          "h-9 rounded-md text-xs font-medium border transition-colors",
                          isLockedBack && "opacity-40 cursor-not-allowed",
                          isCurrent && "ring-2 ring-primary ring-offset-1",
                          isFlag
                            ? "bg-amber-100 border-amber-400 text-amber-900 dark:bg-amber-950 dark:text-amber-200"
                            : isAnswered
                              ? "bg-emerald-100 border-emerald-400 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200"
                              : "bg-background hover:bg-muted",
                        )}
                      >
                        {q.number}
                      </button>
                    )
                  })}
                </div>

                <div className="text-xs text-muted-foreground space-y-1 pt-2 border-t">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded bg-emerald-200 border border-emerald-400 inline-block" />
                    Answered ({answeredCount})
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded bg-amber-200 border border-amber-400 inline-block" />
                    Flagged ({Object.values(flagged).filter(Boolean).length})
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
        )}
      </div>
    )
  }

  // ── Pre-Exam Lobby ──────────────────────────────────────────────────────────
  const { tenant, exam } = lobbyData

  return (
    <div className="flex-1 flex items-center justify-center p-4 sm:p-6">
      <Card className="max-w-lg w-full">
        <CardHeader className="space-y-2 border-b">
          <div className="text-xs font-medium uppercase tracking-wider text-primary">
            {tenant.name}
          </div>
          <CardTitle className="text-xl">{exam.title}</CardTitle>
          {exam.description && (
            <p className="text-sm text-muted-foreground">{exam.description}</p>
          )}
          <div className="flex flex-wrap gap-2 pt-1">
            <Badge variant="secondary">{exam.questionCount} MCQs</Badge>
            <Badge variant="secondary">{exam.totalMarks} Marks</Badge>
            <Badge variant="secondary">{exam.durationMinutes} Minutes</Badge>
            {exam.negativeMarking && (
              <Badge variant="outline">
                -{exam.negativeMarkPerWrong} Negative Marking
              </Badge>
            )}
          </div>
        </CardHeader>

        <CardContent className="pt-5 space-y-5">
          {/* Anti-cheating rules */}
          <div className="rounded-lg border bg-muted/40 p-3.5 space-y-2 text-xs">
            <div className="font-semibold flex items-center gap-1.5 text-sm">
              <ShieldCheck className="h-4 w-4 text-primary" />
              Exam Security &amp; Rules
            </div>
            <ul className="list-disc pl-4 space-y-1 text-muted-foreground">
              {exam.requireFullscreen && (
                <li>The exam runs in Fullscreen mode. Exiting fullscreen is logged.</li>
              )}
              {exam.maxTabSwitches > 0 && (
                <li>
                  Switching tabs or windows is tracked. Exceeding{" "}
                  <strong>{exam.maxTabSwitches}</strong> warnings{" "}
                  {exam.autoSubmitOnViolation
                    ? "will auto-submit your exam."
                    : "will be flagged to your teacher."}
                </li>
              )}
              {exam.disableCopyPaste && (
                <li>Copy, paste, right-click, and developer shortcuts are disabled.</li>
              )}
              <li>Only one active session is allowed at a time.</li>
            </ul>
          </div>

          <form onSubmit={handleStartExam} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="student-name">Full Name *</Label>
              <Input
                id="student-name"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="Enter your full name"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="student-id">Roll No. / Phone / Email *</Label>
              <Input
                id="student-id"
                value={studentIdentifier}
                onChange={(e) => setStudentIdentifier(e.target.value)}
                placeholder="e.g. 1042 or 017XXXXXXXX"
                required
              />
            </div>

            {exam.requiredStudentFields.batchName && (
              <div className="space-y-1.5">
                <Label htmlFor="student-batch">Batch Name *</Label>
                <Input
                  id="student-batch"
                  value={batchName}
                  onChange={(e) => setBatchName(e.target.value)}
                  placeholder="Enter your batch name"
                  required
                />
              </div>
            )}

            {exam.requiredStudentFields.institution && (
              <div className="space-y-1.5">
                <Label htmlFor="student-institution">Institution *</Label>
                <Input
                  id="student-institution"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  placeholder="Enter your school / college name"
                  required
                />
              </div>
            )}

            {exam.requiredStudentFields.guardianPhone && (
              <div className="space-y-1.5">
                <Label htmlFor="student-guardian">Guardian Phone *</Label>
                <Input
                  id="student-guardian"
                  value={guardianPhone}
                  onChange={(e) => setGuardianPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  required
                />
              </div>
            )}

            {exam.requiresPasscode && (
              <div className="space-y-1.5">
                <Label htmlFor="exam-passcode" className="flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5" /> Exam Passcode *
                </Label>
                <Input
                  id="exam-passcode"
                  type="password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Enter passcode provided by teacher"
                  required
                />
              </div>
            )}

            <div className="flex items-start gap-2.5 pt-1">
              <Checkbox
                id="agree-rules"
                checked={agreedRules}
                onCheckedChange={(c) => setAgreedRules(Boolean(c))}
              />
              <label
                htmlFor="agree-rules"
                className="text-xs text-muted-foreground leading-snug cursor-pointer"
              >
                I understand the anti-cheating rules and will complete this exam
                honestly without switching tabs or using external help.
              </label>
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={startMutation.isPending}
            >
              {startMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Starting Exam...
                </>
              ) : (
                "Enter Fullscreen & Start Exam"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
