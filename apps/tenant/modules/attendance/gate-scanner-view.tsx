"use client"

import React, { useCallback, useEffect, useRef, useState } from "react"
import jsQR from "jsqr"
import { AnimatePresence, motion } from "framer-motion"
import { useMutation, useQuery } from "@tanstack/react-query"
import { trpc } from "@/trpc/client"
import {
  Camera,
  CameraOff,
  CheckCircle2,
  LogIn,
  LogOut,
  Wifi,
  WifiOff,
  AlertTriangle,
  RefreshCw,
  ShieldCheck,
  Clock,
  Upload,
  Volume2,
  VolumeX,
} from "lucide-react"
import { Button } from "@workspace/ui/components/button"

interface QueuedScan {
  qrCode: string
  scannedAt: string
  idempotencyKey: string
  isOfflineSynced: boolean
}

interface ScanFeedback {
  qrCode: string
  personType: "STUDENT" | "TEACHER"
  action: "PRESENT" | "CHECK_IN" | "CHECK_OUT"
  name: string
  subtitle?: string
  scannedAt: string
  durationMinutes?: number | null
  feeDueAmount?: number
  isLate?: boolean
  synced: boolean
}

interface CornerPoint {
  x: number
  y: number
}

const COOLDOWN_MS = 5_000
const OVERLAY_DURATION_MS = 3_000

function playBeep(kind: "ok" | "warn" | "out") {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = "sine"
    osc.frequency.value = kind === "warn" ? 310 : kind === "out" ? 560 : 800
    gain.gain.value = 0.08
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + (kind === "warn" ? 0.25 : 0.14))
  } catch {
    // ignore audio block
  }
}

function isAfterLateTime(iso: string, lateTime?: string | null): boolean {
  if (!lateTime || !/^\d{1,2}:\d{2}$/.test(lateTime.trim())) return false
  const [lateH = 8, lateM = 15] = lateTime.trim().split(":").map(Number)
  const d = new Date(iso)
  const scanMinutes = d.getHours() * 60 + d.getMinutes()
  const lateMinutes = lateH * 60 + lateM
  return scanMinutes > lateMinutes
}

let cachedBnVoice: SpeechSynthesisVoice | null = null

function resolveStrictBanglaVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null
  if (cachedBnVoice) return cachedBnVoice
  const voices = window.speechSynthesis.getVoices()
  const exact =
    voices.find((v) => v.lang.toLowerCase() === "bn-bd") ??
    voices.find((v) => v.lang.toLowerCase() === "bn-in") ??
    voices.find((v) => v.lang.toLowerCase().startsWith("bn")) ??
    null
  if (exact) cachedBnVoice = exact
  return exact
}

function speakBangla(text: string) {
  try {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return
    const bnVoice = resolveStrictBanglaVoice()
    // Never fall back to Hindi/English voices — broken pronunciation breaks the demo!
    if (!bnVoice) return
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(text)
    utter.voice = bnVoice
    utter.lang = bnVoice.lang
    utter.rate = 0.96
    window.speechSynthesis.speak(utter)
  } catch {
    // ignore speech errors
  }
}

function formatTimeBn(iso: string) {
  return new Date(iso).toLocaleTimeString("bn-BD", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  })
}

