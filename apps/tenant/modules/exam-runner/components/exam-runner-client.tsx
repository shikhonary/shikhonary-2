"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useMutation, useQuery } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import { toast } from "@workspace/ui/components/sonner"
import { Loader2, XCircle } from "lucide-react"
import { useExamAntiCheat, type ViolationType } from "../hooks/use-exam-anti-cheat"
import {
  type AttemptSession,
  type FontScale,
  type SubmitResult,
  type SyncStatus,
  toBengaliDigits,
} from "./exam-runner-shared"
import { ExamLobby } from "./exam-lobby"
import { ActiveExamWorkspace } from "./active-exam-workspace"
import { ExamResultView } from "./exam-result-view"

interface ExamRunnerClientProps {
  tenantSlug: string
  examCode: string
}

type StoredResumeMeta = {
  studentName: string
  studentIdentifier: string
  batchName?: string
  institution?: string
  guardianPhone?: string
  passcode?: string
}

const VIOLATION_LABELS_BN: Record<ViolationType, string> = {
  TAB_SWITCH: "ট্যাব পরিবর্তন",
  WINDOW_BLUR: "উইন্ডোর বাইরে ক্লিক",
  FULLSCREEN_EXIT: "পূর্ণ-পর্দা ত্যাগ",
  COPY_ATTEMPT: "কপি করার চেষ্টা",
  PASTE_ATTEMPT: "পেস্ট করার চেষ্টা",
  RIGHT_CLICK: "রাইট-ক্লিক চেষ্টা",
  DEVTOOLS_SHORTCUT: "ডেভেলপার শর্টকাট চেষ্টা",
}

