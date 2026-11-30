"use client"

import { useEffect, useRef, useState } from "react"

export type ViolationType =
  | "TAB_SWITCH"
  | "WINDOW_BLUR"
  | "FULLSCREEN_EXIT"
  | "COPY_ATTEMPT"
  | "PASTE_ATTEMPT"
  | "RIGHT_CLICK"
  | "DEVTOOLS_SHORTCUT"

interface UseExamAntiCheatOptions {
  enabled: boolean
  requireFullscreen: boolean
  disableCopyPaste: boolean
  onViolation: (type: ViolationType, metadata?: Record<string, unknown>) => void
}

export function useExamAntiCheat({
  enabled,
  requireFullscreen,
  disableCopyPaste,
  onViolation,
}: UseExamAntiCheatOptions) {
  const [isFullscreen, setIsFullscreen] = useState(true)
  const lastViolationAtRef = useRef<Record<string, number>>({})

  const emitViolation = (
    type: ViolationType,
    metadata?: Record<string, unknown>,
  ) => {
    const now = Date.now()
    const last = lastViolationAtRef.current[type] ?? 0
    // Deduplicate rapid duplicate browser events within 800ms
    if (now - last < 800) return
    lastViolationAtRef.current[type] = now
    onViolation(type, metadata)
  }

  const enterFullscreen = async () => {
    try {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        await document.documentElement.requestFullscreen()
      }
      setIsFullscreen(true)
    } catch {
      // Browser may block fullscreen if not triggered by direct user gesture
    }
  }

  useEffect(() => {
    if (!enabled) return

    const syncFullscreen = () => {
      const active = Boolean(document.fullscreenElement)
      setIsFullscreen(active)
      if (requireFullscreen && !active) {
        emitViolation("FULLSCREEN_EXIT")
      }
    }

    const handleVisibilityChange = () => {
      if (document.hidden) {
        emitViolation("TAB_SWITCH", { hidden: true })
      }
    }

    const handleWindowBlur = () => {
      if (!document.hidden) {
        emitViolation("WINDOW_BLUR")
      }
    }

    const handleContextMenu = (e: MouseEvent) => {
      if (!disableCopyPaste) return
      e.preventDefault()
      emitViolation("RIGHT_CLICK")
    }

    const handleCopy = (e: ClipboardEvent) => {
      if (!disableCopyPaste) return
      e.preventDefault()
      emitViolation("COPY_ATTEMPT")
    }

    const handlePaste = (e: ClipboardEvent) => {
      if (!disableCopyPaste) return
      e.preventDefault()
      emitViolation("PASTE_ATTEMPT")
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!disableCopyPaste) return
      const ctrl = e.ctrlKey || e.metaKey
      const key = e.key.toLowerCase()

      if (
        e.key === "F12" ||
        (ctrl && e.shiftKey && ["i", "j", "c"].includes(key)) ||
        (ctrl && key === "u")
      ) {
        e.preventDefault()
        emitViolation("DEVTOOLS_SHORTCUT", { key: e.key })
        return
      }

      if (ctrl && ["c", "x"].includes(key)) {
        e.preventDefault()
        emitViolation("COPY_ATTEMPT", { key: e.key })
        return
      }

      if (ctrl && key === "v") {
        e.preventDefault()
        emitViolation("PASTE_ATTEMPT", { key: e.key })
      }
    }

    if (requireFullscreen) {
      setIsFullscreen(Boolean(document.fullscreenElement))
      document.addEventListener("fullscreenchange", syncFullscreen)
    }
    document.addEventListener("visibilitychange", handleVisibilityChange)
    window.addEventListener("blur", handleWindowBlur)
    document.addEventListener("contextmenu", handleContextMenu)
    document.addEventListener("copy", handleCopy)
    document.addEventListener("cut", handleCopy)
    document.addEventListener("paste", handlePaste)
    window.addEventListener("keydown", handleKeyDown)

    return () => {
      document.removeEventListener("fullscreenchange", syncFullscreen)
      document.removeEventListener("visibilitychange", handleVisibilityChange)
      window.removeEventListener("blur", handleWindowBlur)
      document.removeEventListener("contextmenu", handleContextMenu)
      document.removeEventListener("copy", handleCopy)
      document.removeEventListener("cut", handleCopy)
      document.removeEventListener("paste", handlePaste)
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [enabled, requireFullscreen, disableCopyPaste])

  return {
    isFullscreen: !requireFullscreen || isFullscreen,
    enterFullscreen,
  }
}