export function GateScannerView({
  tenantSlug,
  gateToken,
}: {
  tenantSlug: string
  gateToken: string
}) {
  const queueKey = `shikhonary_gate_queue_${tenantSlug}_${gateToken}`

  const [isOnline, setIsOnline] = useState(true)
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [queue, setQueue] = useState<QueuedScan[]>([])
  const [recentScans, setRecentScans] = useState<ScanFeedback[]>([])
  const [lastResult, setLastResult] = useState<ScanFeedback | null>(null)
  const [overlayResult, setOverlayResult] = useState<ScanFeedback | null>(null)
  const [trackedCorners, setTrackedCorners] = useState<{
    corners: CornerPoint[]
    width: number
    height: number
    isTeacher: boolean
  } | null>(null)
  const [syncMessage, setSyncMessage] = useState<string | null>(null)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number | null>(null)
  const cooldownRef = useRef<Record<string, number>>({})
  const cornerClearTimerRef = useRef<number | null>(null)
  const overlayTimerRef = useRef<number | null>(null)
  const overlayOpenRef = useRef<boolean>(false)

  const showKioskOverlay = useCallback((result: ScanFeedback) => {
    setOverlayResult(result)
    overlayOpenRef.current = true
    if (overlayTimerRef.current) window.clearTimeout(overlayTimerRef.current)
    overlayTimerRef.current = window.setTimeout(() => {
      setOverlayResult(null)
      overlayOpenRef.current = false
    }, OVERLAY_DURATION_MS)
  }, [])

  const dismissKioskOverlay = useCallback(() => {
    if (overlayTimerRef.current) window.clearTimeout(overlayTimerRef.current)
    setOverlayResult(null)
    overlayOpenRef.current = false
  }, [])

  const { data: gateInfo, isLoading, isError, error } = useQuery({
    ...trpc.attendance.getGatePublicInfo.queryOptions({ tenantSlug, gateToken }),
    retry: 1,
  })

  // Load saved offline queue on mount
  useEffect(() => {
    setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true)
    try {
      const raw = localStorage.getItem(queueKey)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) setQueue(parsed)
      }
    } catch {
      // ignore
    }

    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)
    const handleVoicesChanged = () => {
      cachedBnVoice = null
      resolveStrictBanglaVoice()
    }
    window.addEventListener("online", handleOnline)
    window.addEventListener("offline", handleOffline)
    if ("speechSynthesis" in window) {
      resolveStrictBanglaVoice()
      window.speechSynthesis.addEventListener?.("voiceschanged", handleVoicesChanged)
    }
    return () => {
      window.removeEventListener("online", handleOnline)
      window.removeEventListener("offline", handleOffline)
      if ("speechSynthesis" in window) {
        window.speechSynthesis.removeEventListener?.("voiceschanged", handleVoicesChanged)
      }
    }
  }, [queueKey])

  // Persist offline queue
  useEffect(() => {
    try {
      localStorage.setItem(queueKey, JSON.stringify(queue))
    } catch {
      // ignore
    }
  }, [queue, queueKey])

  const submitBatchMutation = useMutation({
    ...trpc.attendance.submitScanBatch.mutationOptions(),
    onSuccess: (res, variables) => {
      const syncedKeys = new Set(variables.scans.map((s) => s.idempotencyKey))
      setQueue((prev) => prev.filter((item) => !syncedKeys.has(item.idempotencyKey)))

      const mappedFeedbacks: ScanFeedback[] = []
      for (const r of res.results) {
        if (r.status === "OK" && r.personType && r.action && r.name) {
          const ts = r.scannedAt || new Date().toISOString()
          const late =
            r.personType === "STUDENT" &&
            isAfterLateTime(ts, gateInfo?.gate.lateTime)
          mappedFeedbacks.push({
            qrCode: r.qrCode,
            personType: r.personType,
            action: r.action,
            name: r.name,
            subtitle: r.subtitle,
            scannedAt: ts,
            durationMinutes: r.durationMinutes,
            feeDueAmount: r.feeDueAmount,
            isLate: late,
            synced: true,
          })
        }
      }

      if (mappedFeedbacks.length > 0) {
        const latest = mappedFeedbacks[mappedFeedbacks.length - 1]!
        setLastResult(latest)
        setRecentScans((prev) => [...mappedFeedbacks.reverse(), ...prev].slice(0, 12))
      }

      if (variables.scans.some((s) => s.isOfflineSynced)) {
        setSyncMessage(`অফলাইনের ${res.syncedCount}টি স্ক্যান আসল সময়সহ সার্ভারে জমা হয়েছে!`)
        window.setTimeout(() => setSyncMessage(null), 4000)
      }
    },
  })

  // Auto-sync queued scans whenever online
  useEffect(() => {
    if (!isOnline || queue.length === 0 || submitBatchMutation.isPending) return
    const timer = window.setTimeout(() => {
      submitBatchMutation.mutate({
        tenantSlug,
        gateToken,
        scans: queue,
      })
    }, 500)
    return () => window.clearTimeout(timer)
  }, [isOnline, queue, submitBatchMutation, tenantSlug, gateToken])

  const resolveLocalPerson = useCallback(
    (code: string) => {
      const upper = code.trim().toUpperCase()
      const s = gateInfo?.directory.students.find((x: any) => x.qrCode.toUpperCase() === upper)
      if (s) {
        return {
          personType: "STUDENT" as const,
          name: s.name,
          subtitle: [s.className, s.batchName, s.roll ? `রোল: ${s.roll}` : null].filter(Boolean).join(" · "),
          feeDueAmount: s.feeDueAmount ?? 0,
        }
      }
      const t = gateInfo?.directory.teachers.find((x: any) => x.qrCode.toUpperCase() === upper)
      if (t) {
        return {
          personType: "TEACHER" as const,
          name: t.name,
          subtitle: t.subject || "শিক্ষক",
          feeDueAmount: 0,
        }
      }
      return null
    },
    [gateInfo]
  )

  const handleDetectedCode = useCallback(
    (rawCode: string, isOfflineFlag?: boolean) => {
      const code = rawCode.trim().toUpperCase()
      if (!code.startsWith("S:") && !code.startsWith("T:")) return

      const now = Date.now()
      if (now - (cooldownRef.current[code] ?? 0) < COOLDOWN_MS) return
      cooldownRef.current[code] = now

      const local = resolveLocalPerson(code)
      const nowIso = new Date(now).toISOString()
      const idempotencyKey = `${gateToken}-${code}-${now}`
      const offlineMode = isOfflineFlag ?? !isOnline

      if (local) {
        const prevLocal = recentScans.find((r) => r.qrCode === code)
        const action: ScanFeedback["action"] =
          local.personType === "STUDENT"
            ? "PRESENT"
            : prevLocal?.action === "CHECK_IN"
              ? "CHECK_OUT"
              : "CHECK_IN"

        const late =
          local.personType === "STUDENT" &&
          isAfterLateTime(nowIso, gateInfo?.gate.lateTime)

        playBeep(
          local.personType === "STUDENT"
            ? local.feeDueAmount > 0 || late
              ? "warn"
              : "ok"
            : action === "CHECK_OUT"
              ? "out"
              : "ok"
        )

        if (voiceEnabled) {
          if (local.personType === "STUDENT") {
            const extra =
              local.feeDueAmount > 0
                ? " বেতন বকেয়া আছে।"
                : late
                  ? " দেরিতে এসেছেন।"
                  : ""
            speakBangla(`${local.name}, উপস্থিত।${extra}`)
          } else {
            speakBangla(
              action === "CHECK_IN"
                ? `${local.name}, ক্লাস শুরু হয়েছে।`
                : `${local.name}, ক্লাস শেষ হয়েছে।`
            )
          }
        }

        const optimistic: ScanFeedback = {
          qrCode: code,
          personType: local.personType,
          action,
          name: local.name,
          subtitle: local.subtitle,
          scannedAt: nowIso,
          feeDueAmount: local.feeDueAmount,
          isLate: late,
          synced: !offlineMode,
        }
        setLastResult(optimistic)
        showKioskOverlay(optimistic)
        if (offlineMode) {
          setRecentScans((prev) => [optimistic, ...prev].slice(0, 12))
        }
      } else {
        playBeep("warn")
      }

      const newScan: QueuedScan = {
        qrCode: code,
        scannedAt: nowIso,
        idempotencyKey,
        isOfflineSynced: offlineMode,
      }

      if (offlineMode) {
        setQueue((prev) => [...prev, newScan])
      } else {
        submitBatchMutation.mutate({
          tenantSlug,
          gateToken,
          scans: [newScan],
        })
      }
    },
    [gateInfo?.gate.lateTime, gateToken, isOnline, recentScans, resolveLocalPerson, showKioskOverlay, submitBatchMutation, tenantSlug, voiceEnabled]
  )

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    setTrackedCorners(null)
    setCameraActive(false)
  }, [])

  const startCamera = useCallback(async () => {
    setCameraError(null)
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("এই ব্রাউজারে ক্যামেরা সাপোর্ট নেই। নিচের টেস্ট বাটন ব্যবহার করুন।")
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      setCameraActive(true)

      const scanFrame = () => {
        const video = videoRef.current
        const canvas = canvasRef.current
        if (!overlayOpenRef.current && video && canvas && video.readyState >= 2) {
          const w = video.videoWidth
          const h = video.videoHeight
          if (w > 0 && h > 0) {
            canvas.width = w
            canvas.height = h
            const ctx = canvas.getContext("2d", { willReadFrequently: true })
            if (ctx) {
              ctx.drawImage(video, 0, 0, w, h)
              const imgData = ctx.getImageData(0, 0, w, h)
              const found = jsQR(imgData.data, w, h, { inversionAttempts: "dontInvert" })
              if (found && found.data) {
                const loc = found.location
                setTrackedCorners({
                  width: w,
                  height: h,
                  isTeacher: found.data.trim().toUpperCase().startsWith("T:"),
                  corners: [
                    loc.topLeftCorner,
                    loc.topRightCorner,
                    loc.bottomRightCorner,
                    loc.bottomLeftCorner,
                  ],
                })
                if (cornerClearTimerRef.current) window.clearTimeout(cornerClearTimerRef.current)
                cornerClearTimerRef.current = window.setTimeout(() => setTrackedCorners(null), 500)
                handleDetectedCode(found.data)
              }
            }
          }
        }
        rafRef.current = requestAnimationFrame(scanFrame)
      }
      rafRef.current = requestAnimationFrame(scanFrame)
    } catch {
      setCameraError("ক্যামেরা পারমিশন পাওয়া যায়নি। ব্রাউজার সেটিংস চেক করুন অথবা নিচের টেস্ট বাটন ব্যবহার করুন।")
    }
  }, [handleDetectedCode])

  const handleUploadCardFile = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return
      e.target.value = ""
      setCameraError(null)

      const img = new Image()
      const objectUrl = URL.createObjectURL(file)
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas")
          canvas.width = img.naturalWidth || img.width
          canvas.height = img.naturalHeight || img.height
          const ctx = canvas.getContext("2d")
          if (!ctx) {
            setCameraError("ছবি প্রসেস করা যায়নি।")
            return
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height)
          const found = jsQR(imgData.data, canvas.width, canvas.height, {
            inversionAttempts: "attemptBoth",
          })
          if (found?.data) {
            handleDetectedCode(found.data)
          } else {
            playBeep("warn")
            setCameraError("আপলোড করা ছবিতে কোনো বৈধ QR কোড পাওয়া যায়নি। স্পষ্ট ID কার্ড ছবি দিন।")
          }
        } finally {
          URL.revokeObjectURL(objectUrl)
        }
      }
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl)
        setCameraError("ছবিটি পড়া যায়নি। অনুগ্রহ করে PNG বা JPG ফাইল দিন।")
      }
      img.src = objectUrl
    },
    [handleDetectedCode]
  )

  useEffect(() => {
    return () => {
      stopCamera()
      if (overlayTimerRef.current) window.clearTimeout(overlayTimerRef.current)
      if (cornerClearTimerRef.current) window.clearTimeout(cornerClearTimerRef.current)
    }
  }, [stopCamera])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#080d14] text-white flex items-center justify-center font-solaiman">
        <p className="text-sm text-slate-300">গেট স্ক্যানার লোড হচ্ছে...</p>
      </div>
    )
  }

  if (isError || !gateInfo) {
    return (
      <div className="min-h-screen bg-[#080d14] text-white flex items-center justify-center p-6 font-solaiman">
        <div className="max-w-md w-full rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center space-y-2">
          <AlertTriangle className="size-8 text-red-400 mx-auto" />
          <h1 className="text-lg font-bold">গেট স্ক্যানার খোলা যায়নি</h1>
          <p className="text-xs text-slate-300">
            {(error as any)?.message || "লিংকটি সঠিক নয় অথবা অ্যাডমিন কর্তৃক বন্ধ করা হয়েছে।"}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#080d14] text-white font-solaiman p-4 sm:p-6">
      <div className="max-w-5xl mx-auto space-y-4">
        {/* Top Bar */}
        <header className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0d1422] px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
              <ShieldCheck className="size-5 text-emerald-400" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold truncate">
                {gateInfo.tenant.nameBn || gateInfo.tenant.name}
              </h1>
              <p className="text-[11px] text-slate-400 truncate">
                {gateInfo.gate.name} · আজ উপস্থিত: {gateInfo.presentTodayCount} জন
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setVoiceEnabled((v) => !v)}
              className="h-8 rounded-xl text-xs cursor-pointer gap-1.5 border-white/15 bg-white/5 text-white hover:bg-white/10"
              title="বাংলা ভয়েস ঘোষণা চালু/বন্ধ"
            >
              {voiceEnabled ? (
                <>
                  <Volume2 className="size-3.5 text-emerald-400" />
                  <span className="hidden sm:inline">ভয়েস</span>
                </>
              ) : (
                <>
                  <VolumeX className="size-3.5 text-slate-400" />
                  <span className="hidden sm:inline">মিউট</span>
                </>
              )}
            </Button>

            <Button
              type="button"
              size="sm"
              variant={isOnline ? "outline" : "destructive"}
              onClick={() => setIsOnline((v) => !v)}
              className="h-8 rounded-xl text-xs cursor-pointer gap-1.5 shrink-0 border-white/15 bg-white/5 text-white hover:bg-white/10"
            >
              {isOnline ? (
                <>
                  <Wifi className="size-3.5 text-emerald-400" />
                  <span>অনলাইন</span>
                </>
              ) : (
                <>
                  <WifiOff className="size-3.5" />
                  <span>অফলাইন ({queue.length})</span>
                </>
              )}
            </Button>
          </div>
        </header>

        {syncMessage && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-300 flex items-center gap-2">
            <RefreshCw className="size-3.5" />
            <span>{syncMessage}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Live Camera with OMR-style Corner Tracking Overlay */}
          <div className="lg:col-span-7 space-y-3">
            <div className="relative aspect-[4/3] sm:aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black flex items-center justify-center">
              <video
                ref={videoRef}
                muted
                playsInline
                className={`h-full w-full object-cover ${cameraActive ? "block" : "hidden"}`}
              />
              <canvas ref={canvasRef} className="hidden" />

              {!cameraActive && (
                <div className="text-center space-y-3 px-6">
                  <p className="text-sm font-semibold text-slate-200">
                    QR ID কার্ড স্ক্যান করতে ক্যামেরা চালু করুন অথবা কার্ডের ছবি আপলোড করুন
                  </p>
                  <div className="flex items-center justify-center gap-2.5 flex-wrap">
                    <Button
                      type="button"
                      onClick={startCamera}
                      className="rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer gap-1.5"
                    >
                      <Camera className="size-4" />
                      ক্যামেরা চালু করুন
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                      className="rounded-xl border-white/20 bg-white/10 hover:bg-white/20 text-white font-semibold text-xs cursor-pointer gap-1.5"
                    >
                      <Upload className="size-4" />
                      কার্ড ছবি আপলোড
                    </Button>
                  </div>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleUploadCardFile}
                className="hidden"
              />

              {/* OMR-Style Live Tracking SVG Overlay */}
              {cameraActive && (
                <>
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="h-48 w-48 rounded-2xl border-2 border-emerald-400/60 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)] relative overflow-hidden">
                      <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent animate-pulse" />
                    </div>
                  </div>

                  {trackedCorners && (
                    <svg
                      className="pointer-events-none absolute inset-0 h-full w-full"
                      viewBox={`0 0 ${trackedCorners.width} ${trackedCorners.height}`}
                      preserveAspectRatio="xMidYMid slice"
                    >
                      <polygon
                        points={trackedCorners.corners.map((p) => `${p.x},${p.y}`).join(" ")}
                        fill={
                          trackedCorners.isTeacher
                            ? "rgba(99, 102, 241, 0.25)"
                            : "rgba(16, 185, 129, 0.25)"
                        }
                        stroke={trackedCorners.isTeacher ? "#818cf8" : "#34d399"}
                        strokeWidth={6}
                      />
                      {trackedCorners.corners.map((p, idx) => (
                        <circle
                          key={idx}
                          cx={p.x}
                          cy={p.y}
                          r={8}
                          fill={trackedCorners.isTeacher ? "#818cf8" : "#34d399"}
                        />
                      ))}
                    </svg>
                  )}

                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={stopCamera}
                    className="absolute bottom-3 right-3 h-8 rounded-lg text-xs cursor-pointer gap-1"
                  >
                    <CameraOff className="size-3.5" />
                    বন্ধ
                  </Button>
                </>
              )}

              {/* Animated 3-Second Kiosk Confirmation Overlay (over live camera or idle viewport) */}
              <AnimatePresence>
                {overlayResult && (
                  <motion.div
                    key={`${overlayResult.qrCode}-${overlayResult.scannedAt}`}
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                    onClick={dismissKioskOverlay}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") dismissKioskOverlay()
                    }}
                    className={`absolute inset-0 z-20 flex flex-col items-center justify-center p-6 text-center cursor-pointer backdrop-blur-md ${
                      overlayResult.personType === "STUDENT"
                        ? (overlayResult.feeDueAmount ?? 0) > 0 || overlayResult.isLate
                          ? "bg-amber-950/92"
                          : "bg-emerald-950/92"
                        : overlayResult.action === "CHECK_IN"
                          ? "bg-indigo-950/92"
                          : "bg-sky-950/92"
                    }`}
                  >
                    <motion.div
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: "spring", stiffness: 280, damping: 18 }}
                      className={`mb-3 flex size-16 items-center justify-center rounded-full border-2 shadow-lg ${
                        overlayResult.personType === "STUDENT"
                          ? (overlayResult.feeDueAmount ?? 0) > 0 || overlayResult.isLate
                            ? "border-amber-300 bg-amber-500/25 text-amber-200"
                            : "border-emerald-300 bg-emerald-500/25 text-emerald-200"
                          : overlayResult.action === "CHECK_IN"
                            ? "border-indigo-300 bg-indigo-500/25 text-indigo-200"
                            : "border-sky-300 bg-sky-500/25 text-sky-200"
                      }`}
                    >
                      {overlayResult.personType === "STUDENT" ? (
                        (overlayResult.feeDueAmount ?? 0) > 0 || overlayResult.isLate ? (
                          <AlertTriangle className="size-8" />
                        ) : (
                          <CheckCircle2 className="size-8" />
                        )
                      ) : overlayResult.action === "CHECK_IN" ? (
                        <LogIn className="size-8" />
                      ) : (
                        <LogOut className="size-8" />
                      )}
                    </motion.div>

                    <span className="text-xs font-bold tracking-wide uppercase text-white/80 mb-1">
                      {overlayResult.personType === "STUDENT"
                        ? "শিক্ষার্থী উপস্থিত"
                        : overlayResult.action === "CHECK_IN"
                          ? "শিক্ষক ক্লাস শুরু (CHECK-IN)"
                          : "শিক্ষক ক্লাস শেষ (CHECK-OUT)"}
                    </span>

                    <h2 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
                      {overlayResult.name}
                    </h2>
                    <p className="text-xs sm:text-sm text-white/80 mt-1">
                      {overlayResult.subtitle} · {overlayResult.qrCode}
                    </p>

                    <div className="mt-3 flex items-center justify-center gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-white tabular-nums">
                        <Clock className="size-3.5" />
                        {formatTimeBn(overlayResult.scannedAt)}
                      </span>
                      {overlayResult.isLate && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/35 border border-rose-300/40 px-3 py-1 text-xs font-bold text-rose-100">
                          দেরি (Late)
                        </span>
                      )}
                      {(overlayResult.feeDueAmount ?? 0) > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/35 border border-amber-300/40 px-3 py-1 text-xs font-bold text-amber-100">
                          বকেয়া ফি: ৳{overlayResult.feeDueAmount}
                        </span>
                      )}
                    </div>

                    <p className="text-[11px] text-white/60 mt-3">
                      {overlayResult.synced
                        ? "ডাটাবেজে সেভ হয়েছে · ট্যাপ করলে সাথে সাথে স্ক্যানার আসবে"
                        : "অফলাইন কিউতে জমা হয়েছে · নেট এলেই অটো-সিঙ্ক হবে"}
                    </p>

                    {/* 3-second countdown progress bar */}
                    <div className="absolute inset-x-0 bottom-0 h-1.5 bg-white/15 overflow-hidden">
                      <motion.div
                        initial={{ scaleX: 1 }}
                        animate={{ scaleX: 0 }}
                        transition={{ duration: OVERLAY_DURATION_MS / 1000, ease: "linear" }}
                        style={{ transformOrigin: "left" }}
                        className={`h-full w-full ${
                          overlayResult.personType === "STUDENT"
                            ? (overlayResult.feeDueAmount ?? 0) > 0 || overlayResult.isLate
                              ? "bg-amber-400"
                              : "bg-emerald-400"
                            : overlayResult.action === "CHECK_IN"
                              ? "bg-indigo-400"
                              : "bg-sky-400"
                        }`}
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {cameraError && (
              <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-xl px-3 py-2">
                {cameraError}
              </p>
            )}

            {/* Quick Tap Buttons (for testing without printing cards) */}
            <div className="rounded-2xl border border-white/10 bg-[#0d1422] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <p className="text-[11px] font-semibold text-slate-400">
                  ক্যামেরা ছাড়াই সরাসরি ডাটাবেজে টেস্ট স্ক্যান:
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20 px-2.5 py-1 text-[11px] font-semibold text-sky-300 cursor-pointer"
                >
                  <Upload className="size-3" />
                  কার্ড ছবি আপলোড করে স্ক্যান
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {gateInfo.directory.students.slice(0, 4).map((s: any) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleDetectedCode(s.qrCode)}
                    className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-300 cursor-pointer"
                  >
                    {s.name} ({s.qrCode})
                  </button>
                ))}
                {gateInfo.directory.teachers.slice(0, 3).map((t: any) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleDetectedCode(t.qrCode)}
                    className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-300 cursor-pointer"
                  >
                    {t.name} ({t.qrCode})
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Live Result Card + Recent Scans */}
          <div className="lg:col-span-5 space-y-3">
            {lastResult ? (
              <div
                className={`rounded-2xl border p-5 space-y-2 ${
                  lastResult.personType === "STUDENT"
                    ? (lastResult.feeDueAmount ?? 0) > 0
                      ? "border-amber-500/40 bg-amber-500/15"
                      : "border-emerald-500/40 bg-emerald-500/15"
                    : lastResult.action === "CHECK_IN"
                      ? "border-indigo-500/40 bg-indigo-500/15"
                      : "border-sky-500/40 bg-sky-500/15"
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="inline-flex items-center gap-1.5">
                    {lastResult.personType === "STUDENT" ? (
                      <>
                        <CheckCircle2 className="size-4 text-emerald-400" />
                        <span>উপস্থিত (শিক্ষার্থী)</span>
                      </>
                    ) : lastResult.action === "CHECK_IN" ? (
                      <>
                        <LogIn className="size-4 text-indigo-300" />
                        <span>ক্লাস শুরু (CHECK-IN)</span>
                      </>
                    ) : (
                      <>
                        <LogOut className="size-4 text-sky-300" />
                        <span>
                          ক্লাস শেষ (CHECK-OUT
                          {lastResult.durationMinutes ? ` · ${lastResult.durationMinutes} মি.` : ""}
                          )
                        </span>
                      </>
                    )}
                  </span>
                  <span className="tabular-nums">{formatTimeBn(lastResult.scannedAt)}</span>
                </div>
                <p className="text-xl font-bold text-white">{lastResult.name}</p>
                <p className="text-xs text-slate-300">
                  {lastResult.subtitle} · {lastResult.qrCode} ·{" "}
                  {lastResult.synced ? "ডাটাবেজে সেভ হয়েছে" : "অফলাইন কিউতে জমা"}
                </p>
                {(lastResult.feeDueAmount ?? 0) > 0 && (
                  <p className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/25 px-2.5 py-1 text-xs font-bold text-amber-200">
                    <AlertTriangle className="size-3.5" />
                    বকেয়া ফি: ৳{lastResult.feeDueAmount}
                  </p>
                )}
                {lastResult.isLate && (
                  <p className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500/25 px-2.5 py-1 text-xs font-bold text-rose-200 ml-1.5">
                    <Clock className="size-3.5" />
                    দেরি (Late) · সীমা: {gateInfo.gate.lateTime}
                  </p>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-white/10 bg-[#0d1422] p-6 text-center space-y-2">
                <Clock className="size-8 mx-auto text-slate-500" />
                <p className="text-sm font-semibold text-slate-300">আইডি কার্ডের QR দেখান</p>
                <p className="text-xs text-slate-500">স্ক্যান করার সাথে সাথে এখানে ফলাফল দেখাবে</p>
              </div>
            )}

            <div className="rounded-2xl border border-white/10 bg-[#0d1422] p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-200">সর্বশেষ স্ক্যান</span>
                {queue.length > 0 && (
                  <span className="text-amber-300 font-semibold">পেন্ডিং সিঙ্ক: {queue.length}</span>
                )}
              </div>
              {recentScans.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">কোনো স্ক্যান নেই</p>
              ) : (
                <div className="space-y-1.5 max-h-[280px] overflow-y-auto">
                  {recentScans.map((r, i) => (
                    <div
                      key={`${r.qrCode}-${r.scannedAt}-${i}`}
                      className="rounded-xl bg-white/5 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-white truncate">{r.name}</p>
                        <p className="text-[11px] text-slate-400">
                          {r.action === "PRESENT"
                            ? r.isLate
                              ? "উপস্থিত · দেরি (Late)"
                              : "উপস্থিত"
                            : r.action === "CHECK_IN"
                              ? "ক্লাস শুরু"
                              : "ক্লাস শেষ"}
                        </p>
                      </div>
                      <span className="text-[11px] tabular-nums text-slate-300 shrink-0">
                        {formatTimeBn(r.scannedAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