export function ExamRunnerClient({
  tenantSlug,
  examCode,
}: ExamRunnerClientProps) {
  const resumeStorageKey = `shikhonary_exam_resume_${tenantSlug}_${examCode}`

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

  const [savedResume, setSavedResume] = useState<StoredResumeMeta | null>(null)
  const [session, setSession] = useState<AttemptSession | null>(null)
  const [currentIdx, setCurrentIdx] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string | null>>({})
  const [flagged, setFlagged] = useState<Record<string, boolean>>({})
  const [eliminatedOptions, setEliminatedOptions] = useState<
    Record<string, Record<string, boolean>>
  >({})
  const [fontScale, setFontScale] = useState<FontScale>("md")
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("saved")
  const [remainingSeconds, setRemainingSeconds] = useState(0)
  const [tabSwitchCount, setTabSwitchCount] = useState(0)
  const [savingQuestionId, setSavingQuestionId] = useState<string | null>(null)
  const [finalResult, setFinalResult] = useState<SubmitResult | null>(null)

  const submittingRef = useRef(false)
  const pendingResumeMetaRef = useRef<StoredResumeMeta | null>(null)
  const lastFailedSaveRef = useRef<{
    examQuestionId: string
    selectedOption: string | null
    isFlagged: boolean
  } | null>(null)

  // Check if there is an active in-progress resume entry in sessionStorage
  useEffect(() => {
    if (typeof window === "undefined") return
    try {
      const raw = window.sessionStorage.getItem(resumeStorageKey)
      if (raw) {
        const parsed = JSON.parse(raw) as StoredResumeMeta
        if (parsed?.studentName && parsed?.studentIdentifier) {
          setSavedResume(parsed)
        }
      }
    } catch {
      // Ignore storage parse failure
    }
  }, [resumeStorageKey])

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
            (new Date(data.expiresAt).getTime() -
              new Date(data.serverNow).getTime()) /
              1000,
          ),
        )

        if (typeof window !== "undefined" && pendingResumeMetaRef.current) {
          try {
            window.sessionStorage.setItem(
              resumeStorageKey,
              JSON.stringify(pendingResumeMetaRef.current),
            )
          } catch {
            // Ignore storage write error
          }
        }

        setAnswers(initialAnswers)
        setFlagged(initialFlagged)
        setEliminatedOptions({})
        setSyncStatus("saved")
        setRemainingSeconds(serverDiff)
        setTabSwitchCount(data.tabSwitchCount)
        setCurrentIdx(0)
        submittingRef.current = false
        setSession({
          attemptId: data.attemptId,
          attemptToken: data.attemptToken,
          expiresAt: new Date(data.expiresAt),
          exam: data.exam,
          questions: data.questions,
        })
      },
      onError: (err) => {
        if (
          typeof window !== "undefined" &&
          savedResume &&
          err.message?.includes("সর্বোচ্চ")
        ) {
          window.sessionStorage.removeItem(resumeStorageKey)
          setSavedResume(null)
        }
        toast.error(err.message || "পরীক্ষা শুরু করা সম্ভব হয়নি।")
      },
    }),
  )

  const saveAnswerMutation = useMutation(
    trpc.examRunner.saveAnswer.mutationOptions({
      onSuccess: (res) => {
        lastFailedSaveRef.current = null
        setSyncStatus("saved")
        if (res.status === "AUTO_SUBMITTED") {
          handleFinalizeExam()
        }
      },
      onError: (_err, variables) => {
        setSyncStatus("error")
        lastFailedSaveRef.current = {
          examQuestionId: variables.examQuestionId,
          selectedOption: variables.selectedOption,
          isFlagged: variables.isFlagged ?? false,
        }
        toast.error("উত্তর সংরক্ষণে সমস্যা হয়েছে। পুনঃচেষ্টা করুন।")
      },
      onSettled: () => setSavingQuestionId(null),
    }),
  )

  const submitMutation = useMutation(
    trpc.examRunner.submitAttempt.mutationOptions({
      onSuccess: (res) => {
        if (typeof window !== "undefined") {
          window.sessionStorage.removeItem(resumeStorageKey)
        }
        setSavedResume(null)
        setFinalResult(res)
        setSession(null)
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {})
        }
      },
      onError: (err) => {
        submittingRef.current = false
        toast.error(err.message || "পরীক্ষা জমা দিতে সমস্যা হয়েছে।")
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
        setTabSwitchCount(res.tabSwitchCount)
        if (res.autoSubmitted) {
          toast.error(
            "নিরাপত্তা সতর্কতা সীমা অতিক্রম করায় পরীক্ষা স্বয়ংক্রিয়ভাবে জমা হয়েছে।",
          )
          handleFinalizeExam()
        }
      },
    }),
  )

  const handleViolation = useCallback(
    (type: ViolationType, metadata?: Record<string, unknown>) => {
      if (!session || submittingRef.current) return

      const label = VIOLATION_LABELS_BN[type] || "নিয়ম ভঙ্গ"
      if (
        type === "TAB_SWITCH" ||
        type === "WINDOW_BLUR" ||
        type === "FULLSCREEN_EXIT"
      ) {
        const limit = session.exam.maxTabSwitches
        toast.warning(
          limit > 0
            ? `সতর্কতা (${label})। সর্বোচ্চ সীমা: ${toBengaliDigits(limit)} বার`
            : `নিরাপত্তা সতর্কতা (${label}) নথিভুক্ত হয়েছে।`,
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

  const { isFullscreen, fullscreenSupported, enterFullscreen } =
    useExamAntiCheat({
      enabled: Boolean(session) && !finalResult,
      requireFullscreen: session?.exam.requireFullscreen ?? false,
      disableCopyPaste: session?.exam.disableCopyPaste ?? false,
      onViolation: handleViolation,
    })

  // 1-second local countdown tick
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

  // 25-second server heartbeat synchronization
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

  const triggerStartExam = async (values: StoredResumeMeta) => {
    if (
      lobbyData?.exam.requireFullscreen &&
      fullscreenSupported &&
      document.documentElement.requestFullscreen
    ) {
      try {
        await document.documentElement.requestFullscreen()
      } catch {
        // Blocking overlay will prompt fullscreen if blocked
      }
    }

    pendingResumeMetaRef.current = values

    startMutation.mutate({
      tenantSlug,
      examCode,
      studentName: values.studentName,
      studentIdentifier: values.studentIdentifier,
      batchName: values.batchName,
      institution: values.institution,
      guardianPhone: values.guardianPhone,
      deviceId: getOrCreateDeviceId(),
      passcode: values.passcode,
    })
  }

  const handleSelectOption = (questionId: string, optionValue: string) => {
    if (!session) return
    setAnswers((prev) => ({ ...prev, [questionId]: optionValue }))
    setSavingQuestionId(questionId)
    setSyncStatus("saving")
    saveAnswerMutation.mutate({
      tenantSlug,
      attemptId: session.attemptId,
      attemptToken: session.attemptToken,
      examQuestionId: questionId,
      selectedOption: optionValue,
      isFlagged: flagged[questionId] ?? false,
    })
  }

  const handleClearOption = (questionId: string) => {
    if (!session) return
    setAnswers((prev) => ({ ...prev, [questionId]: null }))
    setSavingQuestionId(questionId)
    setSyncStatus("saving")
    saveAnswerMutation.mutate({
      tenantSlug,
      attemptId: session.attemptId,
      attemptToken: session.attemptToken,
      examQuestionId: questionId,
      selectedOption: null,
      isFlagged: flagged[questionId] ?? false,
    })
  }

  const handleToggleFlag = (questionId: string) => {
    if (!session) return
    const nextFlag = !(flagged[questionId] ?? false)
    setFlagged((prev) => ({ ...prev, [questionId]: nextFlag }))
    setSyncStatus("saving")
    saveAnswerMutation.mutate({
      tenantSlug,
      attemptId: session.attemptId,
      attemptToken: session.attemptToken,
      examQuestionId: questionId,
      selectedOption: answers[questionId] ?? null,
      isFlagged: nextFlag,
    })
  }

  const handleToggleEliminateOption = (
    questionId: string,
    optionValue: string,
  ) => {
    setEliminatedOptions((prev) => {
      const qMap = prev[questionId] ?? {}
      return {
        ...prev,
        [questionId]: {
          ...qMap,
          [optionValue]: !qMap[optionValue],
        },
      }
    })
  }

  const handleCycleFontScale = () => {
    setFontScale((prev) =>
      prev === "sm" ? "md" : prev === "md" ? "lg" : "sm",
    )
  }

  const handleRetrySync = () => {
    if (!session || !lastFailedSaveRef.current) return
    setSyncStatus("saving")
    saveAnswerMutation.mutate({
      tenantSlug,
      attemptId: session.attemptId,
      attemptToken: session.attemptToken,
      ...lastFailedSaveRef.current,
    })
  }

  // Loading state
  if (loadingLobby) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 gap-3 bg-background font-solaiman">
        <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
        <p className="text-sm font-semibold text-muted-foreground font-body">
          পরীক্ষার তথ্য লোড হচ্ছে...
        </p>
      </div>
    )
  }

  // Error / Unavailable state
  if (lobbyError || !lobbyData) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 bg-background font-solaiman">
        <div className="max-w-md w-full bg-card rounded-2xl border border-slate-200/80 dark:border-white/[0.06] shadow-xs p-8 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/40 mx-auto flex items-center justify-center text-rose-600">
            <XCircle className="h-8 w-8" />
          </div>
          <h2 className="text-lg font-bold font-headline text-foreground">
            পরীক্ষাটি পাওয়া যায়নি
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground font-body">
            {lobbyError?.message ||
              "এই পরীক্ষার লিংকটি সঠিক নয় অথবা পরীক্ষাটি এখনও প্রকাশ করা হয়নি।"}
          </p>
        </div>
      </div>
    )
  }

  // Submitted Result Screen
  if (finalResult) {
    return (
      <ExamResultView
        tenantName={lobbyData.tenant.nameBn || lobbyData.tenant.name}
        examTitle={lobbyData.exam.title}
        finalResult={finalResult}
      />
    )
  }

  // Active Exam Runner Workspace
  if (session) {
    return (
      <ActiveExamWorkspace
        session={session}
        currentIdx={currentIdx}
        onChangeIdx={setCurrentIdx}
        answers={answers}
        flagged={flagged}
        eliminatedOptions={eliminatedOptions}
        fontScale={fontScale}
        syncStatus={syncStatus}
        savingQuestionId={savingQuestionId}
        remainingSeconds={remainingSeconds}
        tabSwitchCount={tabSwitchCount}
        isFullscreen={isFullscreen}
        fullscreenSupported={fullscreenSupported}
        isSubmitting={submitMutation.isPending}
        onEnterFullscreen={enterFullscreen}
        onSelectOption={handleSelectOption}
        onClearOption={handleClearOption}
        onToggleFlag={handleToggleFlag}
        onToggleEliminateOption={handleToggleEliminateOption}
        onCycleFontScale={handleCycleFontScale}
        onRetrySync={handleRetrySync}
        onRequestSubmit={handleFinalizeExam}
      />
    )
  }

  // Pre-Exam Lobby
  return (
    <ExamLobby
      lobbyData={lobbyData}
      isStarting={startMutation.isPending}
      savedResume={savedResume}
      onResumePrevious={
        savedResume ? () => triggerStartExam(savedResume) : undefined
      }
      onDiscardResume={() => {
        if (typeof window !== "undefined") {
          window.sessionStorage.removeItem(resumeStorageKey)
        }
        setSavedResume(null)
      }}
      onStart={(values) => triggerStartExam(values)}
    />
  )
}
